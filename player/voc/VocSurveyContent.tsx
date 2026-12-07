import { motion, type MotionStyle, type MotionValue } from 'motion/react';
import { Button } from '@alfalab/core-components-button';
import { ContextMessage, StarPicker, UserMessage } from './VocMessageParts';
import { send } from './motion';
import { STAR_FILL, STAR_LINE, STAR_OFFSET } from './starShapes';
import type { Conversation, Pose } from './conversation';
import styles from './VocSurveyContent.module.css';
import closeIcon from './assets/survey/cross-icon.svg';
import sparkle from './assets/survey/object-sparkles.png';
import writingHand from './assets/survey/writing-hand-apple.svg';
import replyAssistant from './assets/survey/assistant.svg';

function starGlyph(opacity: MotionValue<number>) {
  return <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={STAR_LINE} transform={STAR_OFFSET} />
    <motion.path className={styles.starFill} d={STAR_FILL} transform={STAR_OFFSET} style={{ opacity }} />
  </svg>;
}

function ratingGlyph(filled: boolean) {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={filled ? STAR_FILL : STAR_LINE} transform={STAR_OFFSET} /></svg>;
}

function Arrow() {
  return <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.086 18.207 10.293 16.793 11.707 13 7.914V20h-2V7.914l-3.793 3.793-1.414-1.414Z" fill="currentColor" /></svg>;
}

function CommentField({ value }: { value: string }) {
  return <>
    <div className={styles.fieldWrap} data-voc-field>
      <span className={styles.field} data-voc-draft data-placeholder={!value}>{value || 'Расскажите, что повлияло на оценку'}</span>
    </div>
    <div className={styles.commentActions}>
      <span className={styles.callback}><span className={styles.check} aria-hidden="true">✓</span>Перезвоните мне</span>
      <Button tabIndex={-1} aria-disabled="true" size={32} view="primary" shape="rounded" className={styles.submitButton}>Отправить отзыв</Button>
    </div>
  </>;
}

export function VocSurveyContent({ pose, conversation, reducedMotion, sendProgress, replyStyle }: {
  pose: Pose; conversation: Conversation; reducedMotion: boolean;
  sendProgress: MotionValue<number>; replyStyle?: MotionStyle;
}) {
  const { step, phase, draft, flightOrigin } = pose;
  const activeMotion = pose.animate && !reducedMotion;
  const ratingSent = step >= 2 && phase !== 'rating';
  const promptVisible = ratingSent && !['send-rating', 'wait-rating'].includes(phase);
  const finalView = step === 4 && phase === 'rest';
  const sending = phase === 'send-rating' || phase === 'send-comment';
  const waiting = phase === 'wait-rating' || phase === 'wait-comment';
  const showStars = step === 1 || phase === 'rating' || phase === 'send-rating';
  const showForm = (!finalView && promptVisible && !waiting && !showStars) || phase === 'send-comment';

  return <div className={styles.root} data-voc-survey>
    <img className={styles.closeIcon} src={closeIcon} width="24" height="24" alt="" />
    <div className={styles.thread} data-voc-thread>
      <div className={styles.messageList} data-voc-message-list>
        <ContextMessage kind="greeting" badgeSrc={sparkle} message={finalView && conversation.finalGreeting ? conversation.finalGreeting : conversation.greeting} />
        {ratingSent ? <UserMessage key="rating" kind="rating" ratingGlyph={ratingGlyph} sendProgress={sendProgress} origin={activeMotion && phase === 'send-rating' ? flightOrigin : undefined} onFlightComplete={phase === 'send-rating' ? pose.onFlightComplete : undefined} /> : null}
        {promptVisible ? <ContextMessage kind="prompt" badgeSrc={writingHand} message={conversation.prompt} style={step === 2 ? replyStyle : undefined} /> : null}
        {step === 4 ? <UserMessage key="comment" kind="user" text={conversation.comment} sendProgress={sendProgress} origin={activeMotion && phase === 'send-comment' ? flightOrigin : undefined} onFlightComplete={phase === 'send-comment' ? pose.onFlightComplete : undefined} /> : null}
        {finalView ? <ContextMessage kind="reply" badgeSrc={replyAssistant} message={conversation.reply} style={replyStyle} /> : null}
      </div>
    </div>
    <motion.footer className={`${styles.footer} ${showForm ? styles.commentFooter : ''}`}
      data-voc-composer
      initial={false}
      animate={{ opacity: sending || waiting ? 0 : 1 }}
      transition={{ duration: activeMotion ? (sending ? send.dissolveDuration : send.contextDuration) / 1000 : 0, ease: send.easing }}
    >
      {showStars ? <StarPicker glyph={starGlyph} rated={phase === 'rating' || phase === 'send-rating'} play={activeMotion && phase === 'rating'} /> : null}
      {showForm ? <CommentField value={draft} /> : null}
      {finalView ? <div className={styles.tags} data-voc-reply-actions>
        {conversation.suggestions?.map(label => <Button key={label} tabIndex={-1} aria-disabled="true" view="secondary" shape="rounded" size={32} className={styles.tag}>{label}</Button>)}
        <Button data-voc-reply-send tabIndex={-1} aria-disabled="true" view="primary" shape="rounded" size={32} className={styles.sendButton} aria-label="Отправить"
          leftAddons={<Arrow />} />
      </div> : null}
    </motion.footer>
  </div>;
}
