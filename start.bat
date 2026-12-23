@echo off
cd /d "%~dp0"
netstat -ano | findstr "LISTENING" | findstr ":5000 :5173" >nul && (echo Port 5000 or 5173 is busy. Close the old server windows. & pause & exit /b 1)
if not exist .venv\Scripts\python.exe py -3 -m venv .venv || goto fail
.venv\Scripts\python -m pip install -r backend\requirements.txt || goto fail
.venv\Scripts\python backend\download_models.py || goto fail
pushd frontend
if not exist node_modules call npm install || goto fail
popd
start "Emotion backend" cmd /k .venv\Scripts\python backend\app.py
start "Emotion frontend" /d frontend cmd /k npm run dev
echo Open http://localhost:5173
pause
exit /b 0
:fail
echo Setup failed. Read the error above.
pause
exit /b 1
