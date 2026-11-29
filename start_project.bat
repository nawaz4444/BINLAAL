@echo off
echo Starting Backend Server (Django)...
start "Django Backend" cmd /k ".\venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000"

echo Starting Frontend Server (Vite)...
start "Vite Frontend" cmd /k "cd frontend && npm.cmd run dev"

echo Done! Backend running on http://127.0.0.1:8000 and Frontend running on http://localhost:5173
