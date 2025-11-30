"""
URL config
"""
from django.urls import path
from django.views.generic import TemplateView
from django.conf import settings
from django.conf.urls.static import static
from tasks import views

urlpatterns = [
    #api endpoints
    path('api/tasks/analyze/', views.analyze_tasks, name='analyze_tasks'),
    path('api/tasks/suggest/', views.suggest_tasks, name='suggest_tasks'),
    
    # serve the frontend
    path('', TemplateView.as_view(template_name='index.html'), name='home'),
]

# serve static files in development
if settings.DEBUG:
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATICFILES_DIRS[0])