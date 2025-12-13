# YOLOv8 Object Detection System with Distance Estimation

## 📋 Project Overview

A full-stack computer vision application that performs real-time object detection using YOLOv8 (Ultralytics) with distance estimation capabilities. The system consists of a Flask Python backend and a modern React.js frontend, providing both live webcam detection and image upload functionality.

## ✨ Key Features

### 🔍 Detection Capabilities

- **Real-time YOLOv8 Detection**: Leverages YOLOv8x model for high-accuracy object detection
- **80+ COCO Classes**: Detects 80+ different object types including people, vehicles, animals, and everyday items
- **Live Webcam Feed**: Real-time detection from webcam with bounding boxes and labels
- **Image Upload**: Process uploaded images with detailed detection results
- **Distance Estimation**: Calculates approximate distance to detected objects using monocular vision techniques

### ⚙️ Advanced Configuration

- **Adjustable Confidence Threshold**: Slider to control detection sensitivity (0.1-0.95)
- **Class Filtering**: Select specific object classes to detect
- **Toggle Features**: Enable/disable distance estimation and metrics display
- **Real-time Settings Sync**: Settings update both frontend and backend simultaneously

### 📊 Performance Metrics

- **FPS Counter**: Real-time frames per second display
- **Processing Time**: Millisecond-level timing for each detection
- **Session Statistics**: Track average confidence, max detections, and total objects
- **Visual Feedback**: Color-coded detection results with distance overlays

## 🏗️ Architecture

### Backend (`app.py`)

- **Framework**: Flask with CORS support
- **AI Model**: YOLOv8x (Ultralytics implementation)
- **Video Streaming**: MJPEG stream for live webcam feed
- **API Endpoints**:
  - `/api/video_feed` - Live webcam stream with detection
  - `/api/detect_image` - Image processing endpoint
  - `/api/update_settings` - Dynamic configuration updates
  - `/api/health` - System health check
  - `/api/classes` - Available detection classes

### Frontend (`YOLOv8ProDetectionApp.jsx`)

- **Framework**: React.js with functional components
- **UI Library**: Custom components with Tailwind CSS styling
- **Features**:
  - Dual-mode interface (Live Camera / Upload Image)
  - Real-time FPS and performance monitoring
  - Interactive settings panel
  - Downloadable results
  - Responsive design

## 🚀 Installation & Setup

### Prerequisites

- Python 3.12.7+
- Node.js 16+
- Webcam (for live detection)
- 4GB+ RAM recommended

### Backend Setup

```bash
# Clone or create project directory
mkdir yolo-detection-app
cd yolo-detection-app

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On Mac/Linux:
source venv/bin/activate

# Install Python dependencies
pip install flask flask-cors opencv-python ultralytics numpy

# Download YOLOv8 model (will auto-download on first run)
# Or manually download yolov8x.pt to project root
```

### Frontend Setup

```bash
# Navigate to frontend directory (if separate)
# Create React app if needed
npx create-react-app frontend
cd frontend

# Install dependencies (if using provided JSX in React app)
npm install lucide-react

# Replace App.js with provided YOLOv8ProDetectionApp.jsx
```

### Running the Application

1. **Start Backend Server**:

```bash
python app.py
```

Server runs at `http://localhost:5000`

2. **Start Frontend Development Server**:

```bash
npm start
```

Frontend runs at `http://localhost:3000`

3. **Open Browser**: Navigate to `http://localhost:3000`

## 🔧 Configuration

### Backend Settings

- **Focal Length**: Adjust `FOCAL_LENGTH` in `app.py` for accurate distance estimation
- **Object Sizes**: Modify `OBJECT_SIZES` dictionary with real-world measurements in cm
- **Model Path**: Change model file in `YOLO("yolov8x.pt")` line

### Frontend Settings

- **API URL**: Update `API_URL` constant to match backend address
- **Color Scheme**: Modify `professionalColors` object for different class colors
- **Popular Classes**: Adjust `popularClasses` array for quick filter options

## 📖 Usage Guide

### Live Detection Mode

1. Click "Live Camera" tab
2. Adjust confidence threshold and class filters as needed
3. Click "Start Detection" to begin real-time analysis
4. View detected objects with bounding boxes and distances
5. Use "Stop Detection" to pause

### Image Upload Mode

1. Click "Upload Image" tab
2. Upload JPG, PNG, or WebP image
3. System processes image and displays detections
4. Download results or clear for new analysis

### Advanced Features

- **Distance Estimation**: Toggle on/off in settings panel
- **Class Filtering**: Select specific object types to detect
- **Performance Monitoring**: View real-time FPS and processing metrics
- **Session Tracking**: Monitor detection statistics over time

## 🔌 API Documentation

### Endpoints

- `GET /api/video_feed` - MJPEG stream of detected video
- `POST /api/detect_image` - Process uploaded image
- `POST /api/update_settings` - Update detection parameters
- `GET /api/health` - System status check
- `GET /api/classes` - List available detection classes

### Request/Response Examples

```json
// Image Detection Request
{
  "image": "data:image/jpeg;base64,...",
  "confidence": 0.5,
  "distance_estimation": true,
  "selected_classes": ["person", "car"]
}

// Detection Response
{
  "image": "data:image/jpeg;base64,...",
  "detections": [
    {
      "class": "person",
      "confidence": 0.89,
      "bbox": [100, 150, 200, 300],
      "distance": 2.5,
      "width": 100,
      "height": 150
    }
  ],
  "processing_time": 120.5,
  "num_detections": 1
}
```

## 🧪 Technical Details

### Distance Estimation Algorithm

Uses similar triangles principle:

```
distance_cm = (real_size * FOCAL_LENGTH) / avg_pixel_size
distance_m = distance_cm / 100
```

### Model Specifications

- **Model**: YOLOv8x (extra large)
- **Classes**: 80 COCO dataset classes
- **Input Size**: Variable (model handles resizing)
- **Confidence Threshold**: Configurable (0.1-0.95)

### Performance Considerations

- **GPU Acceleration**: Automatically uses CUDA if available
- **Memory Management**: Video streaming uses generator pattern
- **Optimization**: Batch processing and efficient numpy operations

## 🐛 Troubleshooting

### Common Issues

1. **Webcam Not Working**

   - Check camera permissions
   - Verify no other app is using camera
   - Update OpenCV: `pip install --upgrade opencv-python`

2. **Model Download Fails**

   - Download manually from Ultralytics releases
   - Place `yolov8x.pt` in project root
   - Check internet connection

3. **CORS Errors**

   - Ensure backend runs on correct port
   - Verify `CORS(app)` is configured
   - Check frontend API_URL matches backend

4. **Slow Performance**
   - Reduce confidence threshold
   - Filter unnecessary classes
   - Use smaller model (yolov8s.pt)
   - Enable GPU acceleration

### Debug Mode

Enable Flask debug mode in `app.py`:

```python
app.run(debug=True, host="0.0.0.0", port=5000)
```

## 🔮 Future Enhancements

### Planned Features

- Multiple camera support
- Video file processing
- Detection logging and export
- Custom model training interface
- Mobile app version
- Cloud deployment options

### Potential Improvements

- Multi-object tracking
- 3D position estimation
- Anomaly detection
- Integration with surveillance systems
- API key authentication
- Docker containerization

## 📄 License

This project is for educational and research purposes. YOLOv8 models are subject to Ultralytics license terms. Commercial use may require appropriate licensing.

## 🙏 Acknowledgments

- **Ultralytics** for YOLOv8 implementation
- **COCO Dataset** for training data
- **Flask** and **React** communities
- **OpenCV** for computer vision utilities

## 📞 Support

For issues and questions:

1. Check troubleshooting section
2. Review API documentation
3. Ensure all dependencies are installed
4. Verify system meets requirements

---

**Note**: This application is intended for educational and research purposes. Always ensure compliance with privacy laws and regulations when using object detection technology.
