#!/bin/sh
set -e

if [ "$1" = "python" ] && [ "$2" = "manage.py" ] && [ "$3" = "run_ai_worker" ]; then
    echo "Running NutriPlatform boot checks for worker (tag: nutriplatform)..."
    python manage.py check -t nutriplatform --database default
    exec "$@"
fi

if [ "$#" -gt 0 ]; then
    exec "$@"
fi

echo "Running NutriPlatform boot checks (tag: nutriplatform)..."
python manage.py check -t nutriplatform --database default

exec gunicorn nutriplatform.wsgi:application \
    --bind "0.0.0.0:${PORT:-8000}" \
    --workers "${GUNICORN_WORKERS:-2}" \
    --threads "${GUNICORN_THREADS:-2}" \
    --timeout "${GUNICORN_TIMEOUT:-60}" \
    --access-logfile - \
    --error-logfile -
