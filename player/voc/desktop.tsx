import { motion, type MotionStyle } from 'motion/react';
import paperclip from './assets/chrome/paperclip.svg';
import expandIcon from './assets/chrome/expand.svg';
import { desktopConversation, type Pose } from './conversation';
import { mountVocScene } from './mountVocScene';
import { VocDashboard } from './VocDashboard';
import { VocDecorations } from './VocDecorations';
import { VocScene, type SceneLayout } from './VocScene';
import { VocShader } from './VocShader';
import { VocSurveyContent } from './VocSurveyContent';
import desktopStyles from './VocDesktop.module.css';
import styles from './VocPage.module.css';

const closed = { left: 260, bottom: 6, width: 1113, height: 48, radius: 24 };
const panelHeights = [48, 136, 316, 316, 586];
const desktopLayout: SceneLayout = {
  name: 'desktop',
  width: 1600,
  height: 900,
  closed,
  open: step => ({ ...closed, height: panelHeights[step] }),
  footerHeights: [48, 48, 96, 96, 56],
};

function DesktopScene({ pose }: { pose: Pose }) {
  return <VocScene layout={desktopLayout} pose={pose}>
    {({ open, geometry, footerHeight, footerInset, emphasis, contentOpacity, sourceOpacity, contentFilter, sourceFilter, sendProgress, reducedMotion, replyStyle }) => <>
      <VocDashboard />
      <motion.div className={desktopStyles.decorations} style={{ opacity: emphasis }} data-voc-glow>
        <VocDecorations reducedMotion={reducedMotion} paused={!open} />
      </motion.div>
      <motion.section className={desktopStyles.surface} style={{
        ...geometry,
        '--voc-footer-height': footerInset,
      } as MotionStyle} data-voc-surface data-voc-open={open} aria-label="Опрос VoC">
        <motion.div className={desktopStyles.shadow} style={{ opacity: emphasis }} aria-hidden="true" data-voc-shadow />
        <div className={desktopStyles.plate}>
          {open ? <VocShader active={!reducedMotion} geometry={geometry} footerHeight={footerHeight} opacity={contentOpacity} /> : null}
          <motion.div className={desktopStyles.source} style={{ opacity: sourceOpacity, filter: sourceFilter }} aria-hidden="true" data-voc-source>
            <span className={desktopStyles.sourceLabel}>
              <img src={paperclip} width="24" height="24" alt="" />
              <span>Как открыть депозит</span>
              <img className={desktopStyles.expandIcon} src={expandIcon} width="20" height="20" alt="" />
            </span>
          </motion.div>
          {open ? <motion.div className={styles.survey} style={{ opacity: contentOpacity, filter: contentFilter }} data-voc-content>
            <VocSurveyContent pose={pose} conversation={desktopConversation} reducedMotion={reducedMotion} sendProgress={sendProgress} replyStyle={replyStyle} />
          </motion.div> : null}
        </div>
      </motion.section>
    </>}
  </VocScene>;
}

export function mountVoc(container: HTMLElement) {
  return mountVocScene(container, DesktopScene, desktopConversation.comment);
}
