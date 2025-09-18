# Vibe: Interactive Hand Gesture Drumkit

Vibe is an innovative web-based drum kit that allows users to play drum sounds using hand gestures captured through their webcam. This interactive music application combines computer vision with web audio to create a unique drumming experience.

## Features

- **Hand Gesture Detection**: Play drums using hand movements captured by your webcam
- **Visual Feedback**: Real-time visual feedback with animated drum pads
- **Metronome**: Built-in adjustable metronome to help you keep tempo
- **Recording Capability**: Record your drum sessions and play them back
- **Interactive UI**: User-friendly interface with responsive controls
- **Multi-touch Support**: Play multiple drums simultaneously with different fingers

## Technologies Used

- **React**: UI framework
- **TypeScript**: For type-safe code
- **Web Audio API**: For playing and processing audio
- **TensorFlow.js**: For hand tracking and gesture recognition
- **Vite**: Fast build tool and development server
- **CSS3**: Custom animations and styling

## Getting Started

### Prerequisites

- Node.js (v14 or newer)
- A modern browser that supports WebRTC (for webcam access)
- A webcam

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/wesbos/finger-drums.git
   cd finger-drums
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Open your browser and navigate to `http://localhost:5173`

## Usage

1. Allow camera access when prompted by the browser
2. Position your hand in front of the camera
3. Use your fingertips to touch the virtual drum pads
4. Adjust the metronome tempo if desired
5. Use the recording controls to capture and playback your performances

## Controls

- **Drum Pads**: Tap with fingertips to play sounds
- **Metronome**: Toggle on/off and adjust tempo with slider
- **Record Button**: Start recording your session
- **Stop Button**: Stop the current recording or playback
- **Play Button**: Play back your recorded session

## Project Structure

```
src/
├── components/
│   ├── DrumKit.tsx      # Main drum kit component
│   └── HandTracker.tsx  # Hand detection component
├── sounds/              # Audio files for drum sounds
└── styles/
    └── DrumKit.css      # Styling for the drum kit
```

## Customization

You can customize the drum kit by:

- Adding new sounds in the `src/sounds` directory
- Adjusting drum pad positions in the `DrumKit.tsx` file
- Modifying the visual appearance in `DrumKit.css`

## Future Enhancements

- Multiple sound kits
- Beat pattern programming
- Collaborative jamming with WebRTC
- Export recordings as audio files
- Custom gesture mapping

## Troubleshooting

- **Camera not working**: Ensure you've granted camera permissions in your browser
- **Performance issues**: Try using a device with better processing power or reduce the video resolution
- **Sound delay**: Close other applications using audio to reduce latency

## Credits

This project was created with GitHub Copilot, leveraging its code generation capabilities to build an interactive music application.

- Sound samples from [source]
- Inspiration from [source]

## License

This project is licensed under the MIT License - see the LICENSE file for details.

---

Made with ❤️ and GitHub Copilot
