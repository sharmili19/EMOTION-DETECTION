import os
import cv2, numpy as np
from flask import Flask, request, jsonify
from emotion_detector import EmotionDetector

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 1_000_000
try:
    detector, load_error = EmotionDetector(), None
except Exception as e:
    detector, load_error = None, f"Model loading failed. Run download_models.py. ({type(e).__name__})"

@app.get("/api/health")
def health():
    return (jsonify(ok=True), 200) if detector else (jsonify(error=load_error), 503)

@app.post("/api/analyze")
def analyze():
    if not detector:
        return jsonify(error=load_error), 503
    if request.mimetype != "image/jpeg":
        return jsonify(error="Send a JPEG image."), 415
    data = request.get_data()
    img = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR) if data else None
    if img is None or max(img.shape[:2]) > 1920:
        return jsonify(error="Invalid image."), 400
    try:
        return jsonify(faces=detector.analyze(img))
    except Exception:
        app.logger.exception("prediction failed")
        return jsonify(error="Prediction failed for this frame."), 500

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)))
