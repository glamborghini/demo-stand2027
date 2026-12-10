import { createPrivacyEyes } from './privacy-eyes.mjs';
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { AIAssistant } from 'alchemy/src/components/AIAssistant/AIAssistant.tsx';
import { AI_ASSISTANT_DEFAULTS } from 'alchemy/src/components/AIAssistant/AIAssistant.motion.ts';
import { lottie } from 'alchemy/src/lib/lottie.ts';
import bankMorph from '../../media/mmb/intro/alfa-to-ai.json';

// The bank mark hands off to Alchemy's existing logo pose. The component owns
// both the subsequent logo-to-eyes transition and the projected, blinking face.
export function mountIntroCharacter(rig) {
  const component = createRoot(rig.querySelector('.mmb-character'));
  const overlay = rig.querySelector('.mmb-bank-morph');
  const bank = lottie.loadAnimation({
    container: overlay,
    renderer: 'svg',
    animationData: structuredClone(bankMorph),
    autoplay: false,
    loop: false,
    rendererSettings: { focusable: false },
  });
  const transitionMs = 1000 * (bankMorph.op - bankMorph.ip) / bankMorph.fr;
  const logoScale = overlay.animate([{ transform: 'scale(.75)' }, { transform: 'scale(1)' }], {
    duration: transitionMs, easing: 'ease-in-out', fill: 'both',
  });
  logoScale.pause();
  logoScale.currentTime = 0;
  const state = { logo: true, mode: 'idle', target: null, reaction: null };
  function render() {
    component.render(createElement(AIAssistant, {
      background: 'main', settings: AI_ASSISTANT_DEFAULTS, ...state,
    }));
  }
  flushSync(render);
  const privacy = createPrivacyEyes(rig);
  return {
    showBankFrame(frame) {
      const last = bankMorph.op - 1;
      const progress = Math.max(0, Math.min(1, (frame - bankMorph.ip) / (last - bankMorph.ip)));
      logoScale.currentTime = progress * transitionMs;
      bank.goToAndStop(Math.min(last, frame), true);
    },
    revealEyes() {
      rig.removeAttribute('data-bank');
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
      privacy.destroy();
      logoScale.cancel();
      bank.destroy();
      component.unmount();
    },
  };
}
