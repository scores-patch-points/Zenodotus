# Moved to khora (2026-12-24)

`midi.js` (Standard MIDI File bytes to addressed note events, and back) is now khora's: `senses/midi/midi.js`, with its test and a
public-domain fixture. Owner: the music work goes to Khôra, who is sensory experience only.

`adapters/build/music-medium.js` no longer imports it: pass `midi: { parseMidi, writeMidi }` to `makeMusicMedium`.
