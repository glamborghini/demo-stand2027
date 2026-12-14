import { createElement } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { GradientShimmer } from 'alchemy/src/components/GradientShimmer/GradientShimmer.tsx';
import { ALFY_SHIMMER_DEFAULTS } from 'alchemy/src/components/GradientShimmer/GradientShimmer.motion.ts';

export function mountThinkingLabel(host, text) {
  const component = createRoot(host);
  flushSync(() => component.render(createElement(GradientShimmer, {
    ...ALFY_SHIMMER_DEFAULTS, text, textStyle: 'body', baseColor: 'inherit',
  })));
  return () => component.unmount();
}
