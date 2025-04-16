import React, { useRef, useEffect, useState } from 'react';
import '../styles/DrumKit.css';
// Import sound files directly
import kickSound from '../sounds/kick.wav';
import snareSound from '../sounds/snare.wav';
import hihatSound from '../sounds/hihat.wav';
import tomSound from '../sounds/tom.wav';
import boomSound from '../sounds/boom.wav';
import clapSound from '../sounds/clap.wav';
import openhatSound from '../sounds/openhat.wav';
import rideSound from '../sounds/ride.wav';
import tinkSound from '../sounds/tink.wav';

interface DrumProps {
  handLandmarks: any[] | null;
}

interface DrumPad {
  id: string;
  name: string;
  color: string;
  sound: string;
  position: { x: number; y: number; };
  radius: number;
  active: boolean;
}

interface DrumHit {
  padId: string;
  sound: string;
  timestamp: number;
}

const DrumKit: React.FC<DrumProps> = ({ handLandmarks }) => {
  const drumContainerRef = useRef<HTMLDivElement>(null);
  const [drumPads, setDrumPads] = useState<DrumPad[]>([
    { id: 'kick', name: 'Kick', color: 'rgba(255, 82, 82, 0.7)', sound: 'kick', position: { x: 50, y: 70 }, radius: 60, active: false },
    { id: 'snare', name: 'Snare', color: 'rgba(255, 177, 66, 0.7)', sound: 'snare', position: { x: 70, y: 30 }, radius: 50, active: false },
    { id: 'hihat', name: 'Hi-Hat', color: 'rgba(52, 172, 224, 0.7)', sound: 'hihat', position: { x: 30, y: 30 }, radius: 45, active: false },
    { id: 'tom', name: 'Tom', color: 'rgba(51, 217, 178, 0.7)', sound: 'tom', position: { x: 75, y: 55 }, radius: 55, active: false },
    { id: 'boom', name: 'Boom', color: 'rgba(112, 111, 211, 0.7)', sound: 'boom', position: { x: 25, y: 55 }, radius: 55, active: false },
  ]);

  // Audio elements refs
  const audioRefs = useRef<{[key: string]: HTMLAudioElement}>({});
  const activeIndexesRef = useRef<Set<number>>(new Set());
  // AudioContext for metronome
  const metronomeAudioContextRef = useRef<AudioContext | null>(null);

  // Metronome state
  const [metronomeActive, setMetronomeActive] = useState<boolean>(false);
  const [metronomeTempo, setMetronomeTempo] = useState<number>(100); // Default BPM
  const metronomeIntervalRef = useRef<number | null>(null);
  const lastBeatTimeRef = useRef<number>(0);

  // Recording state
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordedBeats, setRecordedBeats] = useState<DrumHit[]>([]);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const recordStartTimeRef = useRef<number>(0);
  const playbackStartTimeRef = useRef<number>(0);
  const playbackTimeoutsRef = useRef<number[]>([]);

  // Initialize audio elements
  useEffect(() => {
    // Map of sound names to their file paths
    const soundFiles: {[key: string]: string} = {
      'kick': kickSound,
      'snare': snareSound,
      'hihat': hihatSound,
      'tom': tomSound,
      'boom': boomSound,
      'clap': clapSound,
      'openhat': openhatSound,
      'ride': rideSound,
      'tink': tinkSound
    };

    // Create Audio elements for each sound
    Object.entries(soundFiles).forEach(([soundName, soundPath]) => {
      const audio = new Audio(soundPath);
      audio.preload = 'auto';
      audioRefs.current[soundName] = audio;

      // Optional: log when sounds are loaded
      audio.oncanplaythrough = () => console.log(`${soundName} loaded and ready to play`);
      audio.onerror = (e) => console.error(`Error loading ${soundName}:`, e);
    });

    // Initialize AudioContext for metronome
    metronomeAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();

    // Cleanup function
    return () => {
      // Stop any playing audio
      Object.values(audioRefs.current).forEach(audio => {
        audio.pause();
        audio.currentTime = 0;
      });

      // Clean up metronome
      if (metronomeIntervalRef.current) {
        clearInterval(metronomeIntervalRef.current);
      }

      // Close AudioContext
      if (metronomeAudioContextRef.current && metronomeAudioContextRef.current.state !== 'closed') {
        metronomeAudioContextRef.current.close();
      }
    };
  }, []);

  // Start recording
  const startRecording = () => {
    setRecordedBeats([]);
    setIsRecording(true);
    recordStartTimeRef.current = Date.now();
  };

  // Stop recording
  const stopRecording = () => {
    setIsRecording(false);
  };

  // Play recorded sequence
  const playRecording = () => {
    if (recordedBeats.length === 0 || isPlaying) return;

    setIsPlaying(true);
    playbackStartTimeRef.current = Date.now();

    playbackTimeoutsRef.current.forEach(timeoutId => clearTimeout(timeoutId));
    playbackTimeoutsRef.current = [];

    recordedBeats.forEach(beat => {
      const timeout = window.setTimeout(() => {
        playSound(beat.sound);
      }, beat.timestamp);

      playbackTimeoutsRef.current.push(timeout);
    });

    if (recordedBeats.length > 0) {
      const lastBeat = recordedBeats[recordedBeats.length - 1];
      const playbackDuration = lastBeat.timestamp + 500;

      const endTimeout = window.setTimeout(() => {
        setIsPlaying(false);
      }, playbackDuration);

      playbackTimeoutsRef.current.push(endTimeout);
    }
  };

  // Stop playback
  const stopPlayback = () => {
    playbackTimeoutsRef.current.forEach(timeoutId => clearTimeout(timeoutId));
    playbackTimeoutsRef.current = [];
    setIsPlaying(false);
  };

  // Play a drum sound and record it if recording is active
  const playSound = (soundName: string, padId?: string) => {
    const audio = audioRefs.current[soundName];
    if (!audio) {
      console.warn(`Sound not loaded: ${soundName}`);
      return;
    }

    // Clone the audio element to allow overlapping sounds
    const audioClone = new Audio(audio.src);
    audioClone.volume = 1.0;

    // Play the sound
    audioClone.play().catch(err => {
      console.error(`Error playing ${soundName}:`, err);
    });

    // Record the beat if recording is active
    if (isRecording && padId) {
      const timestamp = Date.now() - recordStartTimeRef.current;
      setRecordedBeats(prev => [...prev, { padId, sound: soundName, timestamp }]);
    }
  };

  // Play metronome click sound using AudioContext
  const playMetronomeClick = () => {
    if (!metronomeAudioContextRef.current) return;

    // Make sure context is running
    if (metronomeAudioContextRef.current.state === 'suspended') {
      metronomeAudioContextRef.current.resume();
    }

    // Create oscillator for click sound
    const oscillator = metronomeAudioContextRef.current.createOscillator();
    const gainNode = metronomeAudioContextRef.current.createGain();

    // Configure oscillator
    oscillator.type = 'sine';
    oscillator.frequency.value = 800; // Higher frequency for click

    // Configure gain node for envelope
    gainNode.gain.value = 0;

    // Connect nodes
    oscillator.connect(gainNode);
    gainNode.connect(metronomeAudioContextRef.current.destination);

    // Get current time
    const now = metronomeAudioContextRef.current.currentTime;

    // Create click envelope
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.3, now + 0.001);
    gainNode.gain.linearRampToValueAtTime(0, now + 0.1);

    // Start and stop oscillator
    oscillator.start(now);
    oscillator.stop(now + 0.1);
  };

  // Toggle metronome on/off
  const toggleMetronome = () => {
    const newActiveState = !metronomeActive;
    setMetronomeActive(newActiveState);

    if (newActiveState) {
      // Activate the metronome
      // Make sure AudioContext is running
      if (metronomeAudioContextRef.current && metronomeAudioContextRef.current.state === 'suspended') {
        metronomeAudioContextRef.current.resume().catch(err =>
          console.error('Failed to resume AudioContext:', err)
        );
      }

      // Set up beat interval
      const interval = 60000 / metronomeTempo;
      lastBeatTimeRef.current = Date.now();
      playMetronomeClick(); // Play first click immediately

      metronomeIntervalRef.current = window.setInterval(() => {
        playMetronomeClick();
        lastBeatTimeRef.current = Date.now();
      }, interval);
    } else {
      // Deactivate the metronome
      if (metronomeIntervalRef.current) {
        clearInterval(metronomeIntervalRef.current);
        metronomeIntervalRef.current = null;
      }
    }
  };

  // Update metronome tempo
  const updateMetronomeTempo = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newTempo = parseInt(event.target.value);
    setMetronomeTempo(newTempo);

    // Update interval if metronome is active
    if (metronomeActive && metronomeIntervalRef.current) {
      clearInterval(metronomeIntervalRef.current);
      const interval = 60000 / newTempo;

      metronomeIntervalRef.current = window.setInterval(() => {
        playMetronomeClick();
        lastBeatTimeRef.current = Date.now();
      }, interval);
    }
  };

  // Handle user interactions to initialize audio
  useEffect(() => {
    const initializeAudio = () => {
      if (metronomeAudioContextRef.current && metronomeAudioContextRef.current.state === 'suspended') {
        metronomeAudioContextRef.current.resume().catch(err =>
          console.error('Failed to resume AudioContext:', err)
        );
      }
    };

    // Listen for user interactions that can initialize audio
    document.addEventListener('click', initializeAudio);
    document.addEventListener('touchstart', initializeAudio);

    return () => {
      document.removeEventListener('click', initializeAudio);
      document.removeEventListener('touchstart', initializeAudio);
    };
  }, []);

  // Calculate distance between two points
  const calculateDistance = (x1: number, y1: number, x2: number, y2: number): number => {
    return Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
  };

  // Handle hand tracking
  useEffect(() => {
    // Always ensure drums are visible and interactive even without hand landmarks
    if (!drumContainerRef.current) return;

    const containerRect = drumContainerRef.current.getBoundingClientRect();
    const containerWidth = containerRect.width;
    const containerHeight = containerRect.height;

    const updatedDrumPads = [...drumPads];
    const newActiveIndexes = new Set<number>();

    // Only process hand tracking if landmarks are detected
    if (handLandmarks) {
      handLandmarks.forEach((landmarks) => {
        const fingerTips = [landmarks[4], landmarks[8], landmarks[12], landmarks[16], landmarks[20]];

        fingerTips.forEach((tip) => {
          const x = (1 - tip.x) * containerWidth;
          const y = tip.y * containerHeight;

          updatedDrumPads.forEach((pad, index) => {
            const padX = (pad.position.x / 100) * containerWidth;
            const padY = (pad.position.y / 100) * containerHeight;
            const padRadius = pad.radius;

            const distance = Math.sqrt(
              Math.pow(x - padX, 2) + Math.pow(y - padY, 2)
            );

            if (distance < padRadius) {
              newActiveIndexes.add(index);

              if (!activeIndexesRef.current.has(index)) {
                playSound(pad.sound, pad.id);
                updatedDrumPads[index] = { ...pad, active: true };
              }
            }
          });
        });
      });
    }

    updatedDrumPads.forEach((pad, index) => {
      if (pad.active && !newActiveIndexes.has(index)) {
        updatedDrumPads[index] = { ...pad, active: false };
      }
    });

    setDrumPads(updatedDrumPads);
    activeIndexesRef.current = newActiveIndexes;
  }, [handLandmarks, drumPads]);

  // Clean up timeouts on unmount
  useEffect(() => {
    return () => {
      playbackTimeoutsRef.current.forEach(timeoutId => clearTimeout(timeoutId));
    };
  }, []);

  return (
    <div className="drum-kit-container" ref={drumContainerRef}>
      {drumPads.map((pad) => (
        <div
          key={pad.id}
          className={`drum-pad ${pad.active ? 'active' : ''}`}
          style={{
            backgroundColor: pad.color,
            left: `${pad.position.x}%`,
            top: `${pad.position.y}%`,
            width: `${pad.radius * 2}px`,
            height: `${pad.radius * 2}px`,
            transform: 'translate(-50%, -50%)'
          }}
        >
          <span className="drum-name">{pad.name}</span>
        </div>
      ))}

      <div className="controls-panel">
        <div className="metronome-controls">
          <button 
            className={`metronome-toggle ${metronomeActive ? 'active' : ''}`}
            onClick={toggleMetronome}
            aria-label={metronomeActive ? "Turn Metronome Off" : "Turn Metronome On"}
          >
            {metronomeActive ? '⏹ Stop' : '▶ Start'} Metronome
          </button>
          
          <div className="tempo-control">
            <label htmlFor="tempo-slider">Tempo: {metronomeTempo} BPM</label>
            <input
              id="tempo-slider"
              type="range"
              min="40"
              max="220"
              step="1"
              value={metronomeTempo}
              onChange={updateMetronomeTempo}
            />
          </div>
          
          {metronomeActive && (
            <div className={`metronome-beat ${Date.now() - lastBeatTimeRef.current < 100 ? 'active' : ''}`}></div>
          )}
        </div>

        <div className="recording-controls">
          {!isRecording && !isPlaying && recordedBeats.length === 0 && (
            <button
              className="record-button"
              onClick={startRecording}
              aria-label="Start Recording"
            >
              ⏺️ Record
            </button>
          )}

          {isRecording && (
            <button
              className="stop-button"
              onClick={stopRecording}
              aria-label="Stop Recording"
            >
              ⏹️ Stop Recording
            </button>
          )}

          {!isRecording && !isPlaying && recordedBeats.length > 0 && (
            <button
              className="play-button"
              onClick={playRecording}
              aria-label="Play Recording"
            >
              ▶️ Play
            </button>
          )}

          {isPlaying && (
            <button
              className="stop-button"
              onClick={stopPlayback}
              aria-label="Stop Playback"
            >
              ⏹️ Stop
            </button>
          )}

          {!isRecording && recordedBeats.length > 0 && (
            <div className="recording-info">
              {recordedBeats.length} beats recorded ({Math.round(recordedBeats.length > 0 ?
                (recordedBeats[recordedBeats.length - 1].timestamp / 1000) : 0)}s)
            </div>
          )}
        </div>
      </div>

      {/* Hidden audio elements that get loaded but never directly played */}
      <div style={{ display: 'none' }}>
        {Object.keys(audioRefs.current).map(sound => (
          <audio key={sound} preload="auto" src={
            sound === 'kick' ? kickSound :
            sound === 'snare' ? snareSound :
            sound === 'hihat' ? hihatSound :
            sound === 'tom' ? tomSound :
            sound === 'boom' ? boomSound :
            sound === 'clap' ? clapSound :
            sound === 'openhat' ? openhatSound :
            sound === 'ride' ? rideSound :
            sound === 'tink' ? tinkSound : ''
          } />
        ))}
      </div>
    </div>
  );
};

export default DrumKit;
