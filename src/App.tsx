import React, { useState } from 'react';
import HandTracker from './components/HandTracker';
import DrumKit from './components/DrumKit';
import './App.css';

// Define our app modes
type AppMode = 'fingers' | 'drums';

const App: React.FC = () => {
  const [fingerCount, setFingerCount] = useState<number>(0);
  const [handLandmarks, setHandLandmarks] = useState<any[] | null>(null);
  const [mode, setMode] = useState<AppMode>('fingers');

  return (
    <div className="app-container">
      <div className="app-header">
        <h1>Hand Drum Studio</h1>
        <p className="app-subtitle">Interactive hand tracking instrument</p>
      </div>

      <div className="mode-toggle">
        <button
          className={`mode-button ${mode === 'fingers' ? 'active' : ''}`}
          onClick={() => setMode('fingers')}
        >
          <span className="mode-icon">👆</span>
          <span>Finger Counter</span>
        </button>
        <button
          className={`mode-button ${mode === 'drums' ? 'active' : ''}`}
          onClick={() => setMode('drums')}
        >
          <span className="mode-icon">🥁</span>
          <span>Drum Kit</span>
        </button>
      </div>

      {mode === 'fingers' && (
        <div className="counter-display">
          <h2>Fingers Up: <span className="count">{fingerCount}</span></h2>
          <div className="finger-visual">
            {[...Array(5)].map((_, i) => (
              <div key={i} className={`finger ${i < fingerCount ? 'active' : ''}`}></div>
            ))}
          </div>
        </div>
      )}

      <div className="video-and-drums-container">
        <HandTracker
          onFingerCountChange={setFingerCount}
          onHandLandmarksUpdate={setHandLandmarks}
        />

        {mode === 'drums' && handLandmarks && (
          <div className="drums-overlay">
            <DrumKit handLandmarks={handLandmarks} />
          </div>
        )}
      </div>

      <div className="instructions">
        <h3>How to use:</h3>
        {mode === 'fingers' ? (
          <>
            <p><span className="highlight">Show your hand</span> to the camera and raise or lower your fingers to count them.</p>
            <p>The app will detect and count how many fingers you're holding up in real-time.</p>
          </>
        ) : (
          <>
            <p><span className="highlight">Touch the colored drums</span> with your fingers to play different sounds.</p>
            <p><span className="highlight">Pinch</span> your thumb and index finger to activate the metronome. The tighter you pinch, the faster the beat.</p>
            <p>Use the <span className="highlight">recording controls</span> in the top right to capture and play back your performance.</p>
          </>
        )}
      </div>

      <footer className="app-footer">
        <p>Hand tracking powered by MediaPipe · Created with React & TypeScript</p>
      </footer>
    </div>
  );
};

export default App;
