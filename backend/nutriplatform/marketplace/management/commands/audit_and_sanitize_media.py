import os
import re
import uuid
import shutil
import io
import hashlib
import json
import datetime
from pathlib import Path
from PIL import Image, ImageOps
import pypdf

from django.conf import settings
from django.core.management.base import BaseCommand
from django.db import transaction, connection

from client.models import Client, AICalorieLog
from nutritionist.models import Nutritionist
from marketplace.models import Plan
from community.models import Post
from utils.upload_security import (
    LEGACY_ALLOWED_FORMATS,
    sanitize_image_bytes,
    validate_and_sanitize_image,
    validate_and_sanitize_certification,
)

JPEG_MAGIC = b'\xff\xd8\xff'
PNG_MAGIC = b'\x89PNG\r\n\x1a\n'
WEBP_MAGIC_PREFIX = b'RIFF'
WEBP_MAGIC_TAG = b'WEBP'
PDF_MAGIC = b'%PDF-'

UUID_HEX_PATTERN = re.compile(r'^[0-9a-f]{32}\.[a-zA-Z0-9]+$', re.IGNORECASE)
UUID_DASH_PATTERN = re.compile(
    r'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[a-zA-Z0-9]+$',
    re.IGNORECASE,
)

DEFAULT_ASSETS = {
    'default_avatar.png',
    'default_nutri.png',
    'default_plan_cover.jpg',
}


def is_uuid_filename(filename: str) -> bool:
    return bool(UUID_HEX_PATTERN.match(filename) or UUID_DASH_PATTERN.match(filename))


def _resolve_output_base(media_root: Path, explicit_dir: str | None) -> Path:
    if explicit_dir:
        return Path(explicit_dir).resolve()
    env_dir = os.environ.get('MEDIA_AUDIT_OUTPUT_DIR', '').strip()
    if env_dir:
        return Path(env_dir).resolve()
    configured = getattr(settings, 'MEDIA_AUDIT_OUTPUT_DIR', None)
    if configured:
        return Path(configured).resolve()
    # Default outside the git repo tree: a sibling of the repo root.
    # BASE_DIR = <repo>/backend/nutriplatform, so parents[1] = <repo>.
    repo_root = Path(settings.BASE_DIR).resolve().parents[1]
    return (repo_root.parent / f'{repo_root.name}_media_audit').resolve()


class Command(BaseCommand):
    help = "Audits and sanitizes media files, reporting legacy names, missing files, corrupt files, and distinct URL prefixes."

    def add_arguments(self, parser):
        parser.add_argument(
            '--apply',
            action='store_true',
            default=False,
            help='Execute re-encoding, UUID renaming, DB migration, and move corrupted files.',
        )
        parser.add_argument(
            '--output-dir',
            type=str,
            default=None,
            help='Base directory for backup, quarantine, and mapping JSON (defaults outside git repo).',
        )

    def handle(self, *args, **options):
        apply_changes = options['apply']
        dry_run = not apply_changes
        media_root = Path(settings.MEDIA_ROOT).resolve()
        output_base = _resolve_output_base(media_root, options.get('output_dir'))

        self.stdout.write(self.style.NOTICE(f"Media Root:  {media_root}"))
        self.stdout.write(self.style.NOTICE(f"Output Base: {output_base}"))
        self.stdout.write(self.style.NOTICE(f"Execution Mode: {'APPLY' if apply_changes else 'DRY-RUN (Audit Only)'}\n"))

        # -------------------------------------------------------------
        # 1. Audit Database URL references
        # -------------------------------------------------------------
        db_fields = [
            (Client, 'profile_photo_url'),
            (Nutritionist, 'profile_photo_url'),
            (Nutritionist, 'cert_image_url'),
            (Plan, 'cover_image_url'),
            (Post, 'image_url'),
            (AICalorieLog, 'image_url'),
            (AICalorieLog, 'segmented_image_url'),
        ]

        distinct_prefixes = set()
        db_records = []  # list of dicts: {model, field, id, url}
        db_referenced_relpaths = set()
        missing_db_files = []

        with transaction.atomic():
            from nutriplatform.middleware.rls import set_rls_context
            set_rls_context(is_staff=True)
            for model, field_name in db_fields:
                qs = model.objects.exclude(**{f"{field_name}__isnull": True}).exclude(**{field_name: ""})
                for obj in qs:
                    raw_url = getattr(obj, field_name)
                    if not raw_url:
                        continue
                    clean_url = raw_url.lstrip('/')
                    db_referenced_relpaths.add(clean_url)
                    
                    # Determine prefix
                    parts = clean_url.split('/')
                    if len(parts) > 1:
                        prefix = '/'.join(parts[:-1]) + '/'
                    else:
                        prefix = '(root)/'
                    distinct_prefixes.add(prefix)

                    rec = {
                        'model': model.__name__,
                        'field': field_name,
                        'id': obj.pk,
                        'url': raw_url,
                        'clean_url': clean_url,
                        'filename': parts[-1],
                    }
                    db_records.append(rec)

                    # Check existence on disk
                    if clean_url in DEFAULT_ASSETS:
                        full_path = media_root / clean_url
                        if not full_path.exists():
                            pass
                    else:
                        full_path = media_root / clean_url
                        if not full_path.exists():
                            missing_db_files.append(rec)

        # -------------------------------------------------------------
        # 2. Audit Disk Files in MEDIA_ROOT
        # -------------------------------------------------------------
        disk_files = []  # dict of info per file
        non_uuid_files = []
        corrupt_files = []
        orphaned_files = []
        gif_files_plan = []

        # Directories to ignore
        ignore_dirs = {'.git', 'quarantine', 'corrupted', '__pycache__'}

        for root, dirs, files in os.walk(media_root):
            # Exclude ignored dirs
            dirs[:] = [d for d in dirs if d not in ignore_dirs]

            for fname in files:
                fpath = Path(root) / fname
                rel_path = fpath.relative_to(media_root).as_posix()

                # Check UUID naming
                is_uuid = is_uuid_filename(fname)
                if not is_uuid and rel_path not in DEFAULT_ASSETS:
                    non_uuid_files.append(rel_path)

                # Magic byte & integrity inspection
                file_status = 'ok'
                file_error = None

                try:
                    with open(fpath, 'rb') as f:
                        header = f.read(32)

                    ext = fpath.suffix.lower()
                    if ext == '.pdf':
                        if not header.startswith(PDF_MAGIC):
                            file_status = 'invalid_magic'
                            file_error = 'Missing %PDF- header'
                        else:
                            try:
                                reader = pypdf.PdfReader(str(fpath))
                                if len(reader.pages) == 0:
                                    file_status = 'corrupt'
                                    file_error = 'Empty PDF'
                            except Exception as e:
                                file_status = 'corrupt'
                                file_error = f'pypdf error: {str(e)}'
                    else:
                        # Image check
                        is_valid_magic = (
                            header.startswith(JPEG_MAGIC)
                            or header.startswith(PNG_MAGIC)
                            or (header.startswith(WEBP_MAGIC_PREFIX) and header[8:12] == WEBP_MAGIC_TAG)
                            or header.startswith(b'GIF87a')
                            or header.startswith(b'GIF89a')
                        )
                        if not is_valid_magic:
                            file_status = 'invalid_magic'
                            file_error = f'Unrecognized header: {header[:8].hex()}'
                        else:
                            try:
                                with Image.open(fpath) as img:
                                    fmt = (img.format or '').upper()
                                    mode = img.mode
                                    size = img.size
                                    n_frames = getattr(img, 'n_frames', 1)
                                    img.verify()
                                with Image.open(fpath) as img:
                                    img.load()
                                if fmt == 'GIF' or ext == '.gif':
                                    ref_recs = [r for r in db_records if r['clean_url'] == rel_path]
                                    gif_files_plan.append({
                                        'rel_path': rel_path,
                                        'format': fmt,
                                        'mode': mode,
                                        'size': size,
                                        'n_frames': n_frames,
                                        'db_refs': ref_recs,
                                    })
                            except Exception as e:
                                file_status = 'corrupt'
                                file_error = f'Pillow error: {str(e)}'

                except Exception as e:
                    file_status = 'unreadable'
                    file_error = str(e)

                if file_status != 'ok':
                    corrupt_files.append({
                        'rel_path': rel_path,
                        'status': file_status,
                        'error': file_error,
                    })

                # Check orphan status
                if rel_path not in db_referenced_relpaths and rel_path not in DEFAULT_ASSETS:
                    orphaned_files.append(rel_path)

                disk_files.append({
                    'rel_path': rel_path,
                    'size': fpath.stat().st_size,
                    'status': file_status,
                    'error': file_error,
                    'is_uuid': is_uuid,
                })

        # -------------------------------------------------------------
        # 3. Output Structured Report
        # -------------------------------------------------------------
        self.stdout.write(self.style.SUCCESS("=" * 70))
        self.stdout.write(self.style.SUCCESS("MEDIA STORAGE AUDIT REPORT"))
        self.stdout.write(self.style.SUCCESS("=" * 70))

        self.stdout.write("\n1. DISTINCT URL PREFIXES IN DATABASE:")
        for prefix in sorted(distinct_prefixes):
            count = sum(1 for r in db_records if r['clean_url'].startswith(prefix) or (prefix == '(root)/' and '/' not in r['clean_url']))
            self.stdout.write(f"   - {prefix:<30} ({count} records)")

        self.stdout.write(f"\n2. DISK FILES WITH CLIENT-SUPPLIED (NON-UUID) NAMES ({len(non_uuid_files)} found):")
        for f in sorted(non_uuid_files)[:25]:
            self.stdout.write(f"   - {f}")
        if len(non_uuid_files) > 25:
            self.stdout.write(f"   ... and {len(non_uuid_files) - 25} more.")

        self.stdout.write(f"\n3. CORRUPT OR INVALID FILES ON DISK ({len(corrupt_files)} found):")
        for c in corrupt_files:
            self.stdout.write(f"   - {c['rel_path']}: [{c['status']}] {c['error']}")
        if not corrupt_files:
            self.stdout.write("   (None)")

        self.stdout.write(f"\n4. DATABASE RECORDS POINTING TO MISSING FILES ({len(missing_db_files)} found):")
        for m in missing_db_files:
            self.stdout.write(f"   - {m['model']}.{m['field']} (ID {m['id']}): {m['url']}")
        if not missing_db_files:
            self.stdout.write("   (None)")

        self.stdout.write(f"\n5. ORPHANED FILES ON DISK NOT REFERENCED BY DB ({len(orphaned_files)} found):")
        for o in sorted(orphaned_files)[:20]:
            self.stdout.write(f"   - {o}")
        if len(orphaned_files) > 20:
            self.stdout.write(f"   ... and {len(orphaned_files) - 20} more.")

        self.stdout.write(f"\n6. LEGACY GIF FILES ON DISK ({len(gif_files_plan)} found):")
        for g in sorted(gif_files_plan, key=lambda x: x['rel_path']):
            if g['db_refs']:
                refs_str = ", ".join(f"{r['model']}#{r['id']}.{r['field']}" for r in g['db_refs'])
                plan_str = f"CONVERT_GIF_TO_PNG (first frame -> <uuid4hex>.png, update DB [{refs_str}], backup original)"
            else:
                plan_str = "ORPHANED_GIF (valid legacy GIF, not referenced by any DB row; skipped by DB migration)"
            self.stdout.write(
                f"   - {g['rel_path']}: format={g['format']} mode={g['mode']} size={g['size']} frames={g['n_frames']} -> {plan_str}"
            )
        if not gif_files_plan:
            self.stdout.write("   (None)")

        self.stdout.write(f"\nSUMMARY STATISTICS:")
        self.stdout.write(f"   - Total DB media references: {len(db_records)}")
        self.stdout.write(f"   - Total files on disk:       {len(disk_files)}")
        self.stdout.write(f"   - Non-UUID files:            {len(non_uuid_files)}")
        self.stdout.write(f"   - Corrupt/invalid files:     {len(corrupt_files)}")
        self.stdout.write(f"   - Missing files (in DB):     {len(missing_db_files)}")
        self.stdout.write(f"   - Orphaned files (on disk):  {len(orphaned_files)}")
        self.stdout.write(f"   - Legacy GIF files on disk:  {len(gif_files_plan)}")

        # -------------------------------------------------------------
        # 4. Apply Operations (only if --apply)
        # -------------------------------------------------------------
        if dry_run:
            self.stdout.write(self.style.WARNING("\n[DRY RUN] No files modified or moved. Use --apply to execute changes."))
            return

        self.stdout.write(self.style.NOTICE("\n--- EXECUTING SANITIZATION & MIGRATION (--apply) ---"))
        now_ts = datetime.datetime.now().strftime('%Y%m%d_%H%M%S')
        output_base.mkdir(parents=True, exist_ok=True)
        backup_dir = output_base / f"media_backup_{now_ts}"
        quarantine_dir = output_base / f"media_quarantine_{now_ts}"
        mapping_file = output_base / f"media_migration_mapping_{now_ts}.json"

        quarantine_dir.mkdir(parents=True, exist_ok=True)
        backup_dir.mkdir(parents=True, exist_ok=True)

        mapping_data = {
            "timestamp": datetime.datetime.now().isoformat(),
            "media_root": str(media_root),
            "backup_dir": str(backup_dir),
            "quarantine_dir": str(quarantine_dir),
            "migrations": [],
            "quarantined": [],
        }

        # 1. Move corrupt files to out-of-tree quarantine
        for c in corrupt_files:
            src = media_root / c['rel_path']
            dest = quarantine_dir / Path(c['rel_path']).name
            self.stdout.write(f"Moving corrupt file: {c['rel_path']} -> quarantine/{dest.name}")
            shutil.move(str(src), str(dest))
            mapping_data["quarantined"].append({
                "rel_path": c['rel_path'],
                "quarantine_path": str(dest),
                "error": c['error'],
            })

        # 2. Re-encode, convert GIFs, and migrate non-UUID DB files
        migrated_count = 0
        with transaction.atomic():
            # Transaction-local staff elevation so migrations succeed under SET ROLE nutriplatform_app
            from nutriplatform.middleware.rls import set_rls_context
            set_rls_context(is_staff=True)

            for rec in db_records:
                clean_url = rec['clean_url']
                # Skip default assets and ai_logs
                if clean_url in DEFAULT_ASSETS or clean_url.startswith('ai_logs/'):
                    continue
                old_path = media_root / clean_url
                if not old_path.exists():
                    continue

                fname = Path(clean_url).name
                if is_uuid_filename(fname):
                    continue

                prefix = Path(clean_url).parent.as_posix()
                ext = old_path.suffix.lower()

                # Read raw bytes and backup to out-of-tree backup folder
                raw_bytes = old_path.read_bytes()
                orig_hash = hashlib.sha256(raw_bytes).hexdigest()

                backup_target = backup_dir / clean_url
                backup_target.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(str(old_path), str(backup_target))

                # Process file
                action = 'reencode'
                if ext == '.pdf':
                    new_filename = f"{uuid.uuid4().hex}.pdf"
                    new_relpath = f"{prefix}/{new_filename}" if prefix != '.' else new_filename
                    new_path = media_root / new_relpath
                    new_path.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copy2(str(old_path), str(new_path))
                    new_bytes = raw_bytes
                    action = 'rename_uuid_pdf'
                else:
                    try:
                        sanitized = sanitize_image_bytes(raw_bytes, allowed_formats=LEGACY_ALLOWED_FORMATS)
                        action = 'convert_gif_to_png' if sanitized.source_format == 'GIF' else 'reencode_strip_exif'
                        new_filename = f"{uuid.uuid4().hex}.{sanitized.ext}"
                        new_relpath = f"{prefix}/{new_filename}" if prefix != '.' else new_filename
                        new_path = media_root / new_relpath
                        new_path.parent.mkdir(parents=True, exist_ok=True)
                        new_bytes = sanitized.data
                        with open(new_path, 'wb') as out_f:
                            out_f.write(new_bytes)
                    except Exception as err:
                        self.stdout.write(self.style.ERROR(f"Failed to sanitize {clean_url}: {err}"))
                        continue

                new_hash = hashlib.sha256(new_bytes).hexdigest()
                old_path.unlink()

                # Update DB record
                model_cls = {
                    'Client': Client,
                    'Nutritionist': Nutritionist,
                    'Plan': Plan,
                    'Post': Post,
                    'AICalorieLog': AICalorieLog,
                }[rec['model']]

                model_cls.objects.filter(pk=rec['id']).update(**{rec['field']: new_relpath})
                migrated_count += 1

                mapping_data["migrations"].append({
                    "model": rec['model'],
                    "field": rec['field'],
                    "id": rec['id'],
                    "old_relpath": clean_url,
                    "new_relpath": new_relpath,
                    "original_sha256": orig_hash,
                    "new_sha256": new_hash,
                    "action": action,
                    "backup_path": str(backup_target),
                })
                self.stdout.write(f"Migrated {clean_url} -> {new_relpath} [{action}] (Model {rec['model']} ID {rec['id']})")

        # Save mapping file outside MEDIA_ROOT
        mapping_file.write_text(json.dumps(mapping_data, indent=2), encoding='utf-8')
        self.stdout.write(self.style.SUCCESS(f"\n[APPLY COMPLETE] Migrated {migrated_count} files and updated DB records."))
        self.stdout.write(self.style.SUCCESS(f"Backup folder: {backup_dir}"))
        self.stdout.write(self.style.SUCCESS(f"Mapping file:  {mapping_file}"))
