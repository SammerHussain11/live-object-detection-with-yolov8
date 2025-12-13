# Flask YOLOv8 Backend — Python 3.12.7 Compatible
from flask import Flask, request, jsonify, Response
from flask_cors import CORS
import cv2
from ultralytics import YOLO
import numpy as np
import base64
import time
import json

app = Flask(__name__)
CORS(app)

# Load YOLOv8x model (ensure yolov8x.pt is downloaded or placed in root)
model = YOLO("yolov8x.pt")

# Real-world object sizes in cm
OBJECT_SIZES = {
    "person": 170, "car": 400, "bicycle": 180, "dog": 60,
    "cat": 30, "chair": 90, "laptop": 35, "cell phone": 15,
    "tv": 100, "bus": 1000, "truck": 600, "motorcycle": 200,
    "backpack": 45, "handbag": 30, "bottle": 25
}

FOCAL_LENGTH = 600  # Adjustable value


def estimate_distance(width, height, class_name):
    """Estimate object distance using similar triangles."""
    if class_name not in OBJECT_SIZES:
        return None
    
    avg_pixel = (width + height) / 2
    real_size = OBJECT_SIZES[class_name]

    if avg_pixel <= 0:
        return None

    distance_cm = (real_size * FOCAL_LENGTH) / avg_pixel
    return round(distance_cm / 100, 2)


def convert_to_serializable(obj):
    """Convert numpy types to Python native types for JSON serialization."""
    if isinstance(obj, np.integer):
        return int(obj)
    elif isinstance(obj, np.floating):
        return float(obj)
    elif isinstance(obj, np.ndarray):
        return obj.tolist()
    elif isinstance(obj, list):
        return [convert_to_serializable(item) for item in obj]
    elif isinstance(obj, dict):
        return {key: convert_to_serializable(value) for key, value in obj.items()}
    else:
        return obj


class VideoDetector:
    def __init__(self):
        self.confidence = 0.5
        self.selected_classes = []
        self.distance_estimation = True

    def process_frame(self, frame):
        start_time = time.time()
        
        # Apply class filtering if specified
        classes = None
        if self.selected_classes:
            class_ids = []
            for class_name in self.selected_classes:
                if class_name in model.names.values():
                    for idx, name in model.names.items():
                        if name == class_name:
                            class_ids.append(idx)
                            break
            if class_ids:
                classes = class_ids
        
        results = model(frame, conf=self.confidence, classes=classes)
        detections = []
        plotted = results[0].plot()

        for result in results:
            for box in result.boxes:
                cls_id = int(box.cls[0])
                cls_name = model.names[cls_id]
                
                conf = float(box.conf[0])
                
                # Convert to Python native types
                x1, y1, x2, y2 = [float(val) for val in box.xyxy[0].cpu().numpy()]

                width = x2 - x1
                height = y2 - y1

                distance = None
                if self.distance_estimation:
                    distance = estimate_distance(width, height, cls_name)

                detections.append({
                    "class": cls_name,
                    "confidence": conf,
                    "bbox": [x1, y1, x2, y2],
                    "distance": distance,
                    "width": width,
                    "height": height
                })

                if distance:
                    cv2.putText(plotted, f"{distance}m",
                                (int(x1), int(y1) - 10),
                                cv2.FONT_HERSHEY_SIMPLEX, 0.6,
                                (255, 255, 255), 2)
        
        processing_time = round((time.time() - start_time) * 1000)  # Convert to milliseconds

        return plotted, detections, processing_time


detector = VideoDetector()


@app.route("/api/video_feed")
def video_feed():
    def generate():
        cap = cv2.VideoCapture(0)

        if not cap.isOpened():
            print("❌ Error: Could not access webcam")
            return

        while True:
            ret, frame = cap.read()
            if not ret:
                break

            annotated, detections, _ = detector.process_frame(frame)
            _, buffer = cv2.imencode(".jpg", annotated)
            frame_bytes = buffer.tobytes()

            yield (
                b"--frame\r\n"
                b"Content-Type: image/jpeg\r\n\r\n" +
                frame_bytes + b"\r\n"
            )

        cap.release()

    return Response(generate(), mimetype="multipart/x-mixed-replace; boundary=frame")


@app.route("/api/detect_image", methods=["POST"])
def detect_image():
    try:
        data = request.json
        
        # Handle both data URL format and direct base64
        if "image" in data and "," in data["image"]:
            img_str = data["image"].split(",")[1]
        else:
            return jsonify({"error": "Invalid image format. Use data URL"}), 400
            
        image_bytes = base64.b64decode(img_str)
        frame = cv2.imdecode(np.frombuffer(image_bytes, np.uint8), cv2.IMREAD_COLOR)

        if frame is None:
            return jsonify({"error": "Failed to decode image"}), 400

        # Update detector settings from request
        if "confidence" in data:
            detector.confidence = float(data["confidence"])
        if "distance_estimation" in data:
            detector.distance_estimation = bool(data["distance_estimation"])
        if "selected_classes" in data:
            detector.selected_classes = list(data["selected_classes"])

        annotated, detections, processing_time = detector.process_frame(frame)

        _, buffer = cv2.imencode(".jpg", annotated)
        result_base64 = base64.b64encode(buffer).decode()

        # Convert all data to JSON serializable format
        serializable_detections = convert_to_serializable(detections)

        return jsonify({
            "image": f"data:image/jpeg;base64,{result_base64}",
            "detections": serializable_detections,
            "processing_time": float(processing_time),
            "num_detections": len(detections)
        })

    except Exception as e:
        import traceback
        return jsonify({"error": str(e), "traceback": traceback.format_exc()}), 500


@app.route("/api/update_settings", methods=["POST"])
def update_settings():
    try:
        data = request.json
        if "confidence" in data:
            detector.confidence = float(data["confidence"])
        if "selected_classes" in data:
            detector.selected_classes = list(data["selected_classes"])
        if "distance_estimation" in data:
            detector.distance_estimation = bool(data["distance_estimation"])
        
        return jsonify({
            "status": "success",
            "settings": {
                "confidence": float(detector.confidence),
                "selected_classes": list(detector.selected_classes),
                "distance_estimation": bool(detector.distance_estimation)
            }
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 400


@app.route("/api/health", methods=["GET"])
def health_check():
    return jsonify({
        "status": "healthy",
        "model": "YOLOv8x",
        "classes": int(len(model.names)),
        "settings": {
            "confidence": float(detector.confidence),
            "selected_classes": list(detector.selected_classes),
            "distance_estimation": bool(detector.distance_estimation)
        }
    })


@app.route("/api/classes", methods=["GET"])
def get_classes():
    # Return all available classes from the model
    classes = {int(k): str(v) for k, v in model.names.items()}
    return jsonify(classes)


if __name__ == "__main__":
    print("🚀 Starting YOLOv8 Flask Backend...")
    print(f"📦 Model loaded: YOLOv8x with {len(model.names)} classes")
    app.run(debug=True, host="0.0.0.0", port=5000)