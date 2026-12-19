from django.contrib import admin

from .models import Application, ApplicationEvent, Assignment

admin.site.register([Application, ApplicationEvent, Assignment])
