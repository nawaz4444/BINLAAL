import sys
import os

# Add the project directory to the Python path
BASE_DIR = os.path.dirname(__file__)
sys.path.insert(0, BASE_DIR)

# Set Django settings module
os.environ['DJANGO_SETTINGS_MODULE'] = 'binlaal.settings'

# Import the Django WSGI application
from django.core.wsgi import get_wsgi_application
application = get_wsgi_application()
