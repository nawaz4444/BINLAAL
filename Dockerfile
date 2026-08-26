# ─── Django Backend Dockerfile ───────────────────────────────────────────────
FROM python:3.12-slim

# Prevent Python from writing .pyc files and buffer stdout/stderr
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip \
    && pip install --no-cache-dir -r requirements.txt

# Copy project source
COPY . .

# Create the data directory for SQLite persistence
RUN mkdir -p /app/data

# Collect static files (ignore errors if no static files configured)
RUN python manage.py collectstatic --noinput || true

EXPOSE 8000

# Run migrations then start gunicorn (production WSGI server)
# Railway injects PORT automatically — gunicorn binds to it
CMD ["sh", "-c", "python manage.py migrate && gunicorn binlaal.wsgi:application --bind 0.0.0.0:${PORT:-8000} --workers 2 --timeout 120"]
