import { motion } from 'motion/react';
import { VocScene, type SceneLayout } from './VocScene';
import { mountVocScene } from './mountVocScene';
import type { Pose } from './conversation';
import { MobileChat } from './mobile/MobileChat';
import { MobileChatContent } from './mobile/MobileChatContent';
import { mobileConversation, mobileGeometry } from './mobile/config';
import home from './mobile/home.webp';
import tabBar from './mobile/tab-bar.webp';
import './mobile/mobile.css';
import mobileStyles from './mobile/VocMobile.module.css';
import styles from './VocPage.module.css';

const mobileLayout: SceneLayout = {
  ...mobileGeometry,
  name: 'mobile',
  width: 440,
  height: 856,
  footerHeights: [0, 60, 68, 68, 60],
};

function MobileScene({ pose }: { pose: Pose }) {
  return <VocScene layout={mobileLayout} pose={pose}>
    {({ open, geometry, contentOpacity, contentFilter, sendProgress, reducedMotion, replyStyle }) => <>
      <img className={mobileStyles.mobileHome} data-voc-home src={new URL(home, import.meta.url).href} width={440} height={856} alt="Главная страница Альфа-Бизнеса" />
      <img className={mobileStyles.mobileTabBar} data-voc-tab-bar src={new URL(tabBar, import.meta.url).href} width={440} height={95} alt="" />
      {open && <MobileChat geometry={geometry}>
        <motion.div className={styles.survey} style={{ opacity: contentOpacity, filter: contentFilter }} data-voc-content>
          <MobileChatContent pose={pose} conversation={mobileConversation} reducedMotion={reducedMotion} sendProgress={sendProgress} replyStyle={replyStyle} />
        </motion.div>
      </MobileChat>}
    </>}
  </VocScene>;
}

export function mountVoc(container: HTMLElement) {
  return mountVocScene(container, MobileScene, mobileConversation.comment);
}
