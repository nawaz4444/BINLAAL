Write-Host "Starting Django Backend Server..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", ".\venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000"

Write-Host "Starting Vite Frontend Server..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location frontend; npm.cmd run dev"

Write-Host "Both servers launched!" -ForegroundColor Yellow
Write-Host "Backend:  http://127.0.0.1:8000/"
Write-Host "Frontend: http://localhost:5173/"
