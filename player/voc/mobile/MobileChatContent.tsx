import { motion, type MotionStyle, type MotionValue } from 'motion/react';
import { Button } from '@alfalab/core-components-button';
import { ContextMessage, StarPicker, UserMessage } from '../VocMessageParts';
import { send } from '../motion';
import type { Conversation, Pose } from '../conversation';
import styles from '../VocSurveyContent.module.css';
import greeting from './assets/greeting.png';
import prompt from './assets/prompt.png';
import ratingStar from './assets/rating-star.svg';
import ratingStarOutline from './assets/rating-star-outline.svg';
import replyBadge from './assets/reply-badge.svg';
import sendIcon from './assets/send.svg';
import star from './assets/star.svg';
import starOutline from './assets/star-outline.svg';
import microphone from './assets/microphone.svg';

function starGlyph(opacity: MotionValue<number>) {
  return <>
    <img className={styles.mobileStarOutline} src={starOutline} width="32" height="32" alt="" />
    <motion.img src={star} width="34" height="34" alt="" style={{ opacity }} />
  </>;
}

function ratingGlyph(filled: boolean) {
  return <img src={filled ? ratingStar : ratingStarOutline} width="20" height="20" alt="" />;
}

function CommentField({ value }: { value: string }) {
  return <div data-voc-field>
    <span data-voc-draft data-placeholder={!value}>{value || 'Спросите меня'}</span>
    <span data-voc-field-icon aria-hidden="true">
      <img src={microphone} width="20" height="20" alt="" />
    </span>
  </div>;
}

export function MobileChatContent({ pose, conversation, reducedMotion, sendProgress, replyStyle }: {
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
  const showInitialMessages = step < 4;
  const showStars = step === 1 || phase === 'rating' || phase === 'send-rating';
  const showForm = (!finalView && promptVisible && !waiting && !showStars) || phase === 'send-comment';

  return <div className={styles.root} data-voc-survey>
    <div className={styles.thread} data-voc-thread>
      <div className={styles.messageList} data-voc-message-list>
        {showInitialMessages ? <ContextMessage kind="greeting" badgeSrc={greeting} message={conversation.greeting} mobile /> : null}
        {showInitialMessages && ratingSent ? <UserMessage key="rating" kind="rating" mobile ratingGlyph={ratingGlyph} sendProgress={sendProgress} origin={activeMotion && phase === 'send-rating' ? flightOrigin : undefined} onFlightComplete={phase === 'send-rating' ? pose.onFlightComplete : undefined} /> : null}
        {showInitialMessages && promptVisible ? <ContextMessage kind="prompt" badgeSrc={prompt} message={conversation.prompt} mobile style={step === 2 ? replyStyle : undefined} /> : null}
        {step === 4 ? <UserMessage key="comment" kind="user" mobile text={conversation.comment} sendProgress={sendProgress} origin={activeMotion && phase === 'send-comment' ? flightOrigin : undefined} onFlightComplete={phase === 'send-comment' ? pose.onFlightComplete : undefined} /> : null}
        {finalView ? <ContextMessage kind="reply" badgeSrc={replyBadge} message={conversation.reply} mobile style={replyStyle} /> : null}
      </div>
    </div>
    <motion.footer className={styles.footer}
      data-voc-composer
      initial={false}
      animate={{ opacity: sending || waiting ? 0 : 1 }}
      transition={{ duration: activeMotion ? (sending ? send.dissolveDuration : send.contextDuration) / 1000 : 0, ease: send.easing }}
    >
      {showStars ? <StarPicker glyph={starGlyph} rated play={activeMotion && phase === 'rating'} /> : null}
      {showForm ? <CommentField value={draft} /> : null}
      {finalView ? <div className={styles.tags} data-voc-reply-actions>
        {conversation.suggestions?.map(label => <Button key={label} tabIndex={-1} aria-disabled="true" view="secondary" shape="rounded" size={32} className={styles.tag}>{label}</Button>)}
        <Button data-voc-reply-send tabIndex={-1} aria-disabled="true" view="primary" shape="rounded" size={32} className={styles.sendButton} aria-label="Отправить"
          leftAddons={<img src={sendIcon} width="24" height="24" alt="" />} />
      </div> : null}
    </motion.footer>
  </div>;
}
