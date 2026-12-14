const track = new URL('./media/first-login.m4a', import.meta.url);
const fadeSeconds = 2;
let audio;
let context;
let gain;
let phase = 'idle';
let fadeTimer;

export function prepareMusic() {
  // Safari needs both the media element and its audio context unlocked by a tap.
  if (!audio) {
    if (!window.AudioContext) return;
    try {
      context = new AudioContext();
      gain = context.createGain();
      gain.gain.value = 0;
      const element = new Audio(track.href);
      context.createMediaElementSource(element).connect(gain).connect(context.destination);
      audio = element;
    } catch (error) {
      console.warn('Unable to prepare first-login music', error);
      if (context) void context.close().catch(() => {});
      return;
    }
  }
  void context.resume().catch(error => console.warn('Unable to resume first-login music', error));
  if (phase !== 'idle' || !audio.paused) return;
  void audio.play().then(() => {
    if (phase === 'idle') audio.pause();
  }).catch(reportPlaybackError);
}

function reportPlaybackError(error) {
  // A new navigation can stop a pending play() request.
  if (error.name !== 'AbortError') console.warn('Unable to play first-login music', error);
}

export function startMusic() {
  if (!audio) return;
  stopMusic();
  phase = 'playing';
  audio.currentTime = 0;
  gain.gain.setValueAtTime(1, context.currentTime);
  void audio.play().catch(reportPlaybackError);
}

export function fadeMusic() {
  if (phase !== 'playing') return;
  phase = 'fading';
  const now = context.currentTime;
  gain.gain.setValueAtTime(1, now);
  gain.gain.linearRampToValueAtTime(0, now + fadeSeconds);
  fadeTimer = setTimeout(stopMusic, fadeSeconds * 1000);
}

export function stopMusic() {
  clearTimeout(fadeTimer);
  phase = 'idle';
  if (!audio) return;
  gain.gain.cancelScheduledValues(context.currentTime);
  gain.gain.setValueAtTime(0, context.currentTime);
  audio.pause();
}
