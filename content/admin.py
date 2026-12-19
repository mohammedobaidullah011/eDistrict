from django.contrib import admin

from .models import Announcement, FAQ

admin.site.register([Announcement, FAQ])
