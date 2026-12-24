# Moved to khora (2026-12-24)

The sound senses (`wav.js`, `fft.js`, `window.js`, `chroma.js`, `timbre.js`, `moments.js`, `reading.js`, `reduce.js`, `material.js`,
`overtones.js`, and a copy of `resample.js`) are now khora's: `senses/audio/`. Nothing in this repo imported them except the legacy
engine's `perceiver/audio/reading.js`, which took `resample.js`; that one file moved into the legacy engine's own folder
(`legacy-ported/packages/engine/perceiver/audio/resample.js`).
