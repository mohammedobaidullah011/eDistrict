from django.core.management import call_command
from django.test import TestCase

from .management.commands.import_lgd_pdfs import Command
from .models import (
    District, State, SubDistrict, UrbanLocalBody, UrbanWardCoverage, Ward,
)


class TelanganaLGDTest(TestCase):
    def test_seed_creates_telangana_district_directory(self):
        call_command("seed_telangana_lgd")

        telangana = District.objects.filter(state_name="Telangana", is_active=True)
        self.assertEqual(telangana.count(), 33)
        self.assertTrue(telangana.filter(name="Hyderabad").exists())
        state = State.objects.get(lgd_code="36")
        self.assertEqual(state.name, "Telangana")


class UrbanLGDDistrictResolutionTest(TestCase):
    def test_resolves_from_coverage_or_unique_subdistrict_and_preserves_unknown(self):
        command = Command()
        districts = [
            ["1", "501", "1", "Adilabad", "", "", ""],
            ["2", "502", "1", "Bhadradri Kothagudem", "", "", ""],
        ]
        subdistricts = [
            ["1", "501", "Adilabad", "7001", "1", "Adilabad", "", "", ""],
            ["2", "502", "Bhadradri Kothagudem", "7002", "1", "Aswaraopeta", "", "", ""],
        ]
        urban_bodies = [
            ["1", "1", "Municipality", "8001", "1", "Coverage Town", "", "", ""],
            ["2", "1", "Municipality", "8002", "1", "Aswaraopeta", "", "", ""],
            ["3", "1", "Municipality", "8003", "1", "Unmapped Town", "", "", ""],
        ]
        coverage_rows = [
            ["1", "8001", "", "", "", "", "", "", "7001"],
            ["2", "8001", "", "", "", "", "", "", "7002"],
        ]

        resolved = command.resolve_urban_district_codes(
            urban_bodies, districts, subdistricts, coverage_rows
        )

        self.assertEqual(resolved, {"8001": {"501", "502"}, "8002": {"502"}})

    def test_imports_and_deduplicates_ward_coverage(self):
        state = State.objects.create(name="Telangana", lgd_code="36")
        district = District.objects.create(
            name="Adilabad", code="adilabad", lgd_code="501", state=state
        )
        subdistrict = SubDistrict.objects.create(
            district=district, name="Adilabad", code="adilabad", lgd_code="7001"
        )
        body = UrbanLocalBody.objects.create(
            name="Adilabad Municipality", code="adilabad-municipality",
            lgd_code="8001", level="municipality",
        )
        body.districts.add(district)
        ward = Ward.objects.create(
            urban_local_body=body, name="Ward 1", number="1",
            code="u-8001-1", lgd_code="9001",
        )

        rows = [
            ["1", "8001", "Adilabad Municipality", "9001", "1", "Ward 1", "501", "Adilabad", "7001", "Adilabad"],
            ["2", "8001", "Adilabad Municipality", "9001", "1", "Ward 1", "501", "Adilabad", "7001", "Adilabad"],
        ]
        Command().import_urban_ward_coverage(
            rows, {"8001": body}, {"501": district}, {"7001": subdistrict}
        )

        coverage = UrbanWardCoverage.objects.get(ward=ward)
        self.assertEqual(coverage.district, district)
        self.assertEqual(coverage.subdistrict, subdistrict)
        self.assertEqual(UrbanWardCoverage.objects.count(), 1)
