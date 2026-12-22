import csv
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils.text import slugify

from catalog.models import (
    DevelopmentBlock, District, RuralLocalBody, SubDistrict, UrbanLocalBody, Village, Ward,
)


class Command(BaseCommand):
    help = "Import an official LGD CSV export into the Telangana LGD hierarchy."

    def add_arguments(self, parser):
        parser.add_argument("csv_file")
        parser.add_argument("--entity", required=True,
                            choices=["subdistrict", "block", "village", "rural_local_body",
                                     "urban_local_body", "ward"])
        parser.add_argument("--district", type=int)

    def header(self, row, *names):
        for name in names:
            for key in row:
                if key and key.strip().lower().replace("_", " ").replace("-", " ") == name:
                    return row[key].strip()
        return ""

    @transaction.atomic
    def handle(self, *args, **options):
        path = Path(options["csv_file"])
        if not path.is_file():
            raise CommandError(f"CSV file not found: {path}")

        entity = options["entity"]
        district_id = options["district"]
        created = updated = 0
        with path.open("r", encoding="utf-8-sig", newline="") as source:
            reader = csv.DictReader(source)
            for row in reader:
                name = self.header(row, "name", "name in english", "entity name")
                lgd_code = self.header(row, "lgd code", "lgd_code", "entity code")
                code = self.header(row, "code") or slugify(name)
                if not name or not lgd_code:
                    continue

                district = District.objects.filter(pk=district_id).first() if district_id else None
                district_lgd = self.header(row, "district lgd code", "district code")
                if district is None and district_lgd:
                    district = District.objects.filter(lgd_code=district_lgd).first()
                if district is None:
                    district_name = self.header(row, "district name", "district")
                    district = District.objects.filter(name__iexact=district_name).first()
                if district is None:
                    raise CommandError(f"District could not be resolved for {name}. Use --district or district columns.")

                defaults = {"name": name, "code": code, "is_active": True}
                if entity == "subdistrict":
                    obj, was_created = SubDistrict.objects.update_or_create(
                        lgd_code=lgd_code, defaults={**defaults, "district": district})
                elif entity == "block":
                    obj, was_created = DevelopmentBlock.objects.update_or_create(
                        lgd_code=lgd_code, defaults={**defaults, "district": district})
                elif entity == "village":
                    census_code = self.header(row, "census code", "census2011 code")
                    obj, was_created = Village.objects.update_or_create(
                        lgd_code=lgd_code,
                        defaults={**defaults, "district": district, "census_code": census_code,
                                  "village_type": self.header(row, "village type") or "rural"})
                elif entity == "rural_local_body":
                    level = self.header(row, "level", "local body type").lower().replace(" ", "_")
                    level_map = {
                        "district_panchayat": "district_panchayat",
                        "district level": "district_panchayat",
                        "block_panchayat": "block_panchayat",
                        "block level": "block_panchayat",
                        "gram_panchayat": "gram_panchayat",
                        "village_panchayat": "gram_panchayat",
                        "village level": "gram_panchayat",
                    }
                    obj, was_created = RuralLocalBody.objects.update_or_create(
                        lgd_code=lgd_code,
                        defaults={**defaults, "district": district,
                                  "level": level_map.get(level, "gram_panchayat")})
                elif entity == "urban_local_body":
                    level = self.header(row, "level", "local body type").lower().replace(" ", "_")
                    level_map = {
                        "municipal_corporation": "municipal_corporation",
                        "municipality": "municipality",
                        "town_panchayat": "town_panchayat",
                    }
                    obj, was_created = UrbanLocalBody.objects.update_or_create(
                        lgd_code=lgd_code,
                        defaults={**defaults, "district": district,
                                  "level": level_map.get(level, "municipality")})
                else:
                    rural_code = self.header(row, "rural local body code")
                    urban_code = self.header(row, "urban local body code")
                    rural = RuralLocalBody.objects.filter(lgd_code=rural_code).first()
                    urban = UrbanLocalBody.objects.filter(lgd_code=urban_code).first()
                    obj, was_created = Ward.objects.update_or_create(
                        lgd_code=lgd_code,
                        defaults={**defaults, "rural_local_body": rural,
                                  "urban_local_body": urban,
                                  "number": self.header(row, "ward number", "number")})
                created += was_created
                updated += not was_created

        self.stdout.write(self.style.SUCCESS(
            f"LGD {entity} import complete: {created} created, {updated} updated."
        ))
