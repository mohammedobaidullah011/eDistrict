from django.urls import reverse
from rest_framework.test import APITestCase

from .models import User


class AuthenticationTests(APITestCase):
    def test_registration_creates_citizen_with_email_login(self):
        response = self.client.post(reverse("auth-register"), {
            "email": "new@example.test",
            "password": "Strong-Unique-Password-314!",
            "first_name": "Asha",
        })
        self.assertEqual(response.status_code, 201)
        user = User.objects.get(email="new@example.test")
        self.assertEqual(user.role, User.Role.CITIZEN)
        self.assertTrue(user.check_password("Strong-Unique-Password-314!"))

    def test_login_returns_jwt_and_user_role(self):
        User.objects.create_user(email="citizen@example.test", password="Strong-Unique-Password-314!")
        response = self.client.post(reverse("auth-login"), {
            "email": "citizen@example.test", "password": "Strong-Unique-Password-314!",
        })
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertEqual(response.data["user"]["role"], "citizen")

    def test_staff_admin_can_create_department_scoped_officer(self):
        from catalog.models import Department
        from django.urls import reverse

        department = Department.objects.create(name="Water", code="water")
        admin = User.objects.create_user(email="admin@example.test", password="Strong-Unique-Password-314!",
                                         role=User.Role.DEPARTMENT_ADMIN, department=department)
        self.client.force_authenticate(admin)
        response = self.client.post(reverse("admin-user-list"), {
            "email": "officer@example.test",
            "password": "Another-Unique-Password-314!",
            "role": User.Role.OFFICER,
            "department": department.pk,
        }, format="json")
        self.assertEqual(response.status_code, 201)
        officer = User.objects.get(email="officer@example.test")
        self.assertEqual(officer.department_id, department.pk)
        self.assertEqual(officer.role, User.Role.OFFICER)

    def test_authenticated_user_can_blacklist_refresh_token(self):
        user = User.objects.create_user(email="citizen@example.test", password="Strong-Unique-Password-314!")
        login = self.client.post(reverse("auth-login"), {
            "email": user.email, "password": "Strong-Unique-Password-314!",
        })
        response = self.client.post(reverse("auth-logout"), {"refresh": login.data["refresh"]}, format="json")
        self.assertEqual(response.status_code, 200)

    def test_district_admin_cannot_grant_department_admin_role(self):
        from catalog.models import Department, District

        district = District.objects.create(name="North", code="north")
        department = Department.objects.create(name="Water", code="water")
        admin = User.objects.create_user(
            email="district-admin@example.test", password="Strong-Unique-Password-314!",
            role=User.Role.DISTRICT_ADMIN, district=district,
        )
        self.client.force_authenticate(admin)
        response = self.client.post(reverse("admin-user-list"), {
            "email": "new-admin@example.test",
            "password": "Another-Unique-Password-314!",
            "role": User.Role.DEPARTMENT_ADMIN,
            "district": district.pk,
            "department": department.pk,
        }, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertFalse(User.objects.filter(email="new-admin@example.test").exists())
