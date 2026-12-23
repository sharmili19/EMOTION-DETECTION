import pathlib, threading
import cv2, numpy as np
MODELS = pathlib.Path(__file__).resolve().parent.parent / "models"
LABELS = ["angry", "disgust", "fear", "happy", "neutral", "sad", "surprise"]
TEMPLATE = np.float32([[38.29,51.70],[73.53,51.50],[56.03,71.74],[41.55,92.37],[70.73,92.20]])

class EmotionDetector:
    def __init__(self):
        self.faces = cv2.FaceDetectorYN.create(str(MODELS / "face.onnx"), "", (320, 320), 0.8)
        self.net = cv2.dnn.readNet(str(MODELS / "emotion.onnx"))
        self.lock = threading.Lock()

    def analyze(self, img):
        h, w = img.shape[:2]
        results = []
        with self.lock:
            self.faces.setInputSize((w, h))
            _, found = self.faces.detect(img)
            for f in (found if found is not None else [])[:5]:
                M, _ = cv2.estimateAffinePartial2D(f[4:14].reshape(5, 2), TEMPLATE)
                if M is None:
                    continue
                face = cv2.cvtColor(cv2.warpAffine(img, M, (112, 112)), cv2.COLOR_BGR2RGB)
                self.net.setInput(cv2.dnn.blobFromImage((face.astype(np.float32) / 255 - 0.5) / 0.5))
                out = self.net.forward().flatten()
                if out.min() < 0 or abs(out.sum() - 1) > 0.01:
                    out = np.exp(out - out.max()); out /= out.sum()
                scores = {k: float(v) for k, v in zip(LABELS, out)}
                top = max(scores, key=scores.get)
                results.append({"box": [float(f[0]/w), float(f[1]/h), float(f[2]/w), float(f[3]/h)],
                                "emotion": top, "confidence": scores[top], "scores": scores})
        return sorted(results, key=lambda r: -r["box"][2] * r["box"][3])
