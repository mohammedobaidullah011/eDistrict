from django.db import migrations, models


LGD_FIELDS = (
    "lgd_district_code",
    "lgd_state_code",
    "lgd_subdistrict_code",
    "lgd_village_code",
)


def ensure_lgd_columns(apps, schema_editor):
    Application = apps.get_model("applications", "Application")
    connection = schema_editor.connection
    table = connection.ops.quote_name(Application._meta.db_table)
    existing = {
        column.name
        for column in connection.introspection.get_table_description(
            connection.cursor(), Application._meta.db_table
        )
    }
    for field_name in LGD_FIELDS:
        if field_name not in existing:
            column = connection.ops.quote_name(field_name)
            schema_editor.execute(
                f"ALTER TABLE {table} ADD COLUMN {column} varchar(20) NOT NULL DEFAULT ''"
            )


class Migration(migrations.Migration):

    dependencies = [
        ("applications", "0001_initial"),
    ]

    operations = [
        migrations.SeparateDatabaseAndState(
            database_operations=[
                migrations.RunPython(ensure_lgd_columns, migrations.RunPython.noop),
            ],
            state_operations=[
                migrations.AddField(
                    model_name="application",
                    name="lgd_district_code",
                    field=models.CharField(blank=True, default="", max_length=20),
                ),
                migrations.AddField(
                    model_name="application",
                    name="lgd_state_code",
                    field=models.CharField(blank=True, default="", max_length=20),
                ),
                migrations.AddField(
                    model_name="application",
                    name="lgd_subdistrict_code",
                    field=models.CharField(blank=True, default="", max_length=20),
                ),
                migrations.AddField(
                    model_name="application",
                    name="lgd_village_code",
                    field=models.CharField(blank=True, default="", max_length=20),
                ),
            ],
        ),
    ]
