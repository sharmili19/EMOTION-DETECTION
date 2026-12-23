# Real-Time Facial Emotion Detection Using AI
Needs Python (3.14 or 3.11), Node.js 20+ and internet for the first run.

Double-click `start.bat`, then open http://localhost:5173 and press Start camera.

Manual run (from this folder):

    py -3 -m venv .venv
    .venv\Scripts\python -m pip install -r backend\requirements.txt
    .venv\Scripts\python backend\download_models.py
    .venv\Scripts\python backend\app.py
    # second terminal
    cd frontend
    npm install
    npm run dev

If 3.14 fails to install packages, install Python 3.11, delete `.venv`, create it with `py -3.11`, and lower numpy to `>=2.0` in requirements.txt. Models come from OpenCV Zoo.
