# Rain

Open `index.html` in a modern browser. The WebGL 2 scenes and audio run locally without a build step or CDN.

- Press Play or use Space with the page focused. Each scene uses the same rain and randomized thunder recordings.
- Switch between Forest lake, Cape dusk and City lights with the arrows.
- Use the sliders to mix audio. Rain also controls streak density.
- Choose a sleep timer to start playback and stop it after 15–90 minutes.
- Use the waves button to toggle motion and lightning. Reduced motion is respected on initial load.
- Use the eye button to hide controls. Click the scene or press Escape to restore them.
- Use the fullscreen button or double-click the landscape where supported.

Drag the scene to look around. Controls fade after five seconds of inactivity and return on pointer movement, touch or keyboard input. The eye button hides them until a click or Escape.

The browser may delay timer events in suspended tabs. Some mobile browsers use system volume instead of per-track volume.

`scene.js` renders geometry, animated weather and planar reflections using Three.js 0.169.0 with Reflector (bundled in vendor). Devices without WebGL 2 use static artwork from `fallback.js`. `script.js` manages controls and audio.
