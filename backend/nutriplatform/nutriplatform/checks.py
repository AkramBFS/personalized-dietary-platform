import logging
from django.conf import settings
from django.core.checks import Error, Warning, register
from django.db import connections

logger = logging.getLogger(__name__)

NUTRIPLATFORM_CHECK_TAG = "nutriplatform"

PLACEHOLDER_SECRETS = {
    "",
    "change_this_django_secret_key_in_production",
    "temporary-migration-secret-key-1234567890",
    "0123456789abcdef0123456789abcdef",
    "c3Ryb25nLWZlcm5ldC1rZXktZm9yLXRlc3RpbmctMTIzNDU=",
    "dummy-groq-key",
    "dummy-calorie-ninjas-key",
    "changeme",
    "secret",
    "password",
}


def _is_weak_or_placeholder(val: str, min_len: int = 16) -> bool:
    if not val:
        return True
    cleaned = str(val).strip()
    if len(cleaned) < min_len:
        return True
    if cleaned.startswith("django-insecure-"):
        return True
    if cleaned in PLACEHOLDER_SECRETS:
        return True
    return False


@register(NUTRIPLATFORM_CHECK_TAG)
def check_production_secrets_and_modes(app_configs, **kwargs):
    """
    Boot checks for secrets hygiene, payments mode, and transport safety when DEBUG is False.
    Check ID namespace: nutriplatform.E001 - nutriplatform.E005, nutriplatform.W001.
    """
    errors = []
    debug = getattr(settings, "DEBUG", False)
    payments_mode = getattr(settings, "PAYMENTS_MODE", "stripe")

    # 1. PAYMENTS_MODE=fake is strictly forbidden when DEBUG is False
    if not debug and payments_mode == "fake":
        errors.append(
            Error(
                "PAYMENTS_MODE='fake' is strictly forbidden when DEBUG is False.",
                id="nutriplatform.E005",
            )
        )

    if not debug and not getattr(settings, "TESTING", False):
        # 2. SECRET_KEY check
        secret_key = getattr(settings, "SECRET_KEY", "")
        if _is_weak_or_placeholder(secret_key, min_len=32):
            errors.append(
                Error(
                    "SECRET_KEY is empty, too short (<32 chars), starts with 'django-insecure-', "
                    "or matches a known placeholder while DEBUG is False.",
                    id="nutriplatform.E001",
                )
            )

        # 3. AI_SERVICE_SECRET_KEY / AI_SERVICE_SECRET_KEYS check
        ai_secret_single = getattr(settings, "AI_SERVICE_SECRET_KEY", "")
        ai_secret_multi = getattr(settings, "AI_SERVICE_SECRET_KEYS", "")
        raw_ai_keys = [
            k.strip()
            for k in (f"{ai_secret_multi},{ai_secret_single}").split(",")
            if k.strip()
        ]
        if not raw_ai_keys or any(_is_weak_or_placeholder(k, min_len=16) for k in raw_ai_keys):
            errors.append(
                Error(
                    "AI_SERVICE_SECRET_KEY(S) is missing, too short (<16 chars), or set to a known placeholder while DEBUG is False.",
                    id="nutriplatform.E002",
                )
            )

        # 4. Field encryption keys check (FIELD_ENCRYPTION_KEYS / ENCRYPTION_PRIMARY_KEY)
        primary_enc = getattr(settings, "ENCRYPTION_PRIMARY_KEY", "")
        field_enc_list = getattr(settings, "FIELD_ENCRYPTION_KEYS", [])
        enc_candidates = []
        if isinstance(field_enc_list, (list, tuple)):
            enc_candidates.extend([str(k).strip() for k in field_enc_list if str(k).strip()])
        elif isinstance(field_enc_list, str) and field_enc_list.strip():
            enc_candidates.extend([k.strip() for k in field_enc_list.split(",") if k.strip()])
        if primary_enc and str(primary_enc).strip():
            enc_candidates.append(str(primary_enc).strip())

        if not enc_candidates or any(_is_weak_or_placeholder(k, min_len=32) for k in enc_candidates):
            errors.append(
                Error(
                    "FIELD_ENCRYPTION_KEYS / ENCRYPTION_PRIMARY_KEY is empty or uses a known testing placeholder while DEBUG is False.",
                    id="nutriplatform.E003",
                )
            )

        # 5. Stripe keys check when PAYMENTS_MODE != 'fake'
        if payments_mode != "fake":
            stripe_secret = getattr(settings, "STRIPE_SECRET_KEY", "")
            stripe_webhook = getattr(settings, "STRIPE_WEBHOOK_SECRET", "")
            if _is_weak_or_placeholder(stripe_secret, min_len=16) or _is_weak_or_placeholder(stripe_webhook, min_len=16):
                errors.append(
                    Error(
                        "STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET must be non-empty and non-placeholder when DEBUG is False.",
                        id="nutriplatform.E004",
                    )
                )

    return errors


@register(NUTRIPLATFORM_CHECK_TAG, database=True)
def check_database_runtime_role(app_configs, databases=None, **kwargs):
    """
    Verifies whether the runtime database role has SUPERUSER or BYPASSRLS privileges.
    Staged rollout:
    - Release 3 default (DB_REQUIRE_RESTRICTED_ROLE=False): emits nutriplatform.W001 Warning.
    - Release 4 (DB_REQUIRE_RESTRICTED_ROLE=True): emits nutriplatform.E006 Error unless
      ALLOW_SUPERUSER_DB_ROLE=True break-glass is set (which logs CRITICAL and downgrades to Warning).
    """
    if not databases:
        return []

    messages = []
    require_restricted = getattr(settings, "DB_REQUIRE_RESTRICTED_ROLE", False)
    allow_break_glass = getattr(settings, "ALLOW_SUPERUSER_DB_ROLE", False)

    for alias in databases:
        if alias not in connections:
            continue
        conn = connections[alias]
        try:
            with conn.cursor() as cursor:
                cursor.execute(
                    "SELECT current_user, rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user"
                )
                row = cursor.fetchone()
        except Exception as exc:
            logger.warning("Could not inspect pg_roles for alias '%s': %s", alias, exc)
            continue

        if not row:
            continue

        role_name, is_super, is_bypassrls = row[0], bool(row[1]), bool(row[2])
        if is_super or is_bypassrls:
            msg_text = (
                f"Database connection '{alias}' is running as role '{role_name}' "
                f"(rolsuper={is_super}, rolbypassrls={is_bypassrls}), which bypasses PostgreSQL Row-Level Security."
            )
            if require_restricted:
                if allow_break_glass:
                    logger.critical(
                        "BREAK-GLASS ACTIVE (ALLOW_SUPERUSER_DB_ROLE=True): %s",
                        msg_text,
                    )
                    messages.append(
                        Warning(
                            f"[BREAK-GLASS] {msg_text}",
                            id="nutriplatform.W001",
                        )
                    )
                else:
                    messages.append(
                        Error(
                            f"{msg_text} Switch runtime DB_USER to 'nutriplatform_app' or set ALLOW_SUPERUSER_DB_ROLE=True for emergency break-glass.",
                            id="nutriplatform.E006",
                        )
                    )
            else:
                messages.append(
                    Warning(
                        f"{msg_text} (Staged warning for Release 3; will become nutriplatform.E006 when DB_REQUIRE_RESTRICTED_ROLE=True in Release 4).",
                        id="nutriplatform.W001",
                    )
                )

    return messages
