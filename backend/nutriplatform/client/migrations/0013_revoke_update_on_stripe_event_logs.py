from django.db import migrations


def revoke_update_on_stripe_event_logs(apps, schema_editor):
    with schema_editor.connection.cursor() as cursor:
        cursor.execute("SELECT 1 FROM pg_roles WHERE rolname = 'nutriplatform_app';")
        if not cursor.fetchone():
            return

        cursor.execute("""
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'public' AND table_name = 'stripe_event_logs';
        """)
        if cursor.fetchone():
            cursor.execute("REVOKE UPDATE ON TABLE public.stripe_event_logs FROM nutriplatform_app;")


def revert_revoke_update_on_stripe_event_logs(apps, schema_editor):
    with schema_editor.connection.cursor() as cursor:
        cursor.execute("SELECT 1 FROM pg_roles WHERE rolname = 'nutriplatform_app';")
        if not cursor.fetchone():
            return

        cursor.execute("""
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'public' AND table_name = 'stripe_event_logs';
        """)
        if cursor.fetchone():
            cursor.execute("GRANT UPDATE ON TABLE public.stripe_event_logs TO nutriplatform_app;")


class Migration(migrations.Migration):

    dependencies = [
        ('client', '0012_tighten_system_grants_and_restore_axes_logout'),
    ]

    operations = [
        migrations.RunPython(
            revoke_update_on_stripe_event_logs,
            reverse_code=revert_revoke_update_on_stripe_event_logs,
        ),
    ]
