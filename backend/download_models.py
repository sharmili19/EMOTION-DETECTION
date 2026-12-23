import pathlib, urllib.request
ROOT = pathlib.Path(__file__).resolve().parent.parent / "models"
BASE = "https://github.com/opencv/opencv_zoo/raw/main/models/"
FILES = {"face.onnx": ("face_detection_yunet/face_detection_yunet_2023mar.onnx", 200_000),
         "emotion.onnx": ("facial_expression_recognition/facial_expression_recognition_mobilefacenet_2022july.onnx", 1_000_000)}
ROOT.mkdir(exist_ok=True)
for name, (path, min_size) in FILES.items():
    target = ROOT / name
    if target.exists() and target.stat().st_size >= min_size:
        continue
    print("Downloading", name)
    data = urllib.request.urlopen(BASE + path, timeout=60).read()
    if len(data) < min_size:
        raise SystemExit(f"Download of {name} is incomplete. Run again.")
    target.write_bytes(data)
print("Models ready")
