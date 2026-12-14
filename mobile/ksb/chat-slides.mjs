const chat = () => import('./chat.mjs');
const survey = () => import('./voc.mjs');

export function chatSlides(connected, createConnectedDashboard) {
  const styles = [...new Set([...connected.styles, './mmb/login.css', './mmb/character/player.min.css',
    './mmb/voc.css', './ksb/chat.css', './ksb/voc.css'])];

  async function balances(withFormat) {
    const page = await createConnectedDashboard();
    (await chat()).restoreBalances(page, withFormat);
    return page;
  }
  async function feedback(stage) {
    const page = await createConnectedDashboard();
    (await survey()).mountSurvey(page, stage);
    return page;
  }
  async function guided() {
    const page = await createConnectedDashboard();
    (await chat()).restoreDeposit(page);
    return page;
  }

  const frames = [];
  function checkpoint(alt, create, scene, action) {
    frames.push({ continues: frames.at(-1) ?? connected, styles, alt, status: 'done', create,
      onNext: async (page, signal) => (await scene())[action](page, signal) });
  }
  checkpoint('Подключены счета других банков', createConnectedDashboard, chat, 'openBalances');
  checkpoint('Ответ помощника об остатках на счетах', () => balances(false), chat, 'requestStatement');
  checkpoint('Выбор формата выписки по всем счетам', () => balances(true), chat, 'finishStatement');
  checkpoint('Дашборд после выписки по всем счетам', createConnectedDashboard, survey, 'openSurvey');
  checkpoint('Опрос о выписке и поле для комментария', () => feedback('comment'), survey, 'submitSurvey');
  checkpoint('Предложение помочь с выпиской по депозиту', () => feedback('help'), chat, 'openDeposit');
  checkpoint('Выбор депозитного счёта для выписки', guided, chat, 'finishDeposit');
  return frames;
}
