const scene = () => import('./forecast.mjs');

export function forecastSlides(previous, createConnectedDashboard) {
  const styles = [...new Set([...previous.styles, './mmb/login.css', './ksb/chat.css', './ksb/forecast.css'])];
  const definitions = [
    ['Дашборд финансового эксперта после выписки', 'dashboard', 'showNotice'],
    ['Сообщение о возврате депозита', 'notice', 'openForecast'],
    ['Прогноз и график платежей', 'answer', 'chooseReminder'],
    ['Подтверждение напоминания о возврате депозита', 'confirm', 'confirmReminder'],
    ['Напоминание о платеже создано', 'ready'],
  ];
  let continues = previous;
  return definitions.map(([alt, state, action]) => {
    const frame = {
      continues, alt, styles, status: 'done',
      create: async () => {
        const page = await createConnectedDashboard();
        if (state === 'dashboard') return page;
        const forecast = await scene();
        if (state === 'notice') forecast.addNotice(page);
        else forecast.settleThread(page, state);
        return page;
      },
    };
    if (action) frame.onNext = async (page, signal) => (await scene())[action](page, signal);
    continues = frame;
    return frame;
  });
}
