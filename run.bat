@echo off
echo Starting Django Backend and React Frontend...
echo.

REM Start Django backend server directly using venv python
echo Starting Django backend on http://localhost:8000
if exist venv\Scripts\python.exe (
    start "Django Backend" cmd /k "cd myproject && ..\venv\Scripts\python.exe manage.py runserver"
) else if exist .venv\Scripts\python.exe (
    start "Django Backend" cmd /k "cd myproject && ..\.venv\Scripts\python.exe manage.py runserver"
) else (
    echo WARNING: Virtualenv not found. Running system Python.
    start "Django Backend" cmd /k "cd myproject && python manage.py runserver"
)

REM Wait a moment before starting frontend
timeout /t 3 /nobreak > nul

REM Start React frontend server
echo Starting React frontend on http://localhost:3000
start "React Frontend" cmd /k "cd frontend && npm start"

echo.
echo Both servers are starting...
echo Backend: http://localhost:8000
echo Frontend: http://localhost:3000
echo.
pause
