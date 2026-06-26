@echo off
echo Starting Evaluation Dashboard (Streamlit)...
echo.

REM Activate venv
if exist .venv\Scripts\activate.bat (
    call .venv\Scripts\activate.bat
) else if exist venv\Scripts\activate.bat (
    call venv\Scripts\activate.bat
) else (
    echo WARNING: Virtual environment not found. Using system Python.
)

REM Start Streamlit dashboard
echo Dashboard will open at http://localhost:8501
echo.
cd myproject
streamlit run streamlit_eval_dashboard.py

pause
