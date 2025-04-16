import React, { useRef, useEffect, useState } from 'react';
import { Hands, Results, HAND_CONNECTIONS } from '@mediapipe/hands';
import { drawConnectors, drawLandmarks } from '@mediapipe/drawing_utils';

interface HandTrackerProps {
  onFingerCountChange: (count: number) => void;
  onHandLandmarksUpdate: (landmarks: any[] | null) => void; // New prop for landmarks
}

interface DeviceInfo {
  deviceId: string;
  label: string;
}

const HandTracker: React.FC<HandTrackerProps> = ({ onFingerCountChange, onHandLandmarksUpdate }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [cameras, setCameras] = useState<DeviceInfo[]>([]);
  const [selectedCamera, setSelectedCamera] = useState<string>('');
  const streamRef = useRef<MediaStream | null>(null);
  const animationRef = useRef<number | null>(null);
  const handsRef = useRef<Hands | null>(null);

  // Get available cameras
  useEffect(() => {
    async function getCameras() {
      try {
        // First request camera permissions to ensure labels are available
        await navigator.mediaDevices.getUserMedia({ video: true });

        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = devices
          .filter(device => device.kind === 'videoinput')
          .map(device => ({
            deviceId: device.deviceId,
            label: device.label || `Camera ${devices.indexOf(device) + 1}`
          }));

        setCameras(videoDevices);

        // Select the first camera by default if available
        if (videoDevices.length > 0 && !selectedCamera) {
          setSelectedCamera(videoDevices[0].deviceId);
        }
      } catch (err) {
        console.error('Error getting camera devices:', err);
        setError('Failed to enumerate video devices. Please ensure you have granted camera permissions.');
      }
    }

    getCameras();
  }, []);

  // Calculate the number of fingers that are up
  const countFingers = (landmarks: any[]): number => {
    if (!landmarks || landmarks.length === 0) return 0;

    // Get the hand landmarks
    const hand = landmarks[0];

    // Thumb: Check if the tip of the thumb is right of the thumb base for right hand
    // or left of the thumb base for left hand
    const thumbIsOpen = hand[4].x > hand[3].x;

    // For the 4 fingers, check if the tip of the finger is higher than the pip joint
    // Higher y value means lower position on the image
    const indexIsOpen = hand[8].y < hand[6].y;
    const middleIsOpen = hand[12].y < hand[10].y;
    const ringIsOpen = hand[16].y < hand[14].y;
    const pinkyIsOpen = hand[20].y < hand[18].y;

    // Count the number of open fingers
    let count = 0;
    if (thumbIsOpen) count++;
    if (indexIsOpen) count++;
    if (middleIsOpen) count++;
    if (ringIsOpen) count++;
    if (pinkyIsOpen) count++;

    return count;
  };

  // Process video frame and detect hands
  const processFrame = async () => {
    if (!videoRef.current || !canvasRef.current || !handsRef.current) return;

    const video = videoRef.current;
    const hands = handsRef.current;

    // Only process if video is playing
    if (video.readyState === 4) {
      await hands.send({ image: video });
    }

    // Continue processing frames
    animationRef.current = requestAnimationFrame(processFrame);
  };

  // Initialize camera and hand tracking
  const initializeCamera = async (deviceId: string) => {
    if (!videoRef.current || !canvasRef.current) return;

    setLoading(true);
    setError(null);

    // Clean up previous resources
    cleanupCamera();

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    if (!context) return;

    // Initialize MediaPipe Hands solution
    const hands = new Hands({
      locateFile: (file) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
      }
    });

    hands.setOptions({
      maxNumHands: 2,
      modelComplexity: 1,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5
    });

    // Set up the onResults callback
    hands.onResults((results: Results) => {
      context.save();

      // Clear the canvas
      context.clearRect(0, 0, canvas.width, canvas.height);

      // Draw hand landmarks and connections
      if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        for (const landmarks of results.multiHandLandmarks) {
          drawConnectors(context, landmarks, HAND_CONNECTIONS, { color: '#00FF00', lineWidth: 5 });
          drawLandmarks(context, landmarks, { color: '#FF0000', lineWidth: 2 });
        }

        // Count fingers and update state
        const fingerCount = countFingers(results.multiHandLandmarks);
        onFingerCountChange(fingerCount);

        // Pass hand landmarks to parent component
        onHandLandmarksUpdate(results.multiHandLandmarks);
      } else {
        // If no hands detected, set count to 0 and landmarks to null
        onFingerCountChange(0);
        onHandLandmarksUpdate(null);
      }

      context.restore();
    });

    // Store the hands instance in the ref
    handsRef.current = hands;

    try {
      // Access the camera using getUserMedia API
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          deviceId: deviceId ? { exact: deviceId } : undefined,
          width: { ideal: 640 },
          height: { ideal: 480 }
        }
      });

      // Store the stream for cleanup
      streamRef.current = stream;

      // Connect the stream to the video element
      video.srcObject = stream;
      await video.play();

      // Set canvas dimensions once video is playing
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      // Start processing frames
      animationRef.current = requestAnimationFrame(processFrame);

      setLoading(false);
    } catch (err) {
      console.error('Error starting camera:', err);
      setError('Failed to access the webcam. Please ensure you have granted camera permissions.');
      setLoading(false);
    }
  };

  // Clean up camera resources
  const cleanupCamera = () => {
    // Stop animation frame
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }

    // Stop all tracks in the stream
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    // Close hands instance
    if (handsRef.current) {
      handsRef.current.close();
    }

    // Clear video source
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  // Handle camera change
  const handleCameraChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const newDeviceId = event.target.value;
    setSelectedCamera(newDeviceId);
  };

  // Initialize camera when selected camera changes
  useEffect(() => {
    if (selectedCamera) {
      initializeCamera(selectedCamera);
    }

    // Clean up when component unmounts or camera changes
    return cleanupCamera;
  }, [selectedCamera]);

  return (
    <div className="hand-tracker">
      <div className="camera-select-container">
        <label htmlFor="camera-select">Select Camera: </label>
        <select
          id="camera-select"
          value={selectedCamera}
          onChange={handleCameraChange}
          disabled={loading || cameras.length === 0}
        >
          {cameras.length === 0 && <option value="">No cameras found</option>}
          {cameras.map(camera => (
            <option key={camera.deviceId} value={camera.deviceId}>
              {camera.label}
            </option>
          ))}
        </select>
      </div>
      <div className="video-container">
        {loading && <div className="loading">Loading camera...</div>}
        {error && <div className="error">{error}</div>}
        <video ref={videoRef} className="video-feed" playsInline></video>
        <canvas ref={canvasRef} className="canvas-overlay"></canvas>
      </div>
    </div>
  );
};

export default HandTracker;
