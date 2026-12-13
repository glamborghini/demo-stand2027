import { createPrivacyEyes } from './privacy-eyes.mjs';
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { AIAssistant } from 'alchemy/src/components/AIAssistant/AIAssistant.tsx';
import { AI_ASSISTANT_DEFAULTS } from 'alchemy/src/components/AIAssistant/AIAssistant.motion.ts';
import { lottie } from 'alchemy/src/lib/lottie.ts';
import openingEyes from 'alchemy/assets/components/ai-assistant/Logo-to-Idle.json';
import setupEyes from '../../media/mmb/intro/alfie-setup-eyes.json';

export function mountIntroCharacter(rig) {
  const component = createRoot(rig.querySelector('.mmb-character'));
  const neutral = { ...AI_ASSISTANT_DEFAULTS, idleAmount: 0, blinkInterval: Infinity };
  const state = { logo: false, mode: 'idle', target: null, reaction: null, settings: neutral };
  function render() {
    component.render(createElement(AIAssistant, {
      background: 'main', ...state,
    }));
  }
  flushSync(render);
  const privacy = createPrivacyEyes(rig);
  const openingHost = document.createElement('div');
  openingHost.className = 'mmb-opening-eyes';
  openingHost.hidden = true;
  rig.append(openingHost);
  const opening = lottie.loadAnimation({
    container: openingHost, renderer: 'svg', animationData: structuredClone(openingEyes),
    autoplay: false, loop: false, rendererSettings: { viewBoxSize: '280 280 560 560', focusable: false },
  });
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
      state.settings = neutral;
      render();
    },
    showSetupEyes(progress) {
      wink.goToAndStop(progress * (wink.totalFrames - 1), true);
      winkHost.hidden = false;
    },
    showOpeningEyes(progress) {
      if (!opening.isLoaded) return;
      opening.goToAndStop(progress * (opening.totalFrames - 1), true);
      openingHost.hidden = false;
      delete rig.dataset.introLogo;
    },
    revealEyes() {
      openingHost.hidden = true;
      delete rig.dataset.introLogo;
      state.settings = AI_ASSISTANT_DEFAULTS;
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
      opening.destroy();
      openingHost.remove();
      wink.destroy();
      winkHost.remove();
      privacy.destroy();
      component.unmount();
    },
  };
}
