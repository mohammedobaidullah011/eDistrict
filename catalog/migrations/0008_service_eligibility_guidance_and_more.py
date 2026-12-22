from django.db import migrations, models


def ensure_legacy_service_columns(apps, schema_editor):
    Service = apps.get_model("catalog", "Service")
    connection = schema_editor.connection
    existing = {
        column.name
        for column in connection.introspection.get_table_description(
            connection.cursor(), Service._meta.db_table
        )
    }
    fields = {
        "application_procedure": models.TextField(blank=True),
        "availability": models.CharField(blank=True, max_length=32),
        "fee_description": models.CharField(blank=True, max_length=255),
        "processing_time_description": models.CharField(blank=True, max_length=255),
        "required_documents": models.JSONField(blank=True, default=list),
        "source_research_date": models.DateField(blank=True, null=True),
        "issuing_authority": models.CharField(
            blank=True, db_column="responsible_authority", max_length=200
        ),
        "official_source_url": models.URLField(blank=True, max_length=200),
    }
    for name, field in fields.items():
        field.contribute_to_class(Service, name)
        if field.column not in existing:
            schema_editor.add_field(Service, field)


class Migration(migrations.Migration):

    dependencies = [
        ("catalog", "0007_alter_ward_name"),
    ]

    operations = [
        migrations.AddField(
            model_name="service",
            name="eligibility_guidance",
            field=models.JSONField(blank=True, default=list),
        ),
        migrations.AddField(
            model_name="service",
            name="eligibility_questions",
            field=models.JSONField(blank=True, default=list),
        ),
        migrations.SeparateDatabaseAndState(
            database_operations=[
                migrations.RunPython(
                    ensure_legacy_service_columns, migrations.RunPython.noop
                ),
            ],
            state_operations=[
                migrations.AddField(
                    model_name="service",
                    name="application_procedure",
                    field=models.TextField(blank=True),
                ),
                migrations.AddField(
                    model_name="service",
                    name="availability",
                    field=models.CharField(blank=True, max_length=32),
                ),
                migrations.AddField(
                    model_name="service",
                    name="fee_description",
                    field=models.CharField(blank=True, max_length=255),
                ),
                migrations.AddField(
                    model_name="service",
                    name="processing_time_description",
                    field=models.CharField(blank=True, max_length=255),
                ),
                migrations.AddField(
                    model_name="service",
                    name="required_documents",
                    field=models.JSONField(blank=True, default=list),
                ),
                migrations.AddField(
                    model_name="service",
                    name="source_research_date",
                    field=models.DateField(blank=True, null=True),
                ),
                migrations.AddField(
                    model_name="service",
                    name="issuing_authority",
                    field=models.CharField(blank=True, db_column="responsible_authority", max_length=200),
                ),
                migrations.AddField(
                    model_name="service",
                    name="official_source_url",
                    field=models.URLField(blank=True, max_length=200),
                ),
            ],
        ),
    ]
