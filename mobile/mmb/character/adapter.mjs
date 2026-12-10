import { createPrivacyEyes } from './privacy-eyes.mjs';
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { AIAssistant } from 'alchemy/src/components/AIAssistant/AIAssistant.tsx';
import { AI_ASSISTANT_DEFAULTS } from 'alchemy/src/components/AIAssistant/AIAssistant.motion.ts';
import { lottie } from 'alchemy/src/lib/lottie.ts';
import setupEyes from '../../media/mmb/intro/alfie-setup-eyes.json';

export function mountIntroCharacter(rig) {
  const component = createRoot(rig.querySelector('.mmb-character'));
  const state = { logo: true, mode: 'idle', target: null, reaction: null, settings: AI_ASSISTANT_DEFAULTS };
  function render() {
    component.render(createElement(AIAssistant, {
      background: 'main', ...state,
    }));
  }
  flushSync(render);
  const privacy = createPrivacyEyes(rig);
  const winkHost = document.createElement('div');
  winkHost.className = 'mmb-wink-eyes';
  winkHost.hidden = true;
  rig.append(winkHost);
  const wink = lottie.loadAnimation({
    container: winkHost, renderer: 'svg', animationData: structuredClone(setupEyes),
    autoplay: false, loop: false, rendererSettings: { focusable: false },
  });
  return {
    prepareSetup() {
      // Let the gaze spring settle during the flight into the centered Lottie pose.
      state.mode = 'idle';
      state.target = null;
      state.settings = { ...AI_ASSISTANT_DEFAULTS, idleAmount: 0, blinkInterval: Infinity };
      render();
    },
    showSetupEyes(progress) {
      wink.goToAndStop(progress * (wink.totalFrames - 1), true);
      winkHost.hidden = false;
    },
    revealEyes() {
      delete rig.dataset.introLogo;
      state.logo = false;
      render();
    },
    closeForInput(at) {
      privacy.close(at);
      state.mode = 'idle';
      state.target = null;
      render();
    },
    updatePrivacyEyes: privacy.update,
    returnToLogo() {
      winkHost.hidden = true;
      state.logo = true;
      render();
    },
    lookAt(target) {
      state.mode = target ? 'target' : 'idle';
      state.target = target;
      render();
    },
    agree(id, at) {
      privacy.confirm(at);
      state.reaction = { type: 'agree', id };
      render();
    },
    destroy() {
      wink.destroy();
      winkHost.remove();
      privacy.destroy();
      component.unmount();
    },
  };
}
