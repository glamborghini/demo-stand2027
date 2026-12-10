import { createEyeContours, projectEye } from 'alchemy/src/components/AIAssistant/AIAssistant.geometry.ts';

// The field gesture uses Alchemy's closed-eye contour and sphere projection.
// The closing and turning phases are separate so the assistant never watches
// a secret appear. The demo clock drives the gesture.
const closeTime = .16;
const turnTime = .36;
const releaseTime = .15;
const radians = degrees => degrees * Math.PI / 180;
const privatePose = { yaw: radians(-24), pitch: radians(-28), blink: 1 };
const neutral = { yaw: 0, pitch: 0, blink: 0 };
function ease(progress) {
  const x = Math.max(0, Math.min(1, progress));
  return x * x * (3 - 2 * x);
}
const mix = (a, b, t) => a + (b - a) * t;

export function createPrivacyEyes(rig) {
  const contours = createEyeContours();
  const host = document.createElement('div');
  host.className = 'mmb-privacy-eyes';
  host.setAttribute('aria-hidden', 'true');
  host.innerHTML = '<svg viewBox="0 0 200 200" fill="white"><path/><path/></svg>';
  rig.append(host);
  const privacy = host.firstElementChild;
  const paths = Array.from(privacy.children);
  host.hidden = true;
  let state = null;
  let lastPose = null;

  function hide() {
    host.hidden = true;
    delete rig.dataset.privateEyes;
    lastPose = state = null;
  }
  function paint(pose) {
    if (lastPose && lastPose.yaw === pose.yaw && lastPose.pitch === pose.pitch && lastPose.blink === pose.blink) return;
    paths.forEach((path, i) => path.setAttribute('d', projectEye(contours[i], pose.yaw, pose.pitch, pose.blink, i)));
    lastPose = pose;
  }

  return {
    close(at) {
      const current = rig.querySelector('.mmb-character [data-background]')?.dataset || {};
      state = { kind: 'close', at, from: {
        yaw: Number(current.yaw ?? 0), pitch: Number(current.pitch ?? 0), blink: Number(current.blink ?? 0),
      }};
      lastPose = null;
      rig.dataset.privateEyes = '';
      host.hidden = false;
    },
    confirm(at) {
      if (state?.kind === 'close') state = { kind: 'release', at, from: lastPose ?? privatePose };
    },
    update(now, reduced) {
      if (!state) return;
      const elapsed = Math.max(0, now - state.at);
      if (state.kind === 'release') {
        if (reduced || elapsed >= releaseTime) return hide();
        const t = ease(elapsed / releaseTime);
        paint({ yaw: mix(state.from.yaw, neutral.yaw, t), pitch: mix(state.from.pitch, neutral.pitch, t), blink: mix(state.from.blink, 0, t) });
        return;
      }
      if (reduced || elapsed >= closeTime + turnTime) return paint(privatePose);
      const closing = ease(elapsed / closeTime);
      const turning = ease((elapsed - closeTime) / turnTime);
      paint({
        yaw: mix(state.from.yaw, privatePose.yaw, turning),
        pitch: mix(state.from.pitch, privatePose.pitch, turning),
        blink: mix(state.from.blink, 1, closing),
      });
    },
    destroy() {
      hide();
      host.remove();
    },
  };
}
