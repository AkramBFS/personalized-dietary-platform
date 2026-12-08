from django.db import migrations


def apply_grant_restrictions(apps, schema_editor):
    if schema_editor.connection.vendor != 'postgresql':
        return

    with schema_editor.connection.cursor() as cursor:
        # 1. Revoke TRUNCATE, REFERENCES, TRIGGER on all tables in public schema
        cursor.execute("REVOKE TRUNCATE, REFERENCES, TRIGGER ON ALL TABLES IN SCHEMA public FROM nutriplatform_app;")

        # 2. Update default privileges for postgres role on future tables in public schema
        cursor.execute("ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLES FROM nutriplatform_app;")
        cursor.execute("ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO nutriplatform_app;")

        # 3. Restrict DELETE on append-only financial audit log
        cursor.execute("SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='stripe_event_logs';")
        if cursor.fetchone():
            cursor.execute("REVOKE DELETE ON TABLE public.stripe_event_logs FROM nutriplatform_app;")

        # 4. Restrict DELETE and UPDATE on immutable security and moderation audit logs
        immutable_audit_tables = [
            'axes_accesslog',
            'axes_accessfailurelog',
            'django_admin_log',
            'plan_moderation_logs',
        ]
        for tbl in immutable_audit_tables:
            cursor.execute("SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name=%s;", [tbl])
            if cursor.fetchone():
                cursor.execute(f"REVOKE DELETE, UPDATE ON TABLE public.{tbl} FROM nutriplatform_app;")


def revert_grant_restrictions(apps, schema_editor):
    if schema_editor.connection.vendor != 'postgresql':
        return

    with schema_editor.connection.cursor() as cursor:
        cursor.execute("GRANT TRUNCATE, REFERENCES, TRIGGER ON ALL TABLES IN SCHEMA public TO nutriplatform_app;")
        cursor.execute("ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT TRUNCATE, REFERENCES, TRIGGER ON TABLES TO nutriplatform_app;")

        all_restricted = [
            'stripe_event_logs',
            'axes_accesslog',
            'axes_accessfailurelog',
            'django_admin_log',
            'plan_moderation_logs',
        ]
        for tbl in all_restricted:
            cursor.execute("SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name=%s;", [tbl])
            if cursor.fetchone():
                cursor.execute(f"GRANT DELETE, UPDATE ON TABLE public.{tbl} TO nutriplatform_app;")


class Migration(migrations.Migration):

    dependencies = [
        ('client', '0010_rls_hardening_and_ai_queue_functions'),
        ('marketplace', '0006_drop_legacy_slot_hold_overload'),
        ('axes', '0010_accessattemptexpiration'),
        ('admin', '0003_logentry_add_action_flag_choices'),
    ]

    operations = [
        migrations.RunPython(apply_grant_restrictions, revert_grant_restrictions),
    ]
