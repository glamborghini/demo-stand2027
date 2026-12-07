import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useTransform, type MotionStyle, type MotionValue } from 'motion/react';
import '@alfalab/core-components-vars/colors-bluetint.css';
import '@alfalab/core-components-vars/colors-addons.css';
import '@alfalab/core-components-vars/colors-decorative.css';
import '@alfalab/core-components-vars/border-radius.css';
import '@alfalab/core-components-vars/gaps.css';
import type { Pose } from './conversation';
import { botReply } from './motion';
import { useVocMorph, type VocGeometry } from './useVocMorph';
import styles from './VocPage.module.css';

export type SceneLayout = {
  name: 'mobile' | 'desktop';
  width: number;
  height: number;
  closed: VocGeometry;
  open(step: number): VocGeometry;
  footerHeights: readonly number[];
};

type SceneContentProps = ReturnType<typeof useVocMorph> & {
  open: boolean;
  reducedMotion: boolean;
  footerInset: MotionValue<string>;
  replyStyle?: MotionStyle;
};

const outgoingPanelGrowth = 72;

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(preference.matches);
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);
  return reduced;
}

export function VocScene({ layout, pose, children }: {
  layout: SceneLayout;
  pose: Pose;
  children: (props: SceneContentProps) => ReactNode;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const { width } = layout;
  const [{ scale, height }, setStageSize] = useState({ scale: 1, height: layout.height });
  const reducedMotion = useReducedMotion();
  const open = pose.step !== 0;
  const outgoing = pose.phase === 'send-rating' || pose.phase === 'wait-rating'
    || pose.phase === 'send-comment' || pose.phase === 'wait-comment';
  const revealingBotReply = (pose.step === 2 || pose.step === 4) && pose.phase === 'rest';
  const visibleStep = pose.phase === 'rating' ? 1 : pose.step;

  const geometryStep = outgoing ? visibleStep - 1 : visibleStep;
  const baseTarget = open ? layout.open(geometryStep) : layout.closed;
  const desiredHeight = baseTarget.height + (outgoing ? outgoingPanelGrowth : 0);
  const availableHeight = Math.max(1, height - baseTarget.bottom - 8);
  const target = open ? { ...baseTarget, height: Math.min(desiredHeight, availableHeight) } : baseTarget;
  const targetFooterHeight = layout.footerHeights[geometryStep];
  const transition = outgoing ? 'send' : revealingBotReply ? 'reply' : 'opening';
  const morph = useVocMorph(layout.closed, target, targetFooterHeight, open, reducedMotion || !pose.animate, transition);
  const footerInset = useTransform(morph.footerHeight, value => `${value}px`);
  const replyOffset = useTransform(morph.botReplyProgress, [0, 1], [botReply.offsetY, 0]);
  const replyFilter = useTransform(morph.botReplyProgress, value => `blur(${botReply.blur * (1 - value)}px)`);
  const replyStyle = revealingBotReply && pose.animate && !reducedMotion
    ? { opacity: morph.botReplyProgress, y: replyOffset, filter: replyFilter }
    : undefined;

  useLayoutEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const resize = () => {
      const { width: renderedWidth, height: renderedHeight } = element.getBoundingClientRect();
      if (!renderedWidth || !renderedHeight) return;
      const scale = renderedWidth / width;
      const height = renderedHeight / scale;
      setStageSize(previous => previous.scale === scale && previous.height === height ? previous : { scale, height });
    };
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    resize();
    return () => observer.disconnect();
  }, [width]);

  return <div ref={viewport} className={styles.viewport} data-voc-layout={layout.name}>
    <div className={styles.stage} data-voc-stage data-voc-step={visibleStep} data-voc-phase={pose.phase}
      data-voc-compact={layout.name === 'mobile' && open && desiredHeight > availableHeight ? '' : undefined} style={{
      '--voc-stage-scale': scale,
      '--voc-stage-width': `${width}px`,
      '--voc-stage-height': `${height}px`,
    } as CSSProperties}>
      {children({ ...morph, open, reducedMotion, footerInset, replyStyle })}
    </div>
  </div>;
}
