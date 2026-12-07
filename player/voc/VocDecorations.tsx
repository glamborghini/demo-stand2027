import type { CSSProperties } from 'react';
import { VOC_DECORATION_CSS_VARIABLES } from './VocDecorations.motion';
import { VocHalftoneCanvas } from './VocHalftoneCanvas';
import halftoneData from './assets/decorations/halftone-dots.json';
import ambientWash from './assets/decorations/notif-ambient-wash.svg';
import styles from './VocDecorations.module.css';

interface VocDecorationsProps {
  reducedMotion: boolean;
  paused?: boolean;
}

const { centerX } = halftoneData;

export function VocDecorations({ reducedMotion, paused = false }: VocDecorationsProps) {
  return <div style={VOC_DECORATION_CSS_VARIABLES} className={styles.decorations} aria-hidden="true" data-reduced={reducedMotion || undefined} data-paused={paused || undefined}>
    <div className={styles.glow}>
      <div className={styles.glow__frame}>
        <div className={styles.glow__wash}><img src={ambientWash} alt="" /></div>
        <div className={styles.glow__blobs}><div className={styles.glow__rig}>
          <div className={styles.glow__large}><i /></div>
          <div className={styles.glow__mini}>
            <div className={styles.glow__a}><i /></div><div className={styles.glow__b}><i /></div><div className={styles.glow__c}><i /></div>
          </div>
        </div></div>
      </div>
    </div>
    <div className={styles.halftone} style={{ '--halftone-center-x': `${centerX}px` } as CSSProperties}>
      <VocHalftoneCanvas paused={paused} reducedMotion={reducedMotion} />
    </div>
  </div>;
}
