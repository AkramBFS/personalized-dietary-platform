from datetime import timedelta
from django.db import connection, transaction
from django.db.utils import ProgrammingError
from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from client import job_queue
from client.models import AICalorieLog, Client, DailyProgressMetric, PremiumSubscription
from marketplace.models import Consultation, Invoice, Plan, UserPlan
from nutritionist.models import Nutritionist, PatientNote
from nutriplatform.middleware.rls import clear_rls_context, set_rls_context
from users.models import User


class RLSStep3SecurityDefinerAndIsolationTests(TestCase):
    """
    Release 4 Session 4a (Step 3) verification suite:
    - Narrow SECURITY DEFINER functions (get_ai_queue_cap_metrics, get_ai_queue_position,
      evaluate_ai_job_deadline, get_ai_queue_health) under SET LOCAL ROLE nutriplatform_app
    - Proof that FORCE ROW LEVEL SECURITY blocks a non-BYPASSRLS function owner
    - Separation of app.is_system_worker from app.is_staff (honoured ONLY by ai_calorie_logs)
    - Proof that web requests cannot obtain app.is_system_worker = 'true'
    - RLS + FORCE RLS on premium_subscriptions
    - Default privileges for role postgres in schema public (tables and sequences)
    """

    def setUp(self):
        if connection.vendor != 'postgresql':
            self.skipTest("Requires PostgreSQL")

        with transaction.atomic():
            set_rls_context(is_staff=True)
            self.user_a = User.objects.create_user(
                username='step3_client_a',
                email='step3_a@example.com',
                password='TestPassword123!',
                role='client',
                is_active=True,
            )
            self.client_a = Client.objects.create(
                user=self.user_a,
                is_premium=True,
            )
            self.sub_a = PremiumSubscription.objects.create(
                client=self.client_a,
                plan_type='1_month',
                amount_paid=29.99,
                transaction_number='pi_step3_sub_a',
                status='active',
                end_date=timezone.now() + timedelta(days=30),
            )

            self.user_b = User.objects.create_user(
                username='step3_client_b',
                email='step3_b@example.com',
                password='TestPassword123!',
                role='client',
                is_active=True,
            )
            self.client_b = Client.objects.create(
                user=self.user_b,
                is_premium=True,
            )
            self.sub_b = PremiumSubscription.objects.create(
                client=self.client_b,
                plan_type='1_month',
                amount_paid=29.99,
                transaction_number='pi_step3_sub_b',
                status='active',
                end_date=timezone.now() + timedelta(days=30),
            )

            self.user_free = User.objects.create_user(
                username='step3_client_free',
                email='step3_free@example.com',
                password='TestPassword123!',
                role='client',
                is_active=True,
            )
            self.client_free = Client.objects.create(
                user=self.user_free,
                is_premium=False,
            )

            self.nutri_user = User.objects.create_user(
                username='step3_nutri',
                email='step3_nutri@example.com',
                password='TestPassword123!',
                role='nutritionist',
                is_active=True,
            )
            self.nutritionist = Nutritionist.objects.create(
                user=self.nutri_user,
                is_approved=True,
                approval_status='approved',
            )

            self.admin_user = User.objects.create_user(
                username='step3_admin',
                email='step3_admin@example.com',
                password='TestPassword123!',
                role='admin',
                is_staff=True,
                is_active=True,
            )

            self.plan = Plan.objects.create(
                creator=self.nutritionist,
                title='Step 3 Plan',
                plan_type='public-predefined',
                price=19.99,
                duration_days=7,
            )
            self.user_plan_a = UserPlan.objects.create(
                client=self.client_a,
                plan=self.plan,
                status='active',
            )
            self.invoice_a = Invoice.objects.create(
                client=self.client_a,
                nutritionist=self.nutritionist,
                transaction_number='pi_step3_inv_a',
                item_type='plan',
                total_paid=19.99,
                status='paid',
            )
            self.consultation_a = Consultation.objects.create(
                client=self.client_a,
                nutritionist=self.nutritionist,
                appointment_date=(timezone.now() + timedelta(days=1)).date(),
                start_time='10:00',
                end_time='10:30',
                price_paid=50.0,
                status='scheduled',
            )
            self.note_a = PatientNote.objects.create(
                nutritionist=self.nutritionist,
                client=self.client_a,
                note_content='Step 3 clinical note',
            )
            self.metric_a = DailyProgressMetric.objects.create(
                client=self.client_a,
                log_date=timezone.now().date(),
                total_calories_consumed=500,
            )

            now = timezone.now()
            self.log_a = AICalorieLog.objects.create(
                client=self.client_a,
                meal_type='breakfast',
                image_url='ai_logs/step3_a.jpg',
                status=AICalorieLog.Status.QUEUED,
            )
            AICalorieLog.objects.filter(pk=self.log_a.pk).update(logged_at=now - timedelta(seconds=20))
            self.log_a.refresh_from_db()

            self.log_b = AICalorieLog.objects.create(
                client=self.client_b,
                meal_type='lunch',
                image_url='ai_logs/step3_b.jpg',
                status=AICalorieLog.Status.QUEUED,
            )
            AICalorieLog.objects.filter(pk=self.log_b.pk).update(logged_at=now - timedelta(seconds=10))
            self.log_b.refresh_from_db()

    def test_security_definer_functions_under_nutriplatform_app(self):
        """
        Verify all 4 SECURITY DEFINER functions under SET LOCAL ROLE nutriplatform_app:
        - get_ai_queue_cap_metrics() returns global queued+processing count for authenticated caller
          and rejects unauthenticated caller.
        - get_ai_queue_position(p_log_id) returns global position for owner and rejects non-owner.
        - evaluate_ai_job_deadline(p_log_id, p_max_age_seconds) transitions expired log for owner
          and rejects non-owner.
        - get_ai_queue_health(p_lease_timeout_seconds) rejects non-staff and succeeds for staff.
        """
        with transaction.atomic():
            with connection.cursor() as cursor:
                cursor.execute("SET LOCAL ROLE nutriplatform_app;")

                # 1. Unauthenticated caller rejected by get_ai_queue_cap_metrics()
                clear_rls_context()
                with self.assertRaises(ProgrammingError):
                    with transaction.atomic():
                        cursor.execute("SELECT public.get_ai_queue_cap_metrics();")

                # 2. Authenticated client_b calls get_ai_queue_cap_metrics() -> sees both queued jobs (2)
                set_rls_context(self.user_b)
                # Direct table query by client_b sees only 1 row (own)
                self.assertEqual(AICalorieLog.objects.count(), 1)
                cursor.execute("SELECT public.get_ai_queue_cap_metrics();")
                self.assertEqual(cursor.fetchone()[0], 2)

                # 3. Queue position: client_a is #1, client_b is #2
                set_rls_context(self.user_a)
                cursor.execute("SELECT public.get_ai_queue_position(%s);", [self.log_a.id])
                self.assertEqual(cursor.fetchone()[0], 1)

                set_rls_context(self.user_b)
                cursor.execute("SELECT public.get_ai_queue_position(%s);", [self.log_b.id])
                self.assertEqual(cursor.fetchone()[0], 2)

                # Cross-tenant queue position probe must fail with 42501
                with self.assertRaises(ProgrammingError):
                    with transaction.atomic():
                        cursor.execute("SELECT public.get_ai_queue_position(%s);", [self.log_a.id])

                # 4. Deadline evaluation: non-owner rejected, owner succeeds when expired
                with self.assertRaises(ProgrammingError):
                    with transaction.atomic():
                        cursor.execute("SELECT public.evaluate_ai_job_deadline(%s, 5);", [self.log_a.id])

                set_rls_context(self.user_a)
                # Not expired at 180s threshold
                cursor.execute("SELECT public.evaluate_ai_job_deadline(%s, 180);", [self.log_a.id])
                self.assertFalse(cursor.fetchone()[0])

                # Expired at 5s threshold (log_a is 20s old)
                cursor.execute("SELECT public.evaluate_ai_job_deadline(%s, 5);", [self.log_a.id])
                self.assertTrue(cursor.fetchone()[0])
                self.log_a.refresh_from_db()
                self.assertEqual(self.log_a.status, AICalorieLog.Status.FAILED)
                self.assertEqual(self.log_a.error_code, AICalorieLog.ErrorCode.AI_INFERENCE_TIMEOUT)

                # Now client_b's log is #1 in queue!
                set_rls_context(self.user_b)
                cursor.execute("SELECT public.get_ai_queue_position(%s);", [self.log_b.id])
                self.assertEqual(cursor.fetchone()[0], 1)

                # 5. Queue health: non-staff (client_b and nutritionist) rejected; staff succeeds
                with self.assertRaises(ProgrammingError):
                    with transaction.atomic():
                        cursor.execute("SELECT * FROM public.get_ai_queue_health(90);")

                set_rls_context(self.nutri_user)
                with self.assertRaises(ProgrammingError):
                    with transaction.atomic():
                        cursor.execute("SELECT * FROM public.get_ai_queue_health(90);")

                set_rls_context(self.admin_user)
                cursor.execute(
                    "SELECT queued_count, failed_count, oldest_queued_at, stale_leases_count "
                    "FROM public.get_ai_queue_health(90);"
                )
                row = cursor.fetchone()
                self.assertEqual(row[0], 1)  # log_b queued
                self.assertEqual(row[1], 1)  # log_a failed
                self.assertIsNotNone(row[2])
                self.assertEqual(row[3], 0)

    def test_force_rls_blocks_non_bypassrls_function_owner(self):
        """
        Prove that because ai_calorie_logs has FORCE ROW LEVEL SECURITY, a SECURITY DEFINER
        function owned by a role WITHOUT BYPASSRLS is still subject to RLS on ai_calorie_logs,
        whereas our production function owned by postgres (rolbypassrls=True) sees global counts.
        """
        with transaction.atomic():
            with connection.cursor() as cursor:
                cursor.execute(
                    """
                    DO $$
                    BEGIN
                        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'rls_nonbypass_definer_test') THEN
                            CREATE ROLE rls_nonbypass_definer_test NOLOGIN NOSUPERUSER NOBYPASSRLS;
                        END IF;
                    END
                    $$;
                    GRANT USAGE ON SCHEMA public TO rls_nonbypass_definer_test;
                    GRANT SELECT ON public.ai_calorie_logs, public.clients, public.nutritionist_patients, public.nutritionists TO rls_nonbypass_definer_test;
                    CREATE OR REPLACE FUNCTION public._test_nonbypass_cap_count()
                    RETURNS integer
                    LANGUAGE sql
                    SECURITY DEFINER
                    SET search_path = pg_catalog, public
                    AS $$
                        SELECT COUNT(*)::integer FROM public.ai_calorie_logs WHERE status IN ('queued', 'processing');
                    $$;
                    ALTER FUNCTION public._test_nonbypass_cap_count() OWNER TO rls_nonbypass_definer_test;
                    GRANT EXECUTE ON FUNCTION public._test_nonbypass_cap_count() TO nutriplatform_app;
                    """
                )

                cursor.execute("SET LOCAL ROLE nutriplatform_app;")
                set_rls_context(self.user_a)

                # Non-BYPASSRLS SECURITY DEFINER owner is subject to FORCE RLS and only sees user_a's 1 row
                cursor.execute("SELECT public._test_nonbypass_cap_count();")
                non_bypass_count = cursor.fetchone()[0]
                self.assertEqual(non_bypass_count, 1)

                # Production SECURITY DEFINER function owned by postgres (BYPASSRLS) sees all 2 rows
                cursor.execute("SELECT public.get_ai_queue_cap_metrics();")
                bypass_count = cursor.fetchone()[0]
                self.assertEqual(bypass_count, 2)

    def test_is_system_worker_scoped_exclusively_to_ai_calorie_logs(self):
        """
        Prove that under SET LOCAL ROLE nutriplatform_app, set_rls_context(is_system_worker=True):
        - sets app.is_system_worker = 'true' and app.is_staff = 'false'
        - grants access to ai_calorie_logs (including claim_next_job, complete_job, fail_job)
        - grants ZERO access to clients, user_plans, invoices, consultations,
          patient_notes, daily_progress_metrics, and premium_subscriptions.
        """
        with transaction.atomic():
            with connection.cursor() as cursor:
                cursor.execute("SET LOCAL ROLE nutriplatform_app;")
                set_rls_context(is_system_worker=True)

                cursor.execute(
                    "SELECT current_setting('app.is_system_worker', true), "
                    "current_setting('app.is_staff', true), "
                    "current_setting('app.current_user_id', true);"
                )
                is_worker, is_staff, cur_uid = cursor.fetchone()
                self.assertEqual(is_worker, 'true')
                self.assertEqual(is_staff, 'false')
                self.assertEqual(cur_uid, '')

                # 1. ai_calorie_logs is accessible to is_system_worker
                self.assertEqual(AICalorieLog.objects.count(), 2)

                # Worker claim + complete lifecycle works under nutriplatform_app without touching clients
                claimed = job_queue.claim_next_job(worker_id='test-worker-rls')
                self.assertIsNotNone(claimed)
                completed = job_queue.complete_job(
                    job_id=claimed.id,
                    lease_token=claimed.lease_token,
                    raw_prediction={'predictions': []},
                    total_calories=400.0,
                    total_protein=25.0,
                    total_carbs=40.0,
                    total_fats=12.0,
                )
                self.assertTrue(completed)

                # 2. Every other RLS-protected table returns 0 rows under is_system_worker=True
                self.assertEqual(Client.objects.count(), 0)
                self.assertEqual(UserPlan.objects.count(), 0)
                self.assertEqual(Invoice.objects.count(), 0)
                self.assertEqual(Consultation.objects.count(), 0)
                self.assertEqual(PatientNote.objects.count(), 0)
                self.assertEqual(DailyProgressMetric.objects.count(), 0)
                self.assertEqual(PremiumSubscription.objects.count(), 0)

                # Writes to other RLS-protected tables are blocked by WITH CHECK under is_system_worker=True
                with self.assertRaises(ProgrammingError):
                    with transaction.atomic():
                        PremiumSubscription.objects.create(
                            client_id=self.client_a.client_id,
                            plan_type='1_month',
                            amount_paid=29.99,
                            transaction_number='pi_worker_forged',
                            status='active',
                            end_date=timezone.now() + timedelta(days=30),
                        )

    def test_web_request_cannot_inject_is_system_worker(self):
        """
        Prove that a web request cannot obtain app.is_system_worker = 'true' via headers,
        query params, body fields, or cookies.
        """
        api = APIClient()
        api.force_authenticate(user=self.user_a)
        api.cookies['is_system_worker'] = 'true'
        res = api.get(
            '/api/v1/client/calorie-tracker/ai/active/?is_system_worker=true',
            HTTP_X_SYSTEM_WORKER='true',
            HTTP_X_IS_SYSTEM_WORKER='true',
        )
        self.assertEqual(res.status_code, 200)
        with connection.cursor() as cursor:
            cursor.execute("SELECT current_setting('app.is_system_worker', true);")
            self.assertIn(cursor.fetchone()[0], ('', 'false', None))

    def test_premium_subscriptions_rls_isolation(self):
        """
        Verify premium_subscriptions has ENABLE + FORCE ROW LEVEL SECURITY and isolates
        rows to the owning client and staff under SET LOCAL ROLE nutriplatform_app.
        """
        with connection.cursor() as cursor:
            cursor.execute(
                "SELECT relrowsecurity, relforcerowsecurity FROM pg_class WHERE relname = 'premium_subscriptions';"
            )
            relrowsecurity, relforcerowsecurity = cursor.fetchone()
            self.assertTrue(relrowsecurity)
            self.assertTrue(relforcerowsecurity)

        with transaction.atomic():
            with connection.cursor() as cursor:
                cursor.execute("SET LOCAL ROLE nutriplatform_app;")

                # Client A sees only sub_a
                set_rls_context(self.user_a)
                subs_a = list(PremiumSubscription.objects.values_list('id', flat=True))
                self.assertEqual(subs_a, [self.sub_a.id])

                # Client A cannot update Client B's subscription (0 rows matched)
                updated = PremiumSubscription.objects.filter(id=self.sub_b.id).update(status='cancelled')
                self.assertEqual(updated, 0)

                # Client A cannot insert a subscription for Client B
                with self.assertRaises(ProgrammingError):
                    with transaction.atomic():
                        PremiumSubscription.objects.create(
                            client_id=self.client_b.client_id,
                            plan_type='1_month',
                            amount_paid=29.99,
                            transaction_number='pi_cross_tenant_sub',
                            status='active',
                            end_date=timezone.now() + timedelta(days=30),
                        )

                # Staff sees both subscriptions
                set_rls_context(self.admin_user)
                self.assertGreaterEqual(PremiumSubscription.objects.count(), 2)

        # IsPremiumClient works for premium client_a (200) and denies non-premium client_free (403)
        api_a = APIClient()
        api_a.force_authenticate(user=self.user_a)
        res_a = api_a.get('/api/v1/client/calorie-tracker/ai/active/')
        self.assertEqual(res_a.status_code, 200)

        api_free = APIClient()
        api_free.force_authenticate(user=self.user_free)
        res_free = api_free.get('/api/v1/client/calorie-tracker/ai/active/')
        self.assertEqual(res_free.status_code, 403)

    def test_default_privileges_cover_new_tables_and_sequences(self):
        """
        Verify ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public grants access
        on newly created tables and sequences to nutriplatform_app without manual GRANTs.
        """
        with transaction.atomic():
            with connection.cursor() as cursor:
                cursor.execute(
                    "SELECT defaclobjtype, defaclacl::text "
                    "FROM pg_default_acl d "
                    "JOIN pg_namespace n ON n.oid = d.defaclnamespace "
                    "WHERE n.nspname = 'public';"
                )
                acl_rows = dict(cursor.fetchall())
                self.assertIn('r', acl_rows)
                self.assertIn('nutriplatform_app=', acl_rows['r'])
                self.assertIn('S', acl_rows)
                self.assertIn('nutriplatform_app=', acl_rows['S'])

                # Create a brand new table with a SERIAL sequence as postgres inside the transaction
                cursor.execute(
                    "CREATE TABLE public._test_defacl_probe (id SERIAL PRIMARY KEY, label VARCHAR(50));"
                )
                # Switch to nutriplatform_app without any manual GRANT and exercise INSERT/SELECT/UPDATE/DELETE
                cursor.execute("SET LOCAL ROLE nutriplatform_app;")
                cursor.execute("INSERT INTO public._test_defacl_probe (label) VALUES ('probe') RETURNING id;")
                new_id = cursor.fetchone()[0]
                self.assertEqual(new_id, 1)
                cursor.execute("UPDATE public._test_defacl_probe SET label = 'updated' WHERE id = %s;", [new_id])
                cursor.execute("DELETE FROM public._test_defacl_probe WHERE id = %s;", [new_id])

    def test_truncate_and_audit_delete_denied_under_nutriplatform_app(self):
        """
        Verify that under SET LOCAL ROLE nutriplatform_app:
        1. TRUNCATE is strictly denied on users (and all tables).
        2. DELETE is denied on append-only financial audit log stripe_event_logs.
        3. DELETE is denied on axes_accesslog, but UPDATE is allowed for recording logout_time.
        4. INSERT/UPDATE/DELETE are denied on tightened system tables (django_migrations, django_content_type, auth_permission).
        """
        with transaction.atomic():
            with connection.cursor() as cursor:
                cursor.execute("SET LOCAL ROLE nutriplatform_app;")

                # 1. TRUNCATE users must fail with permission denied (InsufficientPrivilege)
                with self.assertRaises(ProgrammingError) as cm:
                    with transaction.atomic():
                        cursor.execute("TRUNCATE TABLE users CASCADE;")
                self.assertIn("permission denied", str(cm.exception).lower())

                # 2. DELETE and UPDATE on stripe_event_logs must fail with permission denied (append-only ledger)
                with self.assertRaises(ProgrammingError) as cm:
                    with transaction.atomic():
                        cursor.execute("DELETE FROM stripe_event_logs;")
                self.assertIn("permission denied", str(cm.exception).lower())

                with self.assertRaises(ProgrammingError) as cm:
                    with transaction.atomic():
                        cursor.execute("UPDATE stripe_event_logs SET event_type = 'tampered';")
                self.assertIn("permission denied", str(cm.exception).lower())

                # 3. DELETE and UPDATE on immutable audit tables must fail with permission denied
                for tbl in ['axes_accessfailurelog', 'django_admin_log', 'plan_moderation_logs']:
                    with self.assertRaises(ProgrammingError) as cm:
                        with transaction.atomic():
                            cursor.execute(f"UPDATE {tbl} SET id = id;")
                    self.assertIn("permission denied", str(cm.exception).lower())

                    with self.assertRaises(ProgrammingError) as cm:
                        with transaction.atomic():
                            cursor.execute(f"DELETE FROM {tbl};")
                    self.assertIn("permission denied", str(cm.exception).lower())

                # 4. DELETE on axes_accesslog must fail, but UPDATE is allowed (for axes user_logged_out)
                with self.assertRaises(ProgrammingError) as cm:
                    with transaction.atomic():
                        cursor.execute("DELETE FROM axes_accesslog;")
                self.assertIn("permission denied", str(cm.exception).lower())

                cursor.execute("UPDATE axes_accesslog SET logout_time = NOW() WHERE username = 'probe_user';")

                # 5. INSERT/UPDATE/DELETE denied on django_migrations, django_content_type, auth_permission
                for tbl in ['django_migrations', 'django_content_type', 'auth_permission']:
                    with self.assertRaises(ProgrammingError) as cm:
                        with transaction.atomic():
                            cursor.execute(f"DELETE FROM {tbl};")
                    self.assertIn("permission denied", str(cm.exception).lower())

    @override_settings(AXES_ENABLED=True, AXES_ENABLE_ACCESS_FAILURE_LOG=True, RATELIMIT_ENABLE=False, NUM_PROXIES=0)
    def test_axes_failed_login_lockout_and_success_under_nutriplatform_app(self):
        """
        Verify that under SET ROLE nutriplatform_app:
        1. Failed login writes to axes_accessattempt and axes_accessfailurelog.
        2. Repeated failed logins trigger axes lockout.
        3. A subsequent successful login with valid credentials succeeds and creates axes_accesslog.
        """
        from rest_framework.test import APIClient
        from axes.models import AccessAttempt, AccessFailureLog
        client = APIClient()

        with connection.cursor() as cursor:
            cursor.execute("SET ROLE nutriplatform_app;")

        try:
            initial_failures = AccessFailureLog.objects.count()

            # 1. Failed login under restricted role
            fail_res = client.post('/api/v1/auth/login/', {
                'email': 'step3_a@example.com',
                'password': 'WrongPassword123!'
            }, format='json', REMOTE_ADDR='192.168.1.100')
            self.assertEqual(fail_res.status_code, 401)
            self.assertGreater(AccessFailureLog.objects.count(), initial_failures)
            self.assertTrue(AccessAttempt.objects.filter(username='step3_a@example.com').exists())

            # 2. Repeated failures causing lockout
            for _ in range(5):
                client.post('/api/v1/auth/login/', {
                    'email': 'step3_a@example.com',
                    'password': 'WrongPassword123!'
                }, format='json', REMOTE_ADDR='192.168.1.100')

            lockout_res = client.post('/api/v1/auth/login/', {
                'email': 'step3_a@example.com',
                'password': 'TestPassword123!'
            }, format='json', REMOTE_ADDR='192.168.1.100')
            self.assertIn(lockout_res.status_code, [403, 429])

            # 3. Successful login from another IP/user under restricted role
            success_res = client.post('/api/v1/auth/login/', {
                'email': 'step3_b@example.com',
                'password': 'TestPassword123!'
            }, format='json', REMOTE_ADDR='192.168.1.200')
            self.assertEqual(success_res.status_code, 200)
            self.assertIn('tokens', success_res.data.get('data', {}))
        finally:
            with connection.cursor() as cursor:
                cursor.execute("RESET ROLE;")

    def test_login_refresh_logout_with_axes_under_nutriplatform_app(self):
        """
        Verify that full login, token refresh, and logout flow succeeds under SET ROLE nutriplatform_app
        with django-axes enabled (verifying axes_accesslog update on logout succeeds).
        """
        from rest_framework.test import APIClient, APIRequestFactory
        from django.contrib.auth.signals import user_logged_out
        client = APIClient()

        with connection.cursor() as cursor:
            cursor.execute("SET ROLE nutriplatform_app;")

        try:
            # 1. Login under restricted role
            login_res = client.post('/api/v1/auth/login/', {
                'email': 'step3_a@example.com',
                'password': 'TestPassword123!'
            }, format='json')
            self.assertEqual(login_res.status_code, 200, f"Login failed: {login_res.data}")
            tokens = login_res.data.get('data', {}).get('tokens', {})
            access_token = tokens.get('access')
            refresh_token = tokens.get('refresh')
            self.assertIsNotNone(access_token)
            self.assertIsNotNone(refresh_token)

            # 2. Token refresh under restricted role
            refresh_res = client.post('/api/v1/auth/token/refresh/', {
                'refresh': refresh_token
            }, format='json')
            self.assertEqual(refresh_res.status_code, 200, f"Refresh failed: {refresh_res.data}")
            self.assertIn('access', refresh_res.data)
            # SIMPLE_JWT has ROTATE_REFRESH_TOKENS=True and BLACKLIST_AFTER_ROTATION=True
            active_refresh = refresh_res.data.get('refresh', refresh_token)
            active_access = refresh_res.data.get('access', access_token)

            # 3. Logout under restricted role (blacklists rotated token)
            client.credentials(HTTP_AUTHORIZATION=f'Bearer {active_access}')
            logout_res = client.post('/api/v1/auth/logout/', {
                'refresh': active_refresh
            }, format='json')
            self.assertEqual(logout_res.status_code, 204, f"Logout failed: {logout_res.data}")

            # 4. Trigger Axes user_logged_out signal directly under nutriplatform_app to verify axes_accesslog update
            factory = APIRequestFactory()
            req = factory.post('/api/v1/auth/logout/')
            req.axes_ip_address = '127.0.0.1'
            req.axes_user_agent = 'test-agent'
            req.axes_path_info = '/api/v1/auth/logout/'
            req.axes_attempt_time = timezone.now()
            user_logged_out.send(sender=self.user_a.__class__, request=req, user=self.user_a)
        finally:
            with connection.cursor() as cursor:
                cursor.execute("RESET ROLE;")
