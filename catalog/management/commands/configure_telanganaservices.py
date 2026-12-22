from datetime import date

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from catalog.models import FormField, Service


MEESEVA = "https://ts.meeseva.telangana.gov.in/meeseva/home.htm"
BHUBHARATI = "https://bhubharati.telangana.gov.in/homePage?lang=en"
PARIVAHAN = "https://parivahan.gov.in/"

PROFILES = {
    "Birth Certificate": {
        "authority": "Municipal / local Registrar of Births and Deaths",
        "source": MEESEVA,
        "description": "Request a birth record or certificate through the competent local registration authority.",
        "questions": ["Was the birth registered in Telangana?", "Are you the person named, a parent, or an authorised representative?"],
        "guidance": ["Provide the child's identity and birth-event details.", "The local Registrar determines late-registration and supporting-evidence requirements."],
        "procedure": "Check the official Civil Registration System or contact the local Registrar for the correct registration jurisdiction and application route.",
    },
    "Birth Certificate Correction": {
        "authority": "Municipal / local Registrar of Births and Deaths",
        "source": MEESEVA,
        "description": "Request correction of a birth record already held by the competent local Registrar.",
        "questions": ["Is the birth already registered?", "Can you provide the registration number or a copy of the existing record?", "Are you the person named, a parent, or an authorised representative?"],
        "guidance": ["State the existing entry and the requested correction.", "The Registrar decides which original evidence is acceptable."],
        "procedure": "Contact the Registrar holding the existing record and confirm the correction process and supporting evidence before applying.",
    },
    "Caste Certificate": {
        "authority": "Revenue Department / competent Tahsildar",
        "source": MEESEVA,
        "description": "Apply for a caste or community certificate for verification by the competent revenue authority.",
        "questions": ["Are you a resident of Telangana?", "Can you provide the community details and supporting family or revenue records?", "Are the details consistent with the records of the competent authority?"],
        "guidance": ["Caste category and evidence requirements depend on the applicable government rules and the applicant's circumstances.", "Use the official portal or the competent Tahsildar to confirm the current checklist."],
        "procedure": "Review the official MeeSeva service entry, prepare the applicable evidence, and submit through the authorized MeeSeva channel.",
    },
    "Death Certificate": {
        "authority": "Municipal / local Registrar of Births and Deaths",
        "source": MEESEVA,
        "description": "Request a death record or certificate through the competent local registration authority.",
        "questions": ["Was the death registered in Telangana?", "Are you a relative or an authorised representative of the deceased?"],
        "guidance": ["Provide the deceased person's identity and death-event details.", "The local Registrar determines late-registration and supporting-evidence requirements."],
        "procedure": "Check the official Civil Registration System or contact the local Registrar for the correct registration jurisdiction and application route.",
    },
    "Driving Licence Renewal": {
        "authority": "Telangana Transport Department / Regional Transport Office",
        "source": PARIVAHAN,
        "description": "Start a driving-licence renewal request; the Transport Department determines document and medical requirements.",
        "questions": ["Is the driving licence issued by or transferable to Telangana?", "Can you provide the existing licence details?", "Have you checked whether a medical certificate is required for your case?"],
        "guidance": ["Confirm age-based, expired-licence, and medical-certificate rules on the official Parivahan service before applying."],
        "procedure": "Select the Telangana state and the renewal service in the official Sarathi/Parivahan workflow.",
    },
    "Income Certificate": {
        "authority": "Revenue Department / competent Tahsildar",
        "source": MEESEVA,
        "description": "Apply for an income certificate for assessment by the competent revenue authority.",
        "questions": ["Are you a resident of Telangana?", "Can you provide household and income-source details for verification?"],
        "guidance": ["Income evidence and the assessment period depend on the purpose and the competent authority's current rules."],
        "procedure": "Review the official MeeSeva service entry and submit through the authorized MeeSeva channel or competent revenue authority.",
    },
    "Residence Certificate": {
        "authority": "Revenue Department / competent Tahsildar",
        "source": MEESEVA,
        "description": "Apply for a residence certificate for verification by the competent revenue authority.",
        "questions": ["Do you currently reside in Telangana?", "Can you provide address and residence-period information for verification?"],
        "guidance": ["The authority determines acceptable address evidence and any minimum residence period."],
        "procedure": "Review current official requirements and apply through MeeSeva or the competent revenue authority.",
    },
    "Record of Rights / ROR 1B": {
        "authority": "Revenue Department, Government of Telangana",
        "source": BHUBHARATI,
        "description": "Access or request land Record of Rights (ROR 1B) information using the official Bhu Bharati service.",
        "questions": ["Do you know the district, mandal, village, and survey or khata details?", "Are you the landholder or otherwise authorised to access or apply for this record?"],
        "guidance": ["Use Bhu Bharati for authoritative land records and transaction requirements.", "This e-District form collects search/application details; it is not itself an official land-record extract."],
        "procedure": "Use the official Bhu Bharati portal for authoritative ROR information and the applicable land-record workflow.",
    },
    "Vehicle Registration Certificate Services": {
        "authority": "Telangana Transport Department / Regional Transport Office",
        "source": PARIVAHAN,
        "description": "Start a vehicle-registration-related request; available transactions and supporting documents depend on the selected service and RTO.",
        "questions": ["Is the vehicle registered or intended to be registered in Telangana?", "Are you the registered owner or an authorised representative?", "Have you selected the matching transaction on the official Vahan service?"],
        "guidance": ["Transfer, duplicate-certificate, address-change, and new-registration requests have different checklists; confirm the selected transaction on Parivahan."],
        "procedure": "Select the matching registration transaction on official Vahan/Parivahan and follow that transaction's checklist.",
    },
    "Building Permission": {
        "authority": "Competent Municipal / Urban Local Body planning authority",
        "source": MEESEVA,
        "description": "Start a building-permission request for assessment by the competent local planning authority.",
        "questions": ["Is the property within the selected authority's jurisdiction?", "Are you the owner or authorised representative?", "Do you have the site and building-plan details requested by the authority?"],
        "guidance": ["Applicable portal, fees, plans, and technical requirements vary by local authority and project type."],
        "procedure": "Confirm the competent local planning authority and its current application portal before preparing or submitting plans.",
    },
    "Health Card Renewal": {
        "authority": "Competent Telangana health programme office",
        "source": MEESEVA,
        "description": "Request renewal or assistance for an existing health card; programme eligibility is confirmed by its administering office.",
        "questions": ["Do you already have a health card for this programme?", "Have you confirmed that the programme is currently accepting renewals?"],
        "guidance": ["Programme availability, eligibility, and renewal evidence must be confirmed with the administering office."],
        "procedure": "Contact the administering health programme office to confirm that renewal is available and which channel to use.",
    },
    "Ration Card Correction": {
        "authority": "Civil Supplies Department, Government of Telangana",
        "source": MEESEVA,
        "description": "Request a correction to an existing ration-card record for Civil Supplies Department review.",
        "questions": ["Does your household already have a Telangana ration card?", "Can you identify the member or detail to be corrected?", "Are you the cardholder or an authorised household member?"],
        "guidance": ["The Civil Supplies Department determines the supporting records needed for each correction type."],
        "procedure": "Review the current Telangana Civil Supplies service entry and submit the selected correction through its authorized channel.",
    },
    "Trade Licence": {
        "authority": "Competent Municipal / Urban Local Body",
        "source": MEESEVA,
        "description": "Start a trade-licence request for assessment by the local authority where the business operates.",
        "questions": ["Is the business premises within the selected local authority?", "Are you the owner or authorised representative?", "Have you checked whether this trade needs additional sector approval?"],
        "guidance": ["Trade category, premises evidence, fees, and any additional approvals vary by local authority and activity."],
        "procedure": "Confirm the competent local authority and any activity-specific approval before submitting a trade-licence request.",
    },
    "Water Connection": {
        "authority": "Competent municipal water-supply authority",
        "source": MEESEVA,
        "description": "Start a water-connection request for assessment by the authority serving the property.",
        "questions": ["Is the property within the selected water-supply authority's service area?", "Are you the owner or authorised representative?", "Can you provide the property identifier and service address?"],
        "guidance": ["Connection availability, charges, and property evidence are confirmed by the authority serving the property."],
        "procedure": "Contact the water-supply authority serving the property to confirm coverage, charges, and application route.",
    },
}

MISSING_FORMS = {
    "Birth Certificate": [
        ("child_name", "Child's full name", "text", True, [], {}),
        ("date_of_birth", "Date of birth", "date", True, [], {}),
        ("sex", "Sex", "select", True, ["Female", "Male", "Other"], {}),
        ("place_of_birth", "Place of birth", "text", True, [], {}),
        ("mother_name", "Mother's full name", "text", True, [], {}),
        ("father_name", "Father's full name", "text", False, [], {}),
        ("birth_registration_number", "Registration number (if already registered)", "text", False, [], {}),
        ("applicant_address", "Applicant's address", "textarea", True, [], {}),
        ("birth_event_evidence", "Birth-event evidence (confirm the accepted evidence with the Registrar)", "document", False, [], {}),
        ("parent_identity", "Parent/applicant identity proof (confirm current requirements)", "document", False, [], {}),
    ],
    "Death Certificate": [
        ("deceased_name", "Deceased person's full name", "text", True, [], {}),
        ("date_of_death", "Date of death", "date", True, [], {}),
        ("place_of_death", "Place of death", "text", True, [], {}),
        ("death_registration_number", "Registration number (if already registered)", "text", False, [], {}),
        ("informant_name", "Applicant/informant's full name", "text", True, [], {}),
        ("relationship_to_deceased", "Relationship to deceased", "text", True, [], {}),
        ("informant_address", "Applicant/informant's address", "textarea", True, [], {}),
        ("death_event_evidence", "Death-event evidence (confirm the accepted evidence with the Registrar)", "document", False, [], {}),
        ("informant_identity", "Applicant identity proof (confirm current requirements)", "document", False, [], {}),
    ],
    "Record of Rights / ROR 1B": [
        ("district", "District", "text", True, [], {}),
        ("mandal", "Mandal", "text", True, [], {}),
        ("village", "Village", "text", True, [], {}),
        ("survey_number", "Survey number", "text", True, [], {"max_length": 80}),
        ("khata_number", "Khata / account number (if known)", "text", False, [], {"max_length": 80}),
        ("applicant_name", "Applicant / landholder name", "text", True, [], {}),
        ("purpose", "Purpose of request", "textarea", False, [], {}),
        ("land_record_copy", "Land-record or ownership evidence (if requested)", "document", False, [], {}),
        ("applicant_identity", "Identity proof (if requested)", "document", False, [], {}),
    ],
    "Vehicle Registration Certificate Services": [
        ("transaction_type", "Registration service", "select", True, [
            "New registration", "Duplicate registration certificate", "Transfer of ownership",
            "Change of address", "Hypothecation service", "Other",
        ], {}),
        ("vehicle_registration_number", "Vehicle registration number (if already registered)", "text", False, [], {"max_length": 20}),
        ("vehicle_make_model", "Vehicle make and model", "text", True, [], {}),
        ("chassis_number", "Chassis number", "text", True, [], {"max_length": 40}),
        ("engine_number", "Engine number", "text", True, [], {"max_length": 40}),
        ("registered_owner", "Registered / proposed owner's name", "text", True, [], {}),
        ("owner_address", "Owner's address", "textarea", True, [], {}),
        ("registration_certificate", "Existing registration certificate (if applicable)", "document", False, [], {}),
        ("insurance_proof", "Valid insurance proof (where applicable)", "document", False, [], {}),
        ("identity_address_proof", "Owner identity/address proof (confirm transaction checklist)", "document", False, [], {}),
    ],
}


class Command(BaseCommand):
    help = "Configure Telangana service guidance and populate the four empty service forms."

    @transaction.atomic
    def handle(self, *args, **options):
        names = set(Service.objects.values_list("name", flat=True))
        missing_profiles = set(PROFILES) - names
        if missing_profiles:
            raise CommandError(f"Services not found: {', '.join(sorted(missing_profiles))}")

        for name, profile in PROFILES.items():
            service = Service.objects.get(name=name)
            if not service.issuing_authority:
                service.issuing_authority = profile["authority"]
            if not service.official_source_url or name == "Record of Rights / ROR 1B":
                service.official_source_url = profile["source"]
            service.description = profile["description"]
            service.eligibility_questions = profile["questions"]
            service.eligibility_guidance = profile["guidance"]
            if not service.application_procedure:
                service.application_procedure = profile["procedure"]
            if not service.availability:
                service.availability = "AVAILABILITY_UNVERIFIED"
            if not service.fee_description:
                service.fee_description = "Confirm any applicable fee on the official source before applying."
            if not service.processing_time_description:
                service.processing_time_description = "Confirm the current processing time with the issuing authority."
            if not service.source_research_date:
                service.source_research_date = date.today()
            service.save(update_fields=[
                "issuing_authority", "official_source_url", "description", "application_procedure",
                "availability", "fee_description", "processing_time_description", "source_research_date",
                "eligibility_questions", "eligibility_guidance", "updated_at",
            ])
            fields = MISSING_FORMS.get(name, [])
            if fields and not service.form_fields.exists():
                FormField.objects.bulk_create([
                    FormField(
                        service=service, key=key, label=label, field_type=field_type,
                        required=required, order=order, options=options,
                        validation_rules=rules,
                    )
                    for order, (key, label, field_type, required, options, rules) in enumerate(fields)
                ])
            elif fields:
                self.stdout.write(self.style.WARNING(f"Preserved existing fields for {name}."))
            if not service.required_documents:
                service.required_documents = list(
                    service.form_fields.filter(field_type="document").values_list("label", flat=True)
                )
                service.save(update_fields=["required_documents", "updated_at"])

        self.stdout.write(self.style.SUCCESS(
            f"Configured {len(PROFILES)} services; added forms only where none existed."
        ))
