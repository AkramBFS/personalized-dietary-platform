from django.db import migrations


def apply_rls_hardening_and_functions(apps, schema_editor):
    if schema_editor.connection.vendor != 'postgresql':
        return

    statements = [
        # 1. Ensure default privileges for role postgres in schema public cover tables and sequences
        "GRANT USAGE ON SCHEMA public TO nutriplatform_app;",
        "GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO nutriplatform_app;",
        "GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO nutriplatform_app;",
        "ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO nutriplatform_app;",
        "ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO nutriplatform_app;",

        # 2. Separate app.is_system_worker from app.is_staff:
        #    ONLY rls_ai_calorie_logs_isolation honours app.is_system_worker = 'true'.
        "DROP POLICY IF EXISTS rls_ai_calorie_logs_isolation ON ai_calorie_logs;",
        """
        CREATE POLICY rls_ai_calorie_logs_isolation ON ai_calorie_logs
        FOR ALL
        TO PUBLIC
        USING (
            EXISTS (
                SELECT 1 FROM clients c
                WHERE c.client_id = ai_calorie_logs.client_id
                  AND c.user_id = NULLIF(current_setting('app.current_user_id', true), '')::integer
            )
            OR current_setting('app.is_staff', true) = 'true'
            OR current_setting('app.is_system_worker', true) = 'true'
        )
        WITH CHECK (
            EXISTS (
                SELECT 1 FROM clients c
                WHERE c.client_id = ai_calorie_logs.client_id
                  AND c.user_id = NULLIF(current_setting('app.current_user_id', true), '')::integer
            )
            OR current_setting('app.is_staff', true) = 'true'
            OR current_setting('app.is_system_worker', true) = 'true'
        );
        """,

        # 3. Enable and FORCE RLS on premium_subscriptions with owner + staff isolation
        "ALTER TABLE premium_subscriptions ENABLE ROW LEVEL SECURITY;",
        "ALTER TABLE premium_subscriptions FORCE ROW LEVEL SECURITY;",
        "DROP POLICY IF EXISTS rls_premium_subscriptions_isolation ON premium_subscriptions;",
        """
        CREATE POLICY rls_premium_subscriptions_isolation ON premium_subscriptions
        FOR ALL
        TO PUBLIC
        USING (
            EXISTS (
                SELECT 1 FROM clients c
                WHERE c.client_id = premium_subscriptions.client_id
                  AND c.user_id = NULLIF(current_setting('app.current_user_id', true), '')::integer
            )
            OR current_setting('app.is_staff', true) = 'true'
        )
        WITH CHECK (
            EXISTS (
                SELECT 1 FROM clients c
                WHERE c.client_id = premium_subscriptions.client_id
                  AND c.user_id = NULLIF(current_setting('app.current_user_id', true), '')::integer
            )
            OR current_setting('app.is_staff', true) = 'true'
        );
        """,

        # 4. Narrow SECURITY DEFINER functions owned by postgres (BYPASSRLS)
        #    Replacing web-tier is_system_worker elevations in client/views.py.

        # 4a. get_ai_queue_cap_metrics()
        """
        CREATE OR REPLACE FUNCTION public.get_ai_queue_cap_metrics()
        RETURNS integer
        LANGUAGE plpgsql
        SECURITY DEFINER
        SET search_path = pg_catalog, public
        AS $$
        DECLARE
            v_user_id text;
            v_is_staff boolean;
            v_count integer;
        BEGIN
            v_user_id := NULLIF(current_setting('app.current_user_id', true), '');
            v_is_staff := (current_setting('app.is_staff', true) = 'true');
            IF v_user_id IS NULL AND NOT v_is_staff THEN
                RAISE EXCEPTION 'Authentication required for get_ai_queue_cap_metrics'
                    USING ERRCODE = '42501';
            END IF;

            SELECT COUNT(*)::integer
              INTO v_count
              FROM public.ai_calorie_logs
             WHERE status IN ('queued', 'processing');

            RETURN COALESCE(v_count, 0);
        END;
        $$;
        """,
        "ALTER FUNCTION public.get_ai_queue_cap_metrics() OWNER TO postgres;",
        "REVOKE ALL ON FUNCTION public.get_ai_queue_cap_metrics() FROM PUBLIC;",
        "GRANT EXECUTE ON FUNCTION public.get_ai_queue_cap_metrics() TO nutriplatform_app;",

        # 4b. get_ai_queue_position(p_log_id bigint)
        """
        CREATE OR REPLACE FUNCTION public.get_ai_queue_position(p_log_id bigint)
        RETURNS integer
        LANGUAGE plpgsql
        SECURITY DEFINER
        SET search_path = pg_catalog, public
        AS $$
        DECLARE
            v_user_id integer;
            v_is_staff boolean;
            v_status text;
            v_logged_at timestamptz;
            v_pos integer;
        BEGIN
            v_user_id := NULLIF(current_setting('app.current_user_id', true), '')::integer;
            v_is_staff := (current_setting('app.is_staff', true) = 'true');

            SELECT l.status, l.logged_at
              INTO v_status, v_logged_at
              FROM public.ai_calorie_logs l
              JOIN public.clients c ON c.client_id = l.client_id
             WHERE l.id = p_log_id
               AND (c.user_id = v_user_id OR v_is_staff);

            IF NOT FOUND THEN
                RAISE EXCEPTION 'Permission denied or log not found for get_ai_queue_position'
                    USING ERRCODE = '42501';
            END IF;

            IF v_status <> 'queued' THEN
                RETURN 0;
            END IF;

            SELECT COUNT(*)::integer
              INTO v_pos
              FROM public.ai_calorie_logs
             WHERE status = 'queued'
               AND logged_at <= v_logged_at;

            RETURN COALESCE(v_pos, 0);
        END;
        $$;
        """,
        "ALTER FUNCTION public.get_ai_queue_position(bigint) OWNER TO postgres;",
        "REVOKE ALL ON FUNCTION public.get_ai_queue_position(bigint) FROM PUBLIC;",
        "GRANT EXECUTE ON FUNCTION public.get_ai_queue_position(bigint) TO nutriplatform_app;",

        # 4c. evaluate_ai_job_deadline(p_log_id bigint, p_max_age_seconds integer DEFAULT 180)
        """
        CREATE OR REPLACE FUNCTION public.evaluate_ai_job_deadline(
            p_log_id bigint,
            p_max_age_seconds integer DEFAULT 180
        )
        RETURNS boolean
        LANGUAGE plpgsql
        SECURITY DEFINER
        SET search_path = pg_catalog, public
        AS $$
        DECLARE
            v_user_id integer;
            v_is_staff boolean;
            v_exists boolean;
            v_updated integer;
        BEGIN
            v_user_id := NULLIF(current_setting('app.current_user_id', true), '')::integer;
            v_is_staff := (current_setting('app.is_staff', true) = 'true');

            SELECT EXISTS (
                SELECT 1
                  FROM public.ai_calorie_logs l
                  JOIN public.clients c ON c.client_id = l.client_id
                 WHERE l.id = p_log_id
                   AND (c.user_id = v_user_id OR v_is_staff)
            ) INTO v_exists;

            IF NOT v_exists THEN
                RAISE EXCEPTION 'Permission denied or log not found for evaluate_ai_job_deadline'
                    USING ERRCODE = '42501';
            END IF;

            UPDATE public.ai_calorie_logs
               SET status = 'failed',
                   error_code = 'AI_INFERENCE_TIMEOUT',
                   error_message = 'Job exceeded maximum queue lifetime of ' || p_max_age_seconds || 's',
                   completed_at = clock_timestamp(),
                   updated_at = clock_timestamp()
             WHERE id = p_log_id
               AND status IN ('queued', 'processing')
               AND logged_at < (clock_timestamp() - make_interval(secs => p_max_age_seconds));

            GET DIAGNOSTICS v_updated = ROW_COUNT;
            RETURN (v_updated > 0);
        END;
        $$;
        """,
        "ALTER FUNCTION public.evaluate_ai_job_deadline(bigint, integer) OWNER TO postgres;",
        "REVOKE ALL ON FUNCTION public.evaluate_ai_job_deadline(bigint, integer) FROM PUBLIC;",
        "GRANT EXECUTE ON FUNCTION public.evaluate_ai_job_deadline(bigint, integer) TO nutriplatform_app;",

        # 4d. get_ai_queue_health(p_lease_timeout_seconds integer DEFAULT 90)
        """
        CREATE OR REPLACE FUNCTION public.get_ai_queue_health(
            p_lease_timeout_seconds integer DEFAULT 90
        )
        RETURNS TABLE (
            queued_count bigint,
            processing_count bigint,
            pending_user_review_count bigint,
            saved_count bigint,
            failed_count bigint,
            cancelled_count bigint,
            oldest_queued_at timestamptz,
            stale_leases_count bigint
        )
        LANGUAGE plpgsql
        SECURITY DEFINER
        SET search_path = pg_catalog, public
        AS $$
        BEGIN
            IF current_setting('app.is_staff', true) IS DISTINCT FROM 'true' THEN
                RAISE EXCEPTION 'Staff privilege required for get_ai_queue_health'
                    USING ERRCODE = '42501';
            END IF;

            RETURN QUERY
            SELECT
                COUNT(*) FILTER (WHERE l.status = 'queued') AS queued_count,
                COUNT(*) FILTER (WHERE l.status = 'processing') AS processing_count,
                COUNT(*) FILTER (WHERE l.status = 'pending_user_review') AS pending_user_review_count,
                COUNT(*) FILTER (WHERE l.status = 'saved') AS saved_count,
                COUNT(*) FILTER (WHERE l.status = 'failed') AS failed_count,
                COUNT(*) FILTER (WHERE l.status = 'cancelled') AS cancelled_count,
                (MIN(l.logged_at) FILTER (WHERE l.status = 'queued'))::timestamptz AS oldest_queued_at,
                COUNT(*) FILTER (
                    WHERE l.status = 'processing'
                      AND l.claimed_at < (clock_timestamp() - make_interval(secs => p_lease_timeout_seconds))
                ) AS stale_leases_count
            FROM public.ai_calorie_logs l;
        END;
        $$;
        """,
        "ALTER FUNCTION public.get_ai_queue_health(integer) OWNER TO postgres;",
        "REVOKE ALL ON FUNCTION public.get_ai_queue_health(integer) FROM PUBLIC;",
        "GRANT EXECUTE ON FUNCTION public.get_ai_queue_health(integer) TO nutriplatform_app;",
    ]

    with schema_editor.connection.cursor() as cursor:
        for stmt in statements:
            cursor.execute(stmt)


def revert_rls_hardening_and_functions(apps, schema_editor):
    if schema_editor.connection.vendor != 'postgresql':
        return

    statements = [
        "DROP FUNCTION IF EXISTS public.get_ai_queue_health(integer);",
        "DROP FUNCTION IF EXISTS public.evaluate_ai_job_deadline(bigint, integer);",
        "DROP FUNCTION IF EXISTS public.get_ai_queue_position(bigint);",
        "DROP FUNCTION IF EXISTS public.get_ai_queue_cap_metrics();",

        "DROP POLICY IF EXISTS rls_premium_subscriptions_isolation ON premium_subscriptions;",
        "ALTER TABLE premium_subscriptions NO FORCE ROW LEVEL SECURITY;",
        "ALTER TABLE premium_subscriptions DISABLE ROW LEVEL SECURITY;",

        "DROP POLICY IF EXISTS rls_ai_calorie_logs_isolation ON ai_calorie_logs;",
        """
        CREATE POLICY rls_ai_calorie_logs_isolation ON ai_calorie_logs
        FOR ALL
        TO PUBLIC
        USING (
            EXISTS (
                SELECT 1 FROM clients c
                WHERE c.client_id = ai_calorie_logs.client_id
                  AND c.user_id = NULLIF(current_setting('app.current_user_id', true), '')::integer
            )
            OR current_setting('app.is_staff', true) = 'true'
        )
        WITH CHECK (
            EXISTS (
                SELECT 1 FROM clients c
                WHERE c.client_id = ai_calorie_logs.client_id
                  AND c.user_id = NULLIF(current_setting('app.current_user_id', true), '')::integer
            )
            OR current_setting('app.is_staff', true) = 'true'
        );
        """,
    ]

    with schema_editor.connection.cursor() as cursor:
        for stmt in statements:
            cursor.execute(stmt)


class Migration(migrations.Migration):

    dependencies = [
        ('client', '0009_abandon_legacy_processing_rls_safe'),
    ]

    operations = [
        migrations.RunPython(apply_rls_hardening_and_functions, revert_rls_hardening_and_functions),
    ]
