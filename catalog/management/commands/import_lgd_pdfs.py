from pathlib import Path
import re

import pymupdf
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils.text import slugify

from catalog.models import (
    DevelopmentBlock,
    District,
    RuralLocalBody,
    State,
    SubDistrict,
    UrbanLocalBody,
    UrbanWardCoverage,
    Village,
    Ward,
)


PROFILES = {
    "districts": ((45, 85), [90, 140, 175, 320, 425, 480]),
    "subdistricts": ((50, 85), [95, 160, 265, 330, 385, 525, 605, 665]),
    "blocks": ((15, 50), [65, 115, 225, 270, 320, 490]),
    "villages": ((15, 50), [60, 115, 225, 265, 380, 465, 515, 600, 680, 750, 815, 845, 900]),
    "rural_bodies": ((15, 50), [60, 110, 205, 270, 320, 450, 535]),
    "rural_wards": ((65, 115), [130, 230, 355, 430, 515, 600, 650, 725, 820]),
    "urban_bodies": ((45, 75), [90, 160, 300, 370, 425, 580, 700, 765, 840]),
    "urban_wards": ((45, 80), [105, 175, 350, 425, 470, 800]),
    "urban_ward_coverage": ((15, 50), [60, 115, 250, 315, 355, 500, 565, 670, 715]),
    "village_mapping": ((45, 80), [100, 170, 290, 370, 450, 520, 610, 690, 780, 850, 960, 1035, 1120, 1190, 1300]),
}

FILES = {
    "districts": "districtofSpecificState",
    "subdistricts": "subDistrictofSpecificState",
    "blocks": "blockofspecificState",
    "villages": "villageofSpecificState",
    "rural_bodies": "priLbSpecificState",
    "rural_wards": "priWards",
    "urban_bodies": "ulbSpecificState",
    "urban_wards": "uLBWardforState202",
    "urban_ward_coverage": "uLBWardforStateWithCov",
    "village_mapping": "villageGramPanchayatMapping",
    "block_mapping": "allBlockStateWithCoveredVillage",
}


def clean(value):
    value = " ".join(value.split())
    value = re.sub(
        r"\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b|"
        r"\b20\d{2}\b|\b\d{1,2}:\d{2}\b|\b(?:AM|PM)\b",
        "",
        value,
        flags=re.IGNORECASE,
    )
    value = " ".join(value.split()).strip(" ,")
    return "" if value in {"()", "-", "—"} else value


def is_row_number(value):
    return bool(re.fullmatch(r"\d[\d,]*", value))


def first_number(value):
    match = re.search(r"\d[\d,]*", value)
    return match.group(0).replace(",", "") if match else ""


def cells_for(words, boundaries):
    cells = [[] for _ in range(len(boundaries) + 1)]
    for word in sorted(words, key=lambda item: (round(item[1], 1), item[0])):
        x = word[0]
        index = 0
        while index < len(boundaries) and x >= boundaries[index]:
            index += 1
        cells[index].append(word[4])
    return [clean(" ".join(cell)) for cell in cells]


def pdf_rows(path, profile):
    x_range, boundaries = PROFILES[profile]
    with pymupdf.open(path) as document:
        for page in document:
            words = page.get_text("words", sort=True)
            starts = {}
            for word in words:
                if (
                    x_range[0] <= word[0] <= x_range[1]
                    and word[1] >= 70
                    and is_row_number(word[4])
                ):
                    starts.setdefault(round(word[1], 1), []).append(word)
            start_positions = sorted(starts)
            for index, start_y in enumerate(start_positions):
                end_y = start_positions[index + 1] if index + 1 < len(start_positions) else float("inf")
                row_words = [
                    word for word in words
                    if start_y - 0.2 <= word[1] < end_y - 0.2
                ]
                row = cells_for(row_words, boundaries)
                marker = min(starts[start_y], key=lambda word: word[0])[4].replace(",", "")
                if row and len(row) > 1 and row[1]:
                    row[0] = marker
                    yield row


def block_village_rows(path):
    boundaries = [70, 160, 225, 320, 370, 455, 510, 900]
    with pymupdf.open(path) as document:
        for page in document:
            words = page.get_text("words", sort=True)
            y_values = sorted({
                round(word[1], 1) for word in words
                if word[1] >= 145 and 15 <= word[0] <= 50 and word[4] == "36"
            })
            for index, start_y in enumerate(y_values):
                end_y = y_values[index + 1] if index + 1 < len(y_values) else float("inf")
                row_words = [
                    word for word in words
                    if start_y - 0.2 <= word[1] < end_y - 0.2
                ]
                row = cells_for(row_words, boundaries)
                if len(row) >= 8 and row[0] == "36":
                    yield row


def local_level(type_name):
    value = type_name.casefold()
    if "zilla" in value or "district" in value:
        return "district_panchayat"
    if "mandal" in value or "block" in value:
        return "block_panchayat"
    if "gram" in value or "village" in value:
        return "gram_panchayat"
    return "other"


def urban_level(type_name):
    value = type_name.casefold()
    if "corporation" in value:
        return "municipal_corporation"
    if "town" in value or "nagar panchayat" in value:
        return "town_panchayat"
    if "municipality" in value or "municipal" in value:
        return "municipality"
    return "other"


def unique_by_lgd_code(rows, code_index, entity):
    unique = {}
    for row in rows:
        code = row[code_index] if code_index < len(row) else ""
        if not code:
            raise CommandError(f"{entity} report contains a row without an LGD code.")
        unique[code] = row
    return list(unique.values())


def bulk_upsert(model, objects, update_fields):
    if not objects:
        return
    model.objects.bulk_create(
        objects,
        batch_size=1000,
        update_conflicts=True,
        unique_fields=["lgd_code"],
        update_fields=update_fields,
    )


class Command(BaseCommand):
    help = "Import Telangana's official LGD hierarchy from the supplied LGD PDF reports."

    def add_arguments(self, parser):
        parser.add_argument("pdf_directory", help="Directory containing the Telangana LGD PDF exports.")
        parser.add_argument("--dry-run", action="store_true", help="Parse and validate reports without database writes.")

    def report_path(self, directory, key):
        matches = sorted(directory.glob(f"{FILES[key]}*.pdf"))
        if key == "urban_wards":
            matches = [path for path in matches if "WithCov" not in path.name]
        if len(matches) != 1:
            raise CommandError(f"Expected one {key} PDF in {directory}; found {len(matches)}.")
        return matches[0]

    def handle(self, *args, **options):
        directory = Path(options["pdf_directory"])
        if not directory.is_dir():
            raise CommandError(f"PDF directory not found: {directory}")

        paths = {key: self.report_path(directory, key) for key in FILES}
        rows = {
            key: list(pdf_rows(path, key))
            for key, path in paths.items()
            if key != "block_mapping"
        }
        rows["block_mapping"] = list(block_village_rows(paths["block_mapping"]))
        for key in ("districts", "subdistricts", "blocks", "villages", "rural_bodies", "urban_bodies"):
            code_index = {
                "districts": 1, "subdistricts": 3, "blocks": 3, "villages": 5,
                "rural_bodies": 3, "urban_bodies": 3,
            }[key]
            rows[key] = unique_by_lgd_code(rows[key], code_index, key)

        urban_district_codes = self.resolve_urban_district_codes(
            rows["urban_bodies"], rows["districts"], rows["subdistricts"], rows["urban_ward_coverage"]
        )
        if len(rows["districts"]) != 33:
            raise CommandError(f"Expected 33 Telangana districts; parsed {len(rows['districts'])}.")
        if not rows["subdistricts"] or not rows["blocks"] or not rows["villages"]:
            raise CommandError("One or more land-region reports parsed no records.")
        if not rows["rural_bodies"] or not rows["urban_bodies"]:
            raise CommandError("One or more local-body reports parsed no records.")
        self.validate_rows(rows)

        counts = {key: len(value) for key, value in rows.items()}
        for key, count in counts.items():
            self.stdout.write(f"{key}: {count}")
        unresolved_urban_bodies = [
            row[5] for row in rows["urban_bodies"] if row[3] not in urban_district_codes
        ]
        self.stdout.write(f"urban bodies without a source-supported district link: {len(unresolved_urban_bodies)}")
        if unresolved_urban_bodies:
            self.stdout.write("  " + ", ".join(unresolved_urban_bodies))
        if options["dry_run"]:
            self.stdout.write(self.style.SUCCESS("LGD PDF parsing and basic validation succeeded; database unchanged."))
            return

        with transaction.atomic():
            state, _ = State.objects.update_or_create(
                lgd_code="36",
                defaults={
                    "name": "Telangana",
                    "name_local": "తెలంగాణ",
                    "state_type": "state",
                    "is_active": True,
                },
            )
            districts = self.import_districts(rows["districts"], state)
            subdistricts = self.import_subdistricts(rows["subdistricts"], districts)
            blocks = self.import_blocks(rows["blocks"], districts)
            rural_bodies = self.import_rural_bodies(rows["rural_bodies"], districts)
            urban_bodies = self.import_urban_bodies(
                rows["urban_bodies"], districts, urban_district_codes
            )
            self.import_villages(
                rows["villages"], districts, subdistricts, blocks, rural_bodies,
                rows["block_mapping"], rows["village_mapping"],
            )
            self.import_wards(
                rows["rural_wards"], rows["urban_wards"], rural_bodies, urban_bodies
            )
            self.import_urban_ward_coverage(
                rows["urban_ward_coverage"], urban_bodies, districts, subdistricts
            )

        self.stdout.write(self.style.SUCCESS("Telangana LGD hierarchy imported successfully."))

    def validate_rows(self, rows):
        districts = {row[1] for row in rows["districts"]}
        subdistricts = {row[3] for row in rows["subdistricts"]}
        blocks = {row[3] for row in rows["blocks"]}
        subdistrict_codes = {row[3] for row in rows["subdistricts"]}
        villages = {row[5] for row in rows["villages"]}
        rural_bodies = {row[3] for row in rows["rural_bodies"]}
        urban_bodies = {row[3] for row in rows["urban_bodies"]}

        checks = [
            ("subdistrict district", [row[1] for row in rows["subdistricts"]], districts),
            ("block district", [row[1] for row in rows["blocks"]], districts),
            ("village district", [row[1] for row in rows["villages"]], districts),
            ("village subdistrict", [row[3] for row in rows["villages"]], subdistricts),
            ("village/block mapping block", [row[4] for row in rows["block_mapping"]], blocks),
            ("village/block mapping village", [row[6] for row in rows["block_mapping"]], villages),
            ("village/gram-panchayat mapping village", [row[9] for row in rows["village_mapping"]], villages),
            ("village/gram-panchayat mapping body", [row[13] for row in rows["village_mapping"] if row[13]], rural_bodies),
            ("rural ward body", [row[1] for row in rows["rural_wards"]], rural_bodies),
            ("urban ward body", [row[1] for row in rows["urban_wards"]], urban_bodies),
            ("urban ward coverage body", [row[1] for row in rows["urban_ward_coverage"]], urban_bodies),
            ("urban ward coverage district", [row[6] for row in rows["urban_ward_coverage"] if row[6]], districts),
            ("urban ward coverage subdistrict", [row[8] for row in rows["urban_ward_coverage"] if len(row) > 8 and row[8]], subdistrict_codes),
        ]
        for label, references, valid_codes in checks:
            missing = sorted({value for value in references if value and value not in valid_codes})
            if missing:
                raise CommandError(f"Unknown {label} LGD codes: {', '.join(missing[:8])}.")

        subdistrict_districts = {row[3]: row[1] for row in rows["subdistricts"]}
        urban_ward_keys = {
            (row[1], first_number(row[3]))
            for row in rows["urban_wards"]
        }
        missing_coverage_wards = set()
        for row in rows["urban_ward_coverage"]:
            district_code = row[6] if len(row) > 6 else ""
            subdistrict_code = row[8] if len(row) > 8 else ""
            if district_code and subdistrict_code and subdistrict_districts[subdistrict_code] != district_code:
                raise CommandError(
                    f"Urban ward coverage subdistrict {subdistrict_code} does not belong to district {district_code}."
                )
            if (district_code or subdistrict_code) and (row[1], first_number(row[3])) not in urban_ward_keys:
                missing_coverage_wards.add((row[1], row[3]))
        if missing_coverage_wards:
            sample = ", ".join(f"{body}/{ward}" for body, ward in sorted(missing_coverage_wards)[:8])
            raise CommandError(f"Urban ward coverage references unknown urban wards: {sample}.")

        body_parents = [row[7] for row in rows["rural_bodies"] if row[7]]
        missing_parents = sorted(set(body_parents) - rural_bodies)
        if missing_parents:
            raise CommandError(f"Unknown rural local-body parents: {', '.join(missing_parents[:8])}.")

    def import_districts(self, records, state):
        aliases = {
            "jagitial": "jagtial",
            "jangoan": "jangaon",
            "rangareddi": "ranga-reddy",
        }
        existing_by_code = {district.code: district for district in District.objects.all()}
        district_map = {}
        for row in records:
            _, lgd_code, version, name, local_name, census2001, census2011 = (row + [""] * 7)[:7]
            code = aliases.get(slugify(name), slugify(name))
            district = District.objects.filter(lgd_code=lgd_code).first() or existing_by_code.get(code)
            if district is None:
                district = District(code=code)
            district.name = name
            district.code = code
            district.lgd_code = lgd_code
            district.lgd_version = version
            district.name_local = local_name
            district.census2001_code = census2001
            district.census2011_code = census2011
            district.state = state
            district.state_name = state.name
            district.is_active = True
            district.save()
            district_map[lgd_code] = district
            existing_by_code[code] = district
        return district_map

    def import_subdistricts(self, records, districts):
        objects = []
        seen_codes = set()
        for row in records:
            _, district_code, _, lgd_code, version, name, local_name, census2001, census2011 = (row + [""] * 9)[:9]
            district = districts.get(district_code)
            if district is None:
                raise CommandError(f"Subdistrict {name} has unknown district LGD code {district_code}.")
            code = slugify(name)[:32] or f"sub-{lgd_code}"
            key = (district.id, code)
            if key in seen_codes:
                code = f"{code[:20]}-{lgd_code}"
            seen_codes.add((district.id, code))
            objects.append(SubDistrict(
                district=district, name=name, code=code, lgd_code=lgd_code, lgd_version=version,
                name_local=local_name, census2001_code=census2001, census2011_code=census2011,
                is_active=True,
            ))
        bulk_upsert(SubDistrict, objects, [
            "district", "name", "code", "lgd_version", "name_local", "census2001_code",
            "census2011_code", "is_active",
        ])
        return {item.lgd_code: item for item in SubDistrict.objects.all()}

    def import_blocks(self, records, districts):
        objects = []
        for row in records:
            _, district_code, _, lgd_code, version, name, local_name = (row + [""] * 7)[:7]
            district = districts.get(district_code)
            if district is None:
                raise CommandError(f"Block {name} has unknown district LGD code {district_code}.")
            objects.append(DevelopmentBlock(
                district=district, name=name, code=slugify(name)[:32] or f"block-{lgd_code}",
                lgd_code=lgd_code, lgd_version=version, name_local=local_name, is_active=True,
            ))
        bulk_upsert(DevelopmentBlock, objects, [
            "district", "name", "code", "lgd_version", "name_local", "is_active",
        ])
        return {item.lgd_code: item for item in DevelopmentBlock.objects.all()}

    def district_by_name(self, name, districts):
        key = slugify(name)
        aliases = {
            "jagitial": "jagtial",
            "jangoan": "jangaon",
            "rangareddi": "ranga-reddy",
        }
        key = aliases.get(key, key)
        for district in districts.values():
            if slugify(district.name) == key or district.code == key:
                return district
        return None

    def import_rural_bodies(self, records, districts):
        pending = []
        for row in records:
            _, type_code, type_name, lgd_code, version, name, local_name, parent_code = (row + [""] * 8)[:8]
            pending.append({
                "type_code": type_code, "type_name": type_name, "lgd_code": lgd_code,
                "version": version, "name": name, "local_name": local_name,
                "parent_code": parent_code, "level": local_level(type_name),
            })

        imported = {item.lgd_code: item for item in RuralLocalBody.objects.select_related("district")}
        while pending:
            ready = []
            remaining = []
            for record in pending:
                parent = imported.get(record["parent_code"])
                district = parent.district if parent else self.district_by_name(record["name"], districts)
                if district is not None and (not record["parent_code"] or parent is not None):
                    ready.append((record, district, parent))
                else:
                    remaining.append(record)
            if not ready:
                missing = ", ".join(item["lgd_code"] for item in remaining[:10])
                raise CommandError(f"Could not resolve district/parent for rural local bodies: {missing}")
            objects = [
                RuralLocalBody(
                    district=district,
                    parent_local_body=parent,
                    name=record["name"],
                    code=slugify(record["name"])[:32] or f"rural-{record['lgd_code']}",
                    lgd_code=record["lgd_code"],
                    lgd_version=record["version"],
                    body_type_code=record["type_code"],
                    body_type_name=record["type_name"],
                    name_local=record["local_name"],
                    level=record["level"],
                    is_active=True,
                )
                for record, district, parent in ready
            ]
            bulk_upsert(RuralLocalBody, objects, [
                "district", "parent_local_body", "name", "code", "lgd_version", "body_type_code",
                "body_type_name", "name_local", "level", "is_active",
            ])
            imported = {item.lgd_code: item for item in RuralLocalBody.objects.select_related("district")}
            pending = remaining
        return {item.lgd_code: item for item in RuralLocalBody.objects.select_related("district")}

    def resolve_urban_district_codes(self, urban_records, district_records, subdistrict_records, coverage_rows):
        district_name_codes = {}
        aliases = {
            "jagitial": "jagtial",
            "jangoan": "jangaon",
            "rangareddi": "ranga-reddy",
        }
        for row in district_records:
            code, name = row[1], slugify(row[3])
            district_name_codes[aliases.get(name, name)] = code

        subdistrict_districts = {row[3]: row[1] for row in subdistrict_records}
        subdistrict_name_codes = {}
        for row in subdistrict_records:
            subdistrict_name_codes.setdefault(slugify(row[5]), set()).add(row[1])

        coverage_districts = {}
        for row in coverage_rows:
            body_code = row[1] if len(row) > 1 else ""
            district_code = row[6] if len(row) > 6 else ""
            if not district_code and len(row) > 8:
                district_code = subdistrict_districts.get(row[8], "")
            if body_code and district_code:
                    coverage_districts.setdefault(body_code, set()).add(district_code)

        resolved = {}
        for row in urban_records:
            lgd_code, name = row[3], slugify(row[5])
            associated_districts = coverage_districts.get(lgd_code, set())
            if associated_districts:
                resolved[lgd_code] = associated_districts
                continue
            district_code = district_name_codes.get(aliases.get(name, name))
            if district_code:
                resolved[lgd_code] = {district_code}
                continue
            matches = subdistrict_name_codes.get(name, set())
            if len(matches) == 1:
                resolved[lgd_code] = matches
        return resolved

    def import_urban_bodies(self, records, districts, district_codes):
        objects = []
        for row in records:
            _, type_code, type_name, lgd_code, version, name, local_name, census2001, census2011 = (row + [""] * 9)[:9]
            objects.append(UrbanLocalBody(
                name=name, code=slugify(name)[:32] or f"urban-{lgd_code}",
                lgd_code=lgd_code, lgd_version=version, body_type_code=type_code,
                body_type_name=type_name, name_local=local_name, census2001_code=census2001,
                census2011_code=census2011, level=urban_level(type_name), is_active=True,
            ))
        bulk_upsert(UrbanLocalBody, objects, [
            "name", "code", "lgd_version", "body_type_code", "body_type_name",
            "name_local", "census2001_code", "census2011_code", "level", "is_active",
        ])
        imported = {item.lgd_code: item for item in UrbanLocalBody.objects.all()}
        for lgd_code, body in imported.items():
            body.districts.set(
                [districts[code] for code in district_codes.get(lgd_code, set()) if code in districts]
            )
        return imported

    def import_villages(self, records, districts, subdistricts, blocks, rural_bodies, block_rows, mapping_rows):
        blocks_by_village = {}
        for row in block_rows:
            _, _, district_code, _, block_code, _, village_code, _ = (row + [""] * 8)[:8]
            if block_code and village_code:
                blocks_by_village[village_code] = block_code

        bodies_by_village = {}
        for row in mapping_rows:
            village_code = row[9] if len(row) > 9 else ""
            body_code = row[13] if len(row) > 13 else ""
            if village_code and body_code:
                bodies_by_village[village_code] = body_code

        objects = []
        for row in records:
            (
                _, district_code, _, subdistrict_code, _, lgd_code, version, name,
                local_name, status, census2001, census2011, remark,
            ) = (row + [""] * 13)[:13]
            district = districts.get(district_code)
            subdistrict = subdistricts.get(subdistrict_code)
            if district is None:
                raise CommandError(f"Village {name} has unknown district LGD code {district_code}.")
            if subdistrict is None:
                raise CommandError(f"Village {name} has unknown subdistrict LGD code {subdistrict_code}.")
            block = blocks.get(blocks_by_village.get(lgd_code))
            body = rural_bodies.get(bodies_by_village.get(lgd_code))
            objects.append(Village(
                district=district, subdistrict=subdistrict, development_block=block,
                rural_local_body=body, name=name, code=slugify(name)[:32] or f"village-{lgd_code}",
                lgd_code=lgd_code, lgd_version=version, name_local=local_name, status=status,
                census2001_code=census2001, census2011_code=census2011, census_code=census2011,
                village_type="rural", remark=remark, is_active=True,
            ))
        bulk_upsert(Village, objects, [
            "district", "subdistrict", "development_block", "rural_local_body", "name", "code",
            "lgd_version", "name_local", "status", "census2001_code", "census2011_code",
            "census_code", "village_type", "remark", "is_active",
        ])

    def import_wards(self, rural_rows, urban_rows, rural_bodies, urban_bodies):
        body_ids = [body.id for body in rural_bodies.values()]
        urban_ids = [body.id for body in urban_bodies.values()]
        Ward.objects.filter(rural_local_body_id__in=body_ids).delete()
        Ward.objects.filter(urban_local_body_id__in=urban_ids).delete()

        rural_wards = []
        for row in rural_rows:
            _, body_code, _, _, _, _, ward_code, number, name, local_name = (row + [""] * 10)[:10]
            body = rural_bodies.get(body_code)
            if body is None:
                raise CommandError(f"Rural ward references unknown local-body LGD code {body_code}.")
            rural_wards.append(Ward(
                rural_local_body=body, name=name or number or ward_code,
                number=first_number(number), code=f"r-{body_code}-{row[0]}",
                lgd_code=first_number(ward_code), name_local=local_name, is_active=True,
            ))

        urban_wards = []
        for row in urban_rows:
            _, body_code, _, ward_code, number, name = (row + [""] * 6)[:6]
            body = urban_bodies.get(body_code)
            if body is None:
                raise CommandError(f"Urban ward references unknown local-body LGD code {body_code}.")
            urban_wards.append(Ward(
                urban_local_body=body, name=name or number or ward_code,
                number=first_number(number), code=f"u-{body_code}-{row[0]}",
                lgd_code=first_number(ward_code), is_active=True,
            ))
        Ward.objects.bulk_create(rural_wards, batch_size=1000)
        Ward.objects.bulk_create(urban_wards, batch_size=1000)

    def import_urban_ward_coverage(self, rows, urban_bodies, districts, subdistricts):
        body_ids = [body.id for body in urban_bodies.values()]
        UrbanWardCoverage.objects.filter(ward__urban_local_body_id__in=body_ids).delete()
        wards = {
            (ward.urban_local_body.lgd_code, ward.lgd_code): ward
            for ward in Ward.objects.filter(urban_local_body_id__in=body_ids).select_related("urban_local_body")
        }
        coverage = {}
        for row in rows:
            body_code = row[1] if len(row) > 1 else ""
            ward_code = first_number(row[3]) if len(row) > 3 else ""
            district_code = row[6] if len(row) > 6 else ""
            subdistrict_code = row[8] if len(row) > 8 else ""
            if not district_code and subdistrict_code:
                subdistrict = subdistricts.get(subdistrict_code)
                district_code = subdistrict.district.lgd_code if subdistrict else ""
            if not district_code:
                continue
            ward = wards.get((body_code, ward_code))
            district = districts.get(district_code)
            subdistrict = subdistricts.get(subdistrict_code) if subdistrict_code else None
            if ward is None or district is None:
                raise CommandError(
                    f"Urban ward coverage references an unknown ward/district: {body_code}/{ward_code}/{district_code}."
                )
            if subdistrict and subdistrict.district_id != district.id:
                raise CommandError(
                    f"Urban ward coverage subdistrict {subdistrict_code} does not belong to district {district_code}."
                )
            key = (ward.id, district.id, subdistrict.id if subdistrict else None)
            coverage[key] = UrbanWardCoverage(ward=ward, district=district, subdistrict=subdistrict)
        UrbanWardCoverage.objects.bulk_create(coverage.values(), batch_size=1000)
