"""
Idempotently create/update the shared shop login from environment variables.

Set these in cPanel -> Setup Python App -> Environment variables (NOT in git):
    SHOP_USER   e.g. binlaal
    SHOP_PASS   the shared password

Runs automatically on every deploy (see .cpanel.yml). If the vars are not set,
it does nothing and the existing login (if any) is left untouched.
"""
import os
from django.core.management.base import BaseCommand
from django.contrib.auth.models import User


class Command(BaseCommand):
    help = "Create or update the shared shop login from SHOP_USER / SHOP_PASS env vars."

    def handle(self, *args, **options):
        username = os.environ.get('SHOP_USER', '').strip()
        password = os.environ.get('SHOP_PASS', '')

        if not username or not password:
            self.stdout.write(self.style.WARNING(
                "SHOP_USER / SHOP_PASS not set — skipping shop-user setup."))
            return

        user, created = User.objects.get_or_create(username=username)
        user.set_password(password)      # always sync the password to the env value
        user.is_active = True
        user.is_staff = True             # allow Django admin access too
        user.save()

        action = "Created" if created else "Updated"
        self.stdout.write(self.style.SUCCESS(f"{action} shop login '{username}'."))
