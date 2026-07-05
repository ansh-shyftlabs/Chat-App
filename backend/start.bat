@echo off
cd /d "%~dp0"
if not exist .venv (
  python -m venv .venv
  call .venv\Scripts\pip install -e "..\..\continuum" fastapi "uvicorn[standard]" python-dotenv
)
if not exist .env copy .env.example .env
set PYTHONUTF8=1
call .venv\Scripts\python main.py
