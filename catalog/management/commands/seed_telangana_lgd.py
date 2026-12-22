from django.core.management.base import BaseCommand
from django.db import transaction

from catalog.models import District, State


TELANGANA_DISTRICTS = [
    ("Adilabad", "adilabad"),
    ("Bhadradri Kothagudem", "bhadradri-kothagudem"),
    ("Hanumakonda", "hanumakonda"),
    ("Hyderabad", "hyderabad"),
    ("Jagtial", "jagtial"),
    ("Jangaon", "jangaon"),
    ("Jayashankar Bhupalpally", "jayashankar-bhupalpally"),
    ("Jogulamba Gadwal", "jogulamba-gadwal"),
    ("Kamareddy", "kamareddy"),
    ("Karimnagar", "karimnagar"),
    ("Khammam", "khammam"),
    ("Kumuram Bheem Asifabad", "kumuram-bheem-asifabad"),
    ("Mahabubabad", "mahabubabad"),
    ("Mahabubnagar", "mahabubnagar"),
    ("Mancherial", "mancherial"),
    ("Medak", "medak"),
    ("Medchal-Malkajgiri", "medchal-malkajgiri"),
    ("Mulugu", "mulugu"),
    ("Nagarkurnool", "nagarkurnool"),
    ("Nalgonda", "nalgonda"),
    ("Narayanpet", "narayanpet"),
    ("Nirmal", "nirmal"),
    ("Nizamabad", "nizamabad"),
    ("Peddapalli", "peddapalli"),
    ("Rajanna Sircilla", "rajanna-sircilla"),
    ("Ranga Reddy", "ranga-reddy"),
    ("Sangareddy", "sangareddy"),
    ("Siddipet", "siddipet"),
    ("Suryapet", "suryapet"),
    ("Vikarabad", "vikarabad"),
    ("Wanaparthy", "wanaparthy"),
    ("Warangal", "warangal"),
    ("Yadadri Bhuvanagiri", "yadadri-bhuvanagiri"),
]

LEGACY_TELANGANA_DISTRICT_CODES = {
    "HYD",
    "hyderabad-urban",
    "rangareddy",
    "warangal-urban",
}


class Command(BaseCommand):
    help = "Seed the 33 districts of Telangana into the e-District catalog."

    @transaction.atomic
    def handle(self, *args, **options):
        state, _ = State.objects.update_or_create(
            lgd_code="36",
            defaults={
                "name": "Telangana",
                "state_type": "state",
                "is_active": True,
            },
        )
        created = 0
        updated = 0
        for name, code in TELANGANA_DISTRICTS:
            district, was_created = District.objects.update_or_create(
                code=code,
                defaults={"name": name, "state_name": "Telangana", "state": state, "is_active": True},
            )
            created += was_created
            updated += not was_created
        District.objects.filter(code__in=LEGACY_TELANGANA_DISTRICT_CODES).update(is_active=False)
        self.stdout.write(self.style.SUCCESS(
            f"Telangana LGD districts ready: {created} created, {updated} updated."
        ))
