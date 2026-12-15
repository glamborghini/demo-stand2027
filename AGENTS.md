# Mobile demo playback

- Always play the complete MMB and KSB animations with their authored timing. Do not skip, shorten, freeze or replace animations based on Reduce Motion, low power mode or data saving preferences.
- Apply this rule to scripts, styles, media and bundled components. Keep explicit playback cancellation, background pauses and fallbacks for unavailable media. Do not override browser APIs or device settings.
- Run `npm test` and `npm run build` after playback changes. Check the same scene with Reduce Motion on and off, including intermediate frames and replay.
