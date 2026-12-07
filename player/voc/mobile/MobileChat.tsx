import type { ReactNode } from 'react';
import { motion, type MotionStyle } from 'motion/react';
import assistant from './assets/assistant.svg';
import expand from './assets/expand.svg';
import expandGlow from './assets/expand-glow.svg';

export function MobileChat({ geometry, children }: { geometry: MotionStyle; children: ReactNode }) {
  return <motion.section style={geometry} data-voc-surface data-voc-glass data-voc-open="true" aria-label="Опрос VoC">
    <header data-voc-chrome aria-hidden="true">
      <img src={assistant} data-voc-chrome-assistant width="41" height="41" alt="" />
      <span data-voc-chrome-expand>
        <img src={expandGlow} width="91.8" height="91.8" alt="" />
        <img src={expand} width="18" height="18" alt="" />
      </span>
    </header>
    {children}
  </motion.section>;
}
