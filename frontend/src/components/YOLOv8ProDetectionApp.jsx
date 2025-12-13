import React, { useState, useRef, useEffect } from "react";
import logo from "../assets/logo.png";
import {
  Camera,
  Upload,
  Play,
  Pause,
  Download,
  Trash2,
  Settings,
  Zap,
  Grid,
  Eye,
  AlertCircle,
  CheckCircle,
  Maximize2,
  Ruler,
  TrendingUp,
  BarChart3,
  Save,
  RefreshCw,
  Layers,
} from "lucide-react";

// Backend API URL
const API_URL = "http://localhost:5000/api";

const YOLOv8ProDetectionApp = () => {
  const [activeTab, setActiveTab] = useState("live");
  const [isDetecting, setIsDetecting] = useState(false);
  const [uploadedImage, setUploadedImage] = useState(null);
  const [detectionResults, setDetectionResults] = useState([]);
  const [confidence, setConfidence] = useState(0.5);
  const [selectedClasses, setSelectedClasses] = useState([]);
  const [showSettings, setShowSettings] = useState(false);
  const [distanceEstimation, setDistanceEstimation] = useState(true);
  const [showMetrics, setShowMetrics] = useState(true);
  const [fps, setFps] = useState(0);
  const [processingTime, setProcessingTime] = useState(0);
  const [totalDetections, setTotalDetections] = useState(0);
  const [sessionStats, setSessionStats] = useState({
    avgConfidence: 0,
    maxDetections: 0,
  });
  const [availableClasses, setAvailableClasses] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);
  const imgRef = useRef(null);

  // Frame counter for FPS calculation
  const frameCountRef = useRef(0);
  const lastFpsUpdateRef = useRef(Date.now());

  // Extended COCO classes (80 classes) - representing larger dataset
  const cocoClasses = [
    "person",
    "bicycle",
    "car",
    "motorcycle",
    "airplane",
    "bus",
    "train",
    "truck",
    "boat",
    "traffic light",
    "fire hydrant",
    "stop sign",
    "parking meter",
    "bench",
    "bird",
    "cat",
    "dog",
    "horse",
    "sheep",
    "cow",
    "elephant",
    "bear",
    "zebra",
    "giraffe",
    "backpack",
    "umbrella",
    "handbag",
    "tie",
    "suitcase",
    "frisbee",
    "skis",
    "snowboard",
    "sports ball",
    "kite",
    "baseball bat",
    "baseball glove",
    "skateboard",
    "surfboard",
    "tennis racket",
    "bottle",
    "wine glass",
    "cup",
    "fork",
    "knife",
    "spoon",
    "bowl",
    "banana",
    "apple",
    "sandwich",
    "orange",
    "broccoli",
    "carrot",
    "hot dog",
    "pizza",
    "donut",
    "cake",
    "chair",
    "couch",
    "potted plant",
    "bed",
    "dining table",
    "toilet",
    "tv",
    "laptop",
    "mouse",
    "remote",
    "keyboard",
    "cell phone",
    "microwave",
    "oven",
    "toaster",
    "sink",
    "refrigerator",
    "book",
    "clock",
    "vase",
    "scissors",
    "teddy bear",
    "hair drier",
    "toothbrush",
  ];

  const professionalColors = {
    person: "#3B82F6",
    bicycle: "#10B981",
    car: "#EF4444",
    motorcycle: "#F59E0B",
    airplane: "#8B5CF6",
    bus: "#EC4899",
    train: "#06B6D4",
    truck: "#F97316",
    boat: "#14B8A6",
    dog: "#84CC16",
    cat: "#A855F7",
    bird: "#22D3EE",
    chair: "#6366F1",
    laptop: "#0EA5E9",
    "cell phone": "#F43F5E",
    tv: "#8B5CF6",
  };

  // Fetch available classes from backend
  useEffect(() => {
    fetch(`${API_URL}/classes`)
      .then((res) => res.json())
      .then((data) => setAvailableClasses(data))
      .catch(console.error);

    // Update settings with backend initially
    updateBackendSettings();
  }, []);

  // FPS calculation effect
  useEffect(() => {
    let interval;
    if (isDetecting && activeTab === "live") {
      interval = setInterval(() => {
        const now = Date.now();
        const elapsed = (now - lastFpsUpdateRef.current) / 1000;
        const currentFps = Math.round(frameCountRef.current / elapsed);
        setFps(currentFps);
        frameCountRef.current = 0;
        lastFpsUpdateRef.current = now;
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isDetecting, activeTab]);

  // Update backend settings
  const updateBackendSettings = async () => {
    try {
      const response = await fetch(`${API_URL}/update_settings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confidence: confidence,
          selected_classes: selectedClasses,
          distance_estimation: distanceEstimation,
        }),
      });
      const data = await response.json();
      console.log("Settings updated:", data);
    } catch (error) {
      console.error("Failed to update settings:", error);
    }
  };

  // Handle settings changes
  useEffect(() => {
    updateBackendSettings();
  }, [confidence, selectedClasses, distanceEstimation]);

  const startLiveDetection = async () => {
    try {
      // Start video feed from backend
      if (imgRef.current) {
        imgRef.current.src = `${API_URL}/video_feed?t=${Date.now()}`;
        setIsDetecting(true);
        setTotalDetections(0);
        frameCountRef.current = 0;
        lastFpsUpdateRef.current = Date.now();
      }
    } catch (err) {
      alert("Failed to start live detection: " + err.message);
    }
  };

  const stopLiveDetection = () => {
    setIsDetecting(false);
    if (imgRef.current) {
      imgRef.current.src = "";
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          setUploadedImage(event.target.result);
          processUploadedImage(event.target.result);
        };
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    }
  };

  const processUploadedImage = async (imageDataUrl) => {
    setIsLoading(true);
    try {
      const response = await fetch(`${API_URL}/detect_image`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          image: imageDataUrl,
          confidence: confidence,
          distance_estimation: distanceEstimation,
          selected_classes: selectedClasses,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      const data = await response.json();

      if (data.error) {
        throw new Error(data.error);
      }

      // Update canvas with processed image
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      const img = new Image();

      img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);

        // Draw detections on canvas if needed
        if (data.detections && data.detections.length > 0) {
          // You can add visualization logic here if needed
        }

        setDetectionResults(data.detections || []);
        setProcessingTime(data.processing_time || 0);
        setTotalDetections((prev) => prev + (data.detections?.length || 0));

        // Update session stats
        if (data.detections?.length > 0) {
          const avgConf =
            data.detections.reduce((sum, d) => sum + d.confidence, 0) /
            data.detections.length;
          setSessionStats((prev) => ({
            avgConfidence: avgConf,
            maxDetections: Math.max(prev.maxDetections, data.detections.length),
          }));
        }

        setIsLoading(false);
      };

      img.onerror = () => {
        setIsLoading(false);
        alert("Failed to load processed image");
      };

      img.src = data.image;
    } catch (error) {
      console.error("Detection error:", error);
      alert("Failed to process image: " + error.message);
      setIsLoading(false);
    }
  };

  const downloadResult = () => {
    const canvas = canvasRef.current;
    const link = document.createElement("a");
    link.download = `yolo-detection-${Date.now()}.png`;
    link.href = canvas.toDataURL();
    link.click();
  };

  const clearResults = () => {
    setUploadedImage(null);
    setDetectionResults([]);
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const toggleClassFilter = (className) => {
    const newSelectedClasses = selectedClasses.includes(className)
      ? selectedClasses.filter((c) => c !== className)
      : [...selectedClasses, className];

    setSelectedClasses(newSelectedClasses);
  };

  const popularClasses = [
    "person",
    "car",
    "bicycle",
    "dog",
    "cat",
    "chair",
    "laptop",
    "cell phone",
    "tv",
    "bus",
    "truck",
    "bird",
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 text-slate-900">
      {/* Professional Header */}
      <div className="bg-white border-b border-slate-200 shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-center gap-3">
              <img
                src={logo}
                alt="Logo"
                className="w-10 h-10 rounded-lg shadow-md"
              />
              <div>
                <h1 className="text-xl md:text-2xl font-bold text-slate-900">
                  Live Object Detection with YOLOv8
                </h1>
                <p className="text-xs text-slate-600">
                  Real-time object detection with distance estimation
                </p>
              </div>
            </div>

            {isDetecting && (
              <div className="flex items-center gap-4 bg-slate-50 px-4 py-2 rounded-lg border border-slate-200">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-sm font-medium text-slate-700">
                    Live
                  </span>
                </div>
                <div className="text-sm text-slate-600">
                  <span className="font-mono font-semibold text-blue-600">
                    {fps}
                  </span>{" "}
                  FPS •
                  <span className="font-mono font-semibold text-indigo-600 ml-1">
                    {processingTime}
                  </span>
                  ms
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Detection Area */}
          <div className="lg:col-span-2 space-y-4">
            {/* Mode Selector */}
            <div className="flex gap-2 bg-white p-1.5 rounded-xl border border-slate-200 shadow-sm">
              <button
                onClick={() => {
                  setActiveTab("live");
                  stopLiveDetection();
                }}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg transition-all font-medium text-sm ${
                  activeTab === "live"
                    ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Camera className="w-4 h-4" />
                <span className="hidden sm:inline">Live Camera</span>
              </button>
              <button
                onClick={() => {
                  setActiveTab("image");
                  stopLiveDetection();
                }}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg transition-all font-medium text-sm ${
                  activeTab === "image"
                    ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Upload className="w-4 h-4" />
                <span className="hidden sm:inline">Upload Image</span>
              </button>
            </div>

            {/* Detection Canvas */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-md overflow-hidden">
              <div className="aspect-video bg-slate-900 relative">
                {activeTab === "live" ? (
                  <>
                    <img
                      ref={imgRef}
                      className="absolute inset-0 w-full h-full object-contain"
                      alt="Live Feed"
                      onLoad={() => frameCountRef.current++}
                      onError={(e) => {
                        console.error("Video feed error");
                        e.target.style.display = "none";
                      }}
                    />
                    {!isDetecting && (
                      <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900">
                        <div className="text-center space-y-4 px-4">
                          <div className="w-20 h-20 mx-auto bg-blue-600/20 rounded-2xl flex items-center justify-center backdrop-blur-sm border border-blue-500/30">
                            <Camera className="w-10 h-10 text-blue-400" />
                          </div>
                          <div>
                            <p className="text-white font-medium mb-1">
                              Ready to Start Live Detection
                            </p>
                            <p className="text-slate-400 text-sm">
                              Click "Start Detection" to begin real-time
                              analysis
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <canvas
                      ref={canvasRef}
                      className="absolute inset-0 w-full h-full object-contain"
                    />
                    {!uploadedImage && (
                      <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900">
                        <div className="text-center space-y-4 px-4">
                          <div className="w-20 h-20 mx-auto bg-blue-600/20 rounded-2xl flex items-center justify-center backdrop-blur-sm border border-blue-500/30">
                            <Upload className="w-10 h-10 text-blue-400" />
                          </div>
                          <div>
                            <p className="text-white font-medium mb-1">
                              Upload Image to Analyze
                            </p>
                            <p className="text-slate-400 text-sm">
                              Supports JPG, PNG, and WebP formats
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}

                {isLoading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className="text-white text-center">
                      <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                      <p className="font-medium">Processing image...</p>
                    </div>
                  </div>
                )}

                {/* Metrics Overlay */}
                {showMetrics && detectionResults.length > 0 && (
                  <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-md rounded-lg px-3 py-2 text-white text-xs space-y-1">
                    <div className="flex items-center gap-2">
                      <Eye className="w-3 h-3" />
                      <span>{detectionResults.length} objects</span>
                    </div>
                    {distanceEstimation &&
                      detectionResults.some((d) => d.distance) && (
                        <div className="flex items-center gap-2">
                          <Ruler className="w-3 h-3" />
                          <span>Distance tracking</span>
                        </div>
                      )}
                  </div>
                )}
              </div>

              {/* Control Bar */}
              <div className="p-4 border-t border-slate-200 bg-slate-50">
                <div className="flex flex-wrap gap-2">
                  {activeTab === "live" ? (
                    <>
                      {!isDetecting ? (
                        <button
                          onClick={startLiveDetection}
                          className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white rounded-lg font-medium transition-all shadow-md text-sm"
                        >
                          <Play className="w-4 h-4" />
                          Start Detection
                        </button>
                      ) : (
                        <button
                          onClick={stopLiveDetection}
                          className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white rounded-lg font-medium transition-all shadow-md text-sm"
                        >
                          <Pause className="w-4 h-4" />
                          Stop Detection
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-lg font-medium transition-all shadow-md text-sm"
                        disabled={isLoading}
                      >
                        <Upload className="w-4 h-4" />
                        {isLoading ? "Processing..." : "Upload Image"}
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </>
                  )}

                  {(detectionResults.length > 0 || uploadedImage) && (
                    <>
                      <button
                        onClick={downloadResult}
                        className="flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-lg font-medium transition-all text-sm"
                      >
                        <Download className="w-4 h-4" />
                        <span className="hidden sm:inline">Save</span>
                      </button>
                      <button
                        onClick={clearResults}
                        className="flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-lg font-medium transition-all text-sm"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span className="hidden sm:inline">Clear</span>
                      </button>
                    </>
                  )}

                  <button
                    onClick={() => setShowSettings(!showSettings)}
                    className={`ml-auto flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium transition-all text-sm ${
                      showSettings
                        ? "bg-blue-600 text-white shadow-md"
                        : "bg-white text-slate-700 border border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Detection Results */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-md p-4">
              <div className="flex items-center gap-2 mb-4">
                <Eye className="w-5 h-5 text-blue-600" />
                <h3 className="font-semibold text-slate-900">
                  Detected Objects
                </h3>
                <span className="ml-auto text-sm font-semibold text-blue-600">
                  {detectionResults.length}
                </span>
              </div>

              <div className="space-y-2 max-h-72 overflow-y-auto">
                {detectionResults.length > 0 ? (
                  detectionResults.map((det, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200 hover:border-blue-300 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-3 h-3 rounded-full shadow-sm"
                          style={{
                            backgroundColor:
                              professionalColors[det.class] || "#64748B",
                          }}
                        />
                        <div>
                          <span className="font-medium text-slate-900 capitalize text-sm">
                            {det.class}
                          </span>
                          {det.distance && (
                            <div className="flex items-center gap-1 text-xs text-slate-500 mt-0.5">
                              <Ruler className="w-3 h-3" />
                              <span>{det.distance.toFixed(1)}m</span>
                            </div>
                          )}
                        </div>
                      </div>
                      <span className="text-sm font-semibold text-blue-600">
                        {(det.confidence * 100).toFixed(1)}%
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-12 text-slate-400">
                    <AlertCircle className="w-10 h-10 mx-auto mb-3 opacity-30" />
                    <p className="text-sm font-medium">No objects detected</p>
                    <p className="text-xs mt-1">
                      {activeTab === "live"
                        ? "Start detection to see results"
                        : "Upload an image to analyze"}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Settings Panel */}
            {showSettings && (
              <div className="bg-white rounded-xl border border-slate-200 shadow-md p-4 space-y-4">
                <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                  <Settings className="w-5 h-5 text-blue-600" />
                  Detection Settings
                </h3>

                {/* Confidence Threshold */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-slate-700">
                      Confidence Threshold
                    </label>
                    <span className="text-sm font-semibold text-blue-600">
                      {(confidence * 100).toFixed(0)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.1"
                    max="0.95"
                    step="0.05"
                    value={confidence}
                    onChange={(e) => setConfidence(parseFloat(e.target.value))}
                    className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                  />
                </div>

                {/* Distance Estimation Toggle */}
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="flex items-center gap-2">
                    <Ruler className="w-4 h-4 text-slate-600" />
                    <span className="text-sm font-medium text-slate-700">
                      Distance Estimation
                    </span>
                  </div>
                  <button
                    onClick={() => setDistanceEstimation(!distanceEstimation)}
                    className={`relative w-11 h-6 rounded-full transition-colors ${
                      distanceEstimation ? "bg-blue-600" : "bg-slate-300"
                    }`}
                  >
                    <div
                      className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${
                        distanceEstimation ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>

                {/* Metrics Toggle */}
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-slate-600" />
                    <span className="text-sm font-medium text-slate-700">
                      Show Metrics
                    </span>
                  </div>
                  <button
                    onClick={() => setShowMetrics(!showMetrics)}
                    className={`relative w-11 h-6 rounded-full transition-colors ${
                      showMetrics ? "bg-blue-600" : "bg-slate-300"
                    }`}
                  >
                    <div
                      className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${
                        showMetrics ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>

                {/* Class Filters */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
                      <Layers className="w-4 h-4 text-slate-600" />
                      Class Filters
                    </label>
                    {selectedClasses.length > 0 && (
                      <button
                        onClick={() => setSelectedClasses([])}
                        className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                      >
                        Clear All
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                    {popularClasses.map((cls) => (
                      <button
                        key={cls}
                        onClick={() => toggleClassFilter(cls)}
                        className={`px-3 py-2 rounded-lg text-xs font-medium transition-all text-left ${
                          selectedClasses.includes(cls)
                            ? "bg-blue-600 text-white shadow-sm"
                            : "bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="capitalize">{cls}</span>
                          {selectedClasses.includes(cls) && (
                            <CheckCircle className="w-3 h-3" />
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Performance Stats */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-md p-4">
              <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-600" />
                Performance Metrics
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-3 rounded-lg border border-green-200">
                  <div className="text-xs text-green-700 font-medium mb-1">
                    Frame Rate
                  </div>
                  <div className="text-2xl font-bold text-green-600">{fps}</div>
                  <div className="text-xs text-green-600">FPS</div>
                </div>
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-3 rounded-lg border border-blue-200">
                  <div className="text-xs text-blue-700 font-medium mb-1">
                    Processing
                  </div>
                  <div className="text-2xl font-bold text-blue-600">
                    {processingTime}
                  </div>
                  <div className="text-xs text-blue-600">milliseconds</div>
                </div>
                <div className="bg-gradient-to-br from-purple-50 to-violet-50 p-3 rounded-lg border border-purple-200">
                  <div className="text-xs text-purple-700 font-medium mb-1">
                    Total Objects
                  </div>
                  <div className="text-2xl font-bold text-purple-600">
                    {totalDetections}
                  </div>
                  <div className="text-xs text-purple-600">detected</div>
                </div>
                <div className="bg-gradient-to-br from-orange-50 to-amber-50 p-3 rounded-lg border border-orange-200">
                  <div className="text-xs text-orange-700 font-medium mb-1">
                    Avg Confidence
                  </div>
                  <div className="text-2xl font-bold text-orange-600">
                    {sessionStats.avgConfidence
                      ? (sessionStats.avgConfidence * 100).toFixed(0)
                      : 0}
                  </div>
                  <div className="text-xs text-orange-600">percent</div>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600">Model Version</span>
                  <span className="font-mono font-semibold text-blue-600">
                    YOLOv8x
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs mt-2">
                  <span className="text-slate-600">Dataset Size</span>
                  <span className="font-mono font-semibold text-indigo-600">
                    {Object.keys(availableClasses).length || 80} Classes
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs mt-2">
                  <span className="text-slate-600">Max Detections</span>
                  <span className="font-mono font-semibold text-purple-600">
                    {sessionStats.maxDetections}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default YOLOv8ProDetectionApp;
