from django.db import migrations


def tighten_system_grants_and_restore_axes_logout(apps, schema_editor):
    with schema_editor.connection.cursor() as cursor:
        cursor.execute("SELECT 1 FROM pg_roles WHERE rolname = 'nutriplatform_app';")
        if not cursor.fetchone():
            return

        # 1. Restore UPDATE on axes_accesslog so user_logged_out signal can update logout_time
        cursor.execute("""
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'public' AND table_name = 'axes_accesslog';
        """)
        if cursor.fetchone():
            cursor.execute("GRANT UPDATE ON TABLE public.axes_accesslog TO nutriplatform_app;")

        # 2. Tighten django_migrations, django_content_type, auth_permission to SELECT only
        for tbl in ['django_migrations', 'django_content_type', 'auth_permission']:
            cursor.execute(f"""
                SELECT 1 FROM information_schema.tables 
                WHERE table_schema = 'public' AND table_name = '{tbl}';
            """)
            if cursor.fetchone():
                cursor.execute(f"REVOKE INSERT, UPDATE, DELETE ON TABLE public.{tbl} FROM nutriplatform_app;")


def reverse_tighten_system_grants(apps, schema_editor):
    with schema_editor.connection.cursor() as cursor:
        cursor.execute("SELECT 1 FROM pg_roles WHERE rolname = 'nutriplatform_app';")
        if not cursor.fetchone():
            return

        cursor.execute("""
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'public' AND table_name = 'axes_accesslog';
        """)
        if cursor.fetchone():
            cursor.execute("REVOKE UPDATE ON TABLE public.axes_accesslog FROM nutriplatform_app;")

        for tbl in ['django_migrations', 'django_content_type', 'auth_permission']:
            cursor.execute(f"""
                SELECT 1 FROM information_schema.tables 
                WHERE table_schema = 'public' AND table_name = '{tbl}';
            """)
            if cursor.fetchone():
                cursor.execute(f"GRANT INSERT, UPDATE, DELETE ON TABLE public.{tbl} TO nutriplatform_app;")


class Migration(migrations.Migration):

    dependencies = [
        ('client', '0011_restrict_app_role_grants'),
    ]

    operations = [
        migrations.RunPython(
            tighten_system_grants_and_restore_axes_logout,
            reverse_code=reverse_tighten_system_grants,
        ),
    ]
