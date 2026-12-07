import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { animate, motion, useMotionValue, type MotionStyle, type MotionValue } from 'motion/react';
import { stars } from './motion';
import type { Point } from './conversation';
import styles from './VocSurveyContent.module.css';

const RATING = 4;
const ratings = [1, 2, 3, 4, 5];

type StarGlyph = (opacity: MotionValue<number>) => ReactNode;

function Star({ value, rated, animateStar, glyph }: { value: number; rated: boolean; animateStar: boolean; glyph: StarGlyph }) {
  const filled = rated && value <= RATING;
  const opacity = useMotionValue(Number(filled && !animateStar));

  useLayoutEffect(() => {
    if (!animateStar) {
      opacity.jump(Number(filled));
      return;
    }
    const fill = animate(opacity, Number(filled), { duration: stars.fillDuration / 1000, ease: 'linear' });
    return () => fill.stop();
  }, [animateStar, filled, opacity]);

  return <motion.span
    className={styles.starImage}
    data-filled={filled}
    initial={false}
    animate={{
      scale: animateStar && filled ? [1, stars.peakScale, value === RATING ? stars.pickedScale : 1] : 1,
      y: animateStar && filled ? [0, stars.popY, 0] : 0,
    }}
    transition={animateStar ? { duration: stars.popDuration / 1000, delay: (value - 1) * stars.staggerDuration / 1000 } : { duration: 0 }}
  >
    {glyph(opacity)}
  </motion.span>;
}

export function StarPicker({ rated, play, glyph }: { rated: boolean; play: boolean; glyph: StarGlyph }) {
  return <div className={styles.stars} data-voc-stars role="img" aria-label={rated ? 'Оценка 4 из 5' : 'Оценка не выбрана'}>
    {ratings.map(value => <span className={styles.starSlot} key={value}>
      <Star value={value} rated={rated} animateStar={play} glyph={glyph} />
      {play && value === RATING ? <span className={styles.sparks} aria-hidden="true">
        {stars.sparkAngles.map(angle => {
          const radians = angle * Math.PI / 180;
          const point = (radius: number) => ({ x: Math.cos(radians) * radius, y: Math.sin(radians) * radius });
          return <motion.span key={angle}
            initial={{ ...point(stars.sparkStartRadius), opacity: 1, scale: stars.sparkStartScale }}
            animate={{ ...point(stars.sparkEndRadius), opacity: 0, scale: 1 }}
            transition={{ type: 'tween', duration: stars.sparkDuration, ease: stars.sparkEasing }}
          >✦</motion.span>;
        })}
      </span> : null}
    </span>)}
  </div>;
}

type UserMessageContent =
  | { kind: 'rating'; ratingGlyph: (filled: boolean) => ReactNode }
  | { kind: 'user'; text: string };

export function UserMessage({ origin, sendProgress, onFlightComplete, mobile, ...content }: {
  origin?: Point; sendProgress: MotionValue<number>; onFlightComplete?: () => void; mobile?: boolean;
} & UserMessageContent) {
  const message = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = message.current;
    if (!element || !origin) {
      onFlightComplete?.();
      return;
    }

    // Alchemy's flight clone follows the destination while its surface grows.
    const layer = document.createElement('div');
    layer.className = styles.sendLayer;
    layer.setAttribute('aria-hidden', 'true');
    layer.dataset.vocFlight = '';
    const box = element.getBoundingClientRect();
    const computed = getComputedStyle(element);
    const scale = box.width / parseFloat(computed.width) || 1;
    const ghost = element.cloneNode(true) as HTMLDivElement;
    layer.style.transform = `scale(${scale})`;
    layer.style.fontFamily = computed.fontFamily;
    ghost.style.width = computed.width;
    ghost.style.maxWidth = 'none';
    ghost.style.opacity = '0';
    layer.appendChild(ghost);
    // Keep the viewport-relative layer inside the app's orientation guard.
    const host = element.closest('main') ?? document.body;
    host.appendChild(layer);
    element.style.visibility = 'hidden';

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      element.style.visibility = '';
      layer.remove();
      onFlightComplete?.();
    };
    const paint = (progress: number) => {
      if (finished) return;
      if (progress === 1) {
        finish();
        return;
      }
      const target = element.getBoundingClientRect();
      const left = origin.left + (target.left - origin.left) * progress;
      const top = origin.top + (target.top - origin.top) * progress;
      ghost.style.transform = `translate(${left / scale}px, ${top / scale}px)`;
      ghost.style.opacity = String(progress);
    };
    const unsubscribe = sendProgress.on('change', paint);
    paint(sendProgress.get());
    return () => {
      unsubscribe();
      finish();
    };
  }, [origin, sendProgress, onFlightComplete]);

  return <div className={`${styles.userMessage} ${mobile ? styles.mobileBubble : ''}`} data-voc-message={content.kind} ref={message}>
    {content.kind === 'rating' ? <span className={styles.miniStars} role="img" aria-label="Оценка 4 из 5">
      {ratings.map(value => <span key={value} data-filled={value <= RATING}>
        {content.ratingGlyph(value <= RATING)}
      </span>)}
    </span> : <span className={styles.said}>{content.text}</span>}
  </div>;
}

export function ContextMessage({ kind, message, badgeSrc, mobile, style }: {
  kind: 'greeting' | 'prompt' | 'reply';
  message: { title: string; text?: string; instructions?: readonly string[] };
  badgeSrc: string;
  mobile?: boolean;
  style?: MotionStyle;
}) {
  const badgeSize = mobile && kind !== 'reply' ? 20 : 24;
  const badge = <img className={styles.badge} data-voc-message-badge src={new URL(badgeSrc, import.meta.url).href} width={badgeSize} height={badgeSize} alt="" />;
  return <motion.div className={styles.aiMessage} data-voc-message="bot" data-voc-message-kind={kind} style={style}>
    {mobile ? null : badge}
    <div className={styles.messageBody}>
      <p className={styles.title} data-voc-message-title>{mobile ? badge : null}{message.title}</p>
      {message.text ? <p className={styles.caption} data-voc-message-caption>{message.text}</p> : null}
      {message.instructions?.length ? <div className={styles.detail} data-voc-reply-instructions>
        <p>Что сделать:</p>
        <ul>{message.instructions.map(instruction => <li key={instruction}>{instruction}</li>)}</ul>
      </div> : null}
    </div>
  </motion.div>;
}
