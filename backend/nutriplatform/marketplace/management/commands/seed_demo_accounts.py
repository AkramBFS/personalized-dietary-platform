import datetime
from decimal import Decimal
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from users.models import User
from client.models import Client, PremiumSubscription
from nutritionist.models import Nutritionist, Language, NutritionistLanguage, NutritionistAvailability
from admin_panel.models import Country, Goal, Specialization, SubscriptionTierPricing
from marketplace.models import Invoice, CheckoutSession, Plan
from nutriplatform.middleware.rls import set_rls_context


REFERENCE_COUNTRIES = [
    "Algeria", "Morocco", "Tunisia", "Egypt", "Saudi Arabia",
    "United Arab Emirates", "France", "United States", "United Kingdom", "Germany",
    "Canada", "Australia", "Jordan", "Lebanon", "Kuwait",
    "Qatar", "Libya", "Sudan", "Turkey", "Spain",
]

REFERENCE_GOALS = [
    "Weight Loss", "Muscle Gain", "Maintain Weight", "Manage Diabetes",
    "Manage PCOS", "Improve Gut Health", "Heart Health", "Boost Energy",
    "Sports Performance", "Eating Disorder Recovery", "Healthy Lifestyle",
]

REFERENCE_LANGUAGES = [
    "Arabic", "English", "French", "Spanish", "German",
    "Turkish", "Italian", "Portuguese", "Dutch", "Russian",
]

REFERENCE_SPECIALIZATIONS = [
    "Weight Management", "Sports Nutrition", "Clinical Nutrition",
    "Pediatric Nutrition", "Diabetes & Metabolic Health", "Eating Disorders",
    "Gut Health & IBS", "Oncology Nutrition", "Renal Nutrition",
    "Women Health & PCOS", "General Wellness",
]


class Command(BaseCommand):
    help = "Seeds demo client and nutritionist accounts for local testing (strictly DEBUG=True only)."

    def add_arguments(self, parser):
        parser.add_argument(
            '--premium',
            action='store_true',
            default=False,
            help='Provision an active premium subscription for the demo client'
        )
        parser.add_argument(
            '--password',
            type=str,
            default='DemoPassword123!',
            help='Password for the demo accounts (default: DemoPassword123!)'
        )

    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError("seed_demo_accounts is strictly forbidden when DEBUG is False.")

        with_premium = options['premium']
        password = options['password']
        now = timezone.now()

        with transaction.atomic():
            set_rls_context(is_staff=True)

            # Ensure reference lookup data exists
            for cname in REFERENCE_COUNTRIES:
                Country.objects.get_or_create(name=cname)
            for gname in REFERENCE_GOALS:
                Goal.objects.get_or_create(name=gname)
            for lname in REFERENCE_LANGUAGES:
                Language.objects.get_or_create(name=lname)
            for sname in REFERENCE_SPECIALIZATIONS:
                Specialization.objects.get_or_create(name=sname)

            SubscriptionTierPricing.objects.get_or_create(
                tier_code="pro_monthly",
                defaults={"display_name": "Pro Monthly", "price": Decimal("19.00"), "billing_cycle": "monthly"},
            )
            SubscriptionTierPricing.objects.get_or_create(
                tier_code="pro_yearly",
                defaults={"display_name": "Pro Yearly", "price": Decimal("190.00"), "billing_cycle": "yearly"},
            )

            country = Country.objects.get(name="United States")
            goal = Goal.objects.get(name="Healthy Lifestyle")
            spec = Specialization.objects.get(name="General Wellness")
            eng = Language.objects.get(name="English")

            # 1. Demo Nutritionist
            nutri_user, nutri_user_created = User.objects.get_or_create(
                username="demo_nutritionist",
                defaults={
                    "email": "demo_nutritionist@nutriplatform.local",
                    "role": "nutritionist",
                    "is_active": True,
                }
            )
            if nutri_user_created:
                nutri_user.set_password(password)
                nutri_user.save()

            nutri_profile, _ = Nutritionist.objects.get_or_create(
                user=nutri_user,
                defaults={
                    "country": country,
                    "specialization": spec,
                    "years_experience": 5,
                    "consultation_price": 50.0,
                    "bio": "Demo nutritionist account for test environment.",
                    "is_approved": True,
                    "approval_status": "approved",
                    "rating": 5.0,
                }
            )
            NutritionistLanguage.objects.get_or_create(nutritionist=nutri_profile, language=eng)
            for dow in range(1, 6):
                NutritionistAvailability.objects.get_or_create(
                    nutritionist=nutri_profile,
                    day_of_week=dow,
                    defaults={"start_time": datetime.time(9, 0), "end_time": datetime.time(17, 0)},
                )
            Plan.objects.get_or_create(
                creator=nutri_profile,
                title="Balanced Mediterranean Wellness Plan",
                defaults={
                    "description": "A 14-day balanced whole-food nutrition plan designed for sustainable energy and metabolic wellness.",
                    "plan_type": "public-predefined",
                    "price": 49.0,
                    "duration_days": 14,
                    "free_consultations_per_week": 1,
                    "status": "approved",
                    "content_json": {"days": [{"day": 1, "meals": ["Oatmeal & Berries", "Grilled Salmon Salad", "Quinoa Veggie Bowl"]}]},
                },
            )

            # 2. Demo Client
            client_user, client_user_created = User.objects.get_or_create(
                username="demo_client",
                defaults={
                    "email": "demo_client@nutriplatform.local",
                    "role": "client",
                    "is_active": True,
                }
            )
            if client_user_created:
                client_user.set_password(password)
                client_user.save()

            client_profile, _ = Client.objects.get_or_create(
                user=client_user,
                defaults={
                    "country": country,
                    "goal": goal,
                    "age": 30,
                    "weight": 70.0,
                    "height": 175.0,
                    "gender": "female",
                }
            )

            self.stdout.write(f"Demo nutritionist ready: demo_nutritionist (ID {nutri_profile.nutritionist_id})")
            self.stdout.write(f"Demo client ready: demo_client (ID {client_profile.client_id})")

            # 3. Premium Entitlement handling
            if with_premium:
                end_date = now + datetime.timedelta(days=365)
                txn_num = f"demo_premium_txn_{client_user.id}"
                sub, sub_created = PremiumSubscription.objects.update_or_create(
                    client=client_profile,
                    defaults={
                        "plan_type": "monthly",
                        "amount_paid": 19.99,
                        "transaction_number": txn_num,
                        "status": "active",
                        "start_date": now,
                        "end_date": end_date,
                    }
                )

                # Ensure corresponding Invoice and CheckoutSession exist for audit verification
                Invoice.objects.update_or_create(
                    transaction_number=txn_num,
                    defaults={
                        "client": client_profile,
                        "nutritionist": nutri_profile,
                        "total_paid": 19.99,
                        "item_type": "subscription",
                        "status": "paid",
                        "created_at": now,
                    }
                )

                CheckoutSession.objects.update_or_create(
                    payment_intent_id=f"pi_demo_premium_{client_user.id}",
                    defaults={
                        "user": client_user,
                        "item_type": "SUBSCRIPTION",
                        "item_id": 1,
                        "resolved_price": 19.99,
                        "currency": "USD",
                        "status": "confirmed",
                        "created_at": now,
                        "expires_at": end_date,
                        "metadata": {"demo_seeded": True, "transaction_number": txn_num},
                    }
                )
                self.stdout.write(
                    f"Provisioned active PremiumSubscription (ID {sub.id}, expires {end_date.date()}). "
                    f"Exempt flag: --approved-sub-ids={sub.id}"
                )
            else:
                self.stdout.write("Created standard (non-premium) demo accounts.")

            # 4. Demo Admin
            admin_user, admin_user_created = User.objects.get_or_create(
                username="demo_admin",
                defaults={
                    "email": "demo_admin@nutriplatform.local",
                    "role": "high_admin",
                    "is_active": True,
                    "is_staff": True,
                    "is_superuser": True,
                }
            )
            if admin_user_created:
                admin_user.set_password(password)
                admin_user.save()
            self.stdout.write(f"Demo admin ready: demo_admin (ID {admin_user.id})")
