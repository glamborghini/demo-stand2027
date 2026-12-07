import type { CSSProperties } from 'react';
import { motion, useTransform, type MotionStyle, type MotionValue } from 'motion/react';
import { LiquidGradient } from './vendor/LiquidGradient';
import { shader } from './motion';
import styles from './VocShader.module.css';

export function VocShader({ active, geometry, footerHeight, opacity }: {
  active: boolean;
  geometry: { left: MotionValue<number>; bottom: MotionValue<number>; height: MotionValue<number> };
  footerHeight: MotionValue<number>;
  opacity: MotionValue<number>;
}) {
  const bottom = useTransform(() => `${Math.max(4, Math.min(footerHeight.get() + 4, geometry.height.get() - 4))}px`);
  const frameLeft = useTransform(geometry.left, value => `${value}px`);
  const backdropTop = useTransform(() => `calc(${geometry.height.get()}px + ${geometry.bottom.get()}px - var(--voc-stage-height) - 4px)`);
  const windowStyle = { top: '4px', right: '4px', bottom, '--voc-panel-left': '4px', '--voc-frame-left': frameLeft, opacity } as MotionStyle;

  return <motion.div className={styles.window} style={windowStyle} aria-hidden="true" data-voc-panel>
    <motion.div className={styles.backdrop} style={{ top: backdropTop }}>
      <div className={styles.mask} data-voc-shader style={{
        width: shader.width,
        opacity: shader.opacity,
        '--voc-shader-softness': shader.softness,
      } as CSSProperties}>
        <LiquidGradient mode={shader.mode} colors={shader.colors} amplitude={shader.amplitude}
          scale={shader.scale} seed={shader.seed} speed={active ? shader.speed : 0}
          grainIntensity={shader.grainIntensity} grainContrast={shader.grainContrast} />
      </div>
    </motion.div>
  </motion.div>;
}
