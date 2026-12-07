import image0 from './assets/dashboard/65-39828-imgAccountsSignBox.svg';
import image1 from './assets/dashboard/65-39828-imgAlfaBankSignBoxMWhite.svg';
import image2 from './assets/dashboard/65-39828-imgAllServicesProductsSignBox.svg';
import image3 from './assets/dashboard/65-39828-imgBonusesSignBox.svg';
import image4 from './assets/dashboard/65-39828-imgCardsSignBox.svg';
import image5 from './assets/dashboard/65-39828-imgContragentsSignBox.svg';
import image6 from './assets/dashboard/65-39828-imgGear.svg';
import image7 from './assets/dashboard/65-39828-imgImportPaymentsSignBox.svg';
import image8 from './assets/dashboard/65-39828-imgNewPaymentSignBox.svg';
import image9 from './assets/dashboard/65-39828-imgPaymentsInProgressSignBox.svg';
import image10 from './assets/dashboard/65-39828-imgProcurementSignBox.svg';
import image11 from './assets/dashboard/65-39828-imgStatementSignBox.svg';
import image12 from './assets/dashboard/65-39828-imgTransactionFeedSignBox.svg';
import image13 from './assets/dashboard/65-39993-imgFixer.svg';
import image14 from './assets/dashboard/65-39993-imgFixer1.svg';
import image15 from './assets/dashboard/65-39993-imgFixer2.svg';
import image16 from './assets/dashboard/65-39993-imgFixer3.svg';
import image17 from './assets/dashboard/65-39993-imgFixer4.svg';
import image18 from './assets/dashboard/65-39996-imgCircleALetter.svg';
import image19 from './assets/dashboard/65-39996-imgFixer.svg';
import image20 from './assets/dashboard/65-39996-imgFixer2.svg';
import image21 from './assets/dashboard/65-39996-imgImageContainer.png';
import image22 from './assets/dashboard/65-39996-imgImageContainer1.png';
import image23 from './assets/dashboard/65-39996-imgImageContainer2.png';
import image24 from './assets/dashboard/65-39998-img.png';
import image25 from './assets/dashboard/65-39998-img1.png';
import image26 from './assets/dashboard/65-39998-imgSizeSCropCenterSegmentMmb.png';
import image27 from './assets/dashboard/65-40002-imgFixer.svg';
import image28 from './assets/dashboard/65-40002-imgFixer1.svg';
import image29 from './assets/dashboard/65-40002-imgFixer3.svg';
import image30 from './assets/dashboard/65-40002-imgFixer4.svg';
import image31 from './assets/dashboard/65-40002-imgPicker.svg';
import image32 from './assets/dashboard/65-40091-img.svg';
import image33 from './assets/dashboard/company-avatar.png';
import image34 from './assets/dashboard/cross.svg';
import image35 from './assets/dashboard/header-exit.svg';
import image36 from './assets/dashboard/header-mail.svg';
import image37 from './assets/dashboard/header-notifications.svg';
import image38 from './assets/dashboard/icon.svg';
import image39 from './assets/dashboard/magnifier.svg';
import image40 from './assets/dashboard/neural-assistant-sign-circle_m_color.svg';
import image41 from './assets/dashboard/person-avatar.png';
import styles from './VocDashboard.module.css';

const images = {
  '65-39828-imgAccountsSignBox': image0,
  '65-39828-imgAlfaBankSignBoxMWhite': image1,
  '65-39828-imgAllServicesProductsSignBox': image2,
  '65-39828-imgBonusesSignBox': image3,
  '65-39828-imgCardsSignBox': image4,
  '65-39828-imgContragentsSignBox': image5,
  '65-39828-imgGear': image6,
  '65-39828-imgImportPaymentsSignBox': image7,
  '65-39828-imgNewPaymentSignBox': image8,
  '65-39828-imgPaymentsInProgressSignBox': image9,
  '65-39828-imgProcurementSignBox': image10,
  '65-39828-imgStatementSignBox': image11,
  '65-39828-imgTransactionFeedSignBox': image12,
  '65-39993-imgFixer': image13,
  '65-39993-imgFixer1': image14,
  '65-39993-imgFixer2': image15,
  '65-39993-imgFixer3': image16,
  '65-39993-imgFixer4': image17,
  '65-39996-imgCircleALetter': image18,
  '65-39996-imgFixer': image19,
  '65-39996-imgFixer2': image20,
  '65-39996-imgImageContainer': image21,
  '65-39996-imgImageContainer1': image22,
  '65-39996-imgImageContainer2': image23,
  '65-39998-img': image24,
  '65-39998-img1': image25,
  '65-39998-imgSizeSCropCenterSegmentMmb': image26,
  '65-40002-imgFixer': image27,
  '65-40002-imgFixer1': image28,
  '65-40002-imgFixer3': image29,
  '65-40002-imgFixer4': image30,
  '65-40002-imgPicker': image31,
  '65-40091-img': image32,
  'company-avatar': image33,
  'cross': image34,
  'header-exit': image35,
  'header-mail': image36,
  'header-notifications': image37,
  'icon': image38,
  'magnifier': image39,
  'neural-assistant-sign-circle_m_color': image40,
  'person-avatar': image41,
} as const;

function Image({ name, size = 24 }: { name: keyof typeof images; size?: number }) {
  return <img src={new URL(images[name], import.meta.url).href} width={size} height={size} alt="" onError={event => {
    event.currentTarget.style.visibility = 'hidden';
  }} />;
}

const menu = [
  ['Все сервисы', '65-39828-imgAllServicesProductsSignBox'],
  ['Альфа-Выгодно', '65-39828-imgBonusesSignBox'],
  null,
  ['Ваш продукт', '65-39828-imgNewPaymentSignBox', 'active'],
  ['Новый платёж', '65-39828-imgNewPaymentSignBox'],
  ['Лента операций', '65-39828-imgTransactionFeedSignBox'],
  ['Платежи в работе', '65-39828-imgPaymentsInProgressSignBox'],
  ['Импорт реестров', '65-39828-imgImportPaymentsSignBox'],
  ['Выписка', '65-39828-imgStatementSignBox'],
  ['Счета', '65-39828-imgAccountsSignBox'],
  ['Контрагенты', '65-39828-imgContragentsSignBox'],
  ['Карты', '65-39828-imgCardsSignBox'],
  ['Эквайринг и касса', '65-39828-imgNewPaymentSignBox'],
  null,
  ['Госзакупки', '65-39828-imgProcurementSignBox', 'procurement'],
] as const;
const quick = ['Пополнить счёт', 'Скачать выписку', 'Создать платёж', 'Импорт платежей', 'Выставить счёт', 'Ещё'];
const quickIcons = ['65-39993-imgFixer', '65-39993-imgFixer1', '65-39993-imgFixer2', '65-39993-imgFixer3', '65-39993-imgFixer4'] as const;
const workRows = ['Оплатить', 'Подписать', 'Отправить', 'Доработать', 'Отклонённые', 'Черновики', 'В работе у банка'];
const banners = [
  ['Зарплатный проект', 'Новые условия', 'онлайн-инкассации', '65-39998-imgSizeSCropCenterSegmentMmb'],
  ['Умная карта для всех', 'Кэшбэк, бонусы', 'и удобные платежи', '65-39998-img'],
  ['Кэшбек до 100%', 'За бизнес-расходы,', '1 балл = 1 ₽', '65-39998-img1'],
] as const;

export function VocDashboard() {
  return <>
    <section className={styles.dashboard} aria-label="Дашборд банка">
      <aside className={styles['bank-sidebar']}>
        <div className={styles['bank-logo']}>
          <span className={styles['alfa-mark']}><Image name="65-39828-imgAlfaBankSignBoxMWhite" /></span>
          <img className={styles['bank-wordmark']} src={images['65-40091-img']} width="123" height="16" alt="Альфа-Бизнес" />
        </div>
        {menu.map((row, index) => row ? <div key={row[0]} className={`${styles['menu-row']} ${row[2] ? styles[row[2]] : ''}`}>
          <Image name={row[1]} size={20} /><span>{row[0]}</span>
        </div> : <div key={index} className={styles['menu-separator']} />)}
        <div className={`${styles['menu-row']} ${styles['menu-footer']}`}><Image name="65-39828-imgGear" size={20} /><span>Настроить меню</span></div>
      </aside>
      <div className={styles['bank-header']}>
        <div className={styles['header-buttons']}>
          <span className={styles['header-icon']}><Image name="header-mail" size={20} /></span>
          <span className={styles['header-icon']}><Image name="header-notifications" size={20} /></span>
        </div>
        <i className={styles['header-divider']} />
        <div className={styles.company}><span className={styles['company-avatar']}><Image name="company-avatar" size={40} /></span>
          <div><div className={styles['company-name']}>ООО «Город Нагатино»</div><div className={styles['company-user']}>Набоков И.Д.</div></div>
        </div>
        <i className={styles['header-divider']} />
        <span className={styles.persona}><Image name="person-avatar" />Предприниматель</span>
        <i className={styles['header-divider']} /><span className={styles['header-icon']}><Image name="header-exit" size={20} /></span>
      </div>
      <div className={styles['dashboard-content']}>
        <div className={styles['quick-actions']}>{quick.map((label, index) => <div key={label} className={styles['quick-action']}>
          {quickIcons[index] && <Image name={quickIcons[index]} size={20} />}{label}
        </div>)}</div>
        <div className={styles['dashboard-row']}>
          <section className={styles.balance} aria-label="Счета и баланс">
            <div className={styles['balance-main']}>
              <div className={styles.amount}>570 880,95 ₽</div>
              <div className={styles['balance-offer']}>
                <span className={styles.plus}><Image name="65-39996-imgFixer" /></span>
                <div><div className={styles['offer-top']}>500 000 ₽ <span className={styles['offer-tag']}>ДОСТУПНО К ПОДКЛЮЧЕНИЮ</span></div><div className={styles['offer-sub']}>Переводите себе бесплатно</div></div>
                <span className={styles['offer-cross']}><Image name="cross" size={12} /></span>
              </div>
              <div className={styles.accounts}>
                <div className={styles.account}><span className={styles['account-icon']}><Image name="65-39996-imgFixer2" /></span><div>Рублёвый счёт<small>·· 5370</small></div></div>
                <div className={styles.account}><span className={`${styles['account-icon']} ${styles.card}`}><span className={styles['card-layers']}>
                  <Image name="65-39996-imgImageContainer" size={44} /><Image name="65-39996-imgImageContainer1" size={44} /><Image name="65-39996-imgImageContainer2" size={44} />
                </span></span><div>Business One<small>·· 0363</small></div></div>
              </div>
            </div>
            <div className={styles['balance-bottom']}><span>Реквизиты</span><span>Тарифы и подписки</span><span className={styles.bonus}>2570 <Image name="65-39996-imgCircleALetter" size={16} /></span></div>
          </section>
          <section className={styles.work}><h2>Дела в работе</h2>{workRows.map((label, index) => {
            const muted = [3, 4, 6].includes(index);
            return <div key={label} className={`${styles['work-row']} ${muted ? styles.muted : ''} ${index === 1 ? styles.alert : ''}`}><span>{label}</span><b>{muted ? 0 : 1}</b></div>;
          })}</section>
          <section className={styles.banners} aria-label="Предложения банка">{banners.map(([title, firstLine, secondLine, image]) => <div key={title} className={styles.banner}>
            <strong>{title}</strong><p>{firstLine}<br />{secondLine}</p><div className={styles['banner-clip']}><Image name={image} size={100} /></div>
          </div>)}</section>
        </div>
        <section className={styles.feed}><h1>Лента операций</h1>
          <div className={styles['feed-search']}><div className={styles.month}><Image name="65-40002-imgFixer" /><span>Апрель</span><Image name="65-40002-imgFixer1" /><Image name="65-40002-imgPicker" /></div>
            <div className={styles['feed-field']}><Image name="magnifier" />Контрагент, ИНН, назначение платежа или номер счёта</div>
          </div>
          <div className={styles.filters}>{['', 'Входящие', 'Исходящие', 'Счёт', 'Контрагент', 'Статус', 'Сумма'].map((label, index) => <div key={label} className={styles.filter}>
            {index === 0 ? <Image name="65-40002-imgFixer3" size={16} /> : label}{(index === 3 || index === 4) && <Image name="65-40002-imgFixer4" size={16} />}
          </div>)}</div>
          <div className={styles['feed-topbar']}><span>Всего&nbsp; 19</span><span><Image name="65-39828-imgGear" size={20} />Настройка</span></div>
        </section>
      </div>
    </section>
    <section className={styles.bar} aria-label="Альфа-Интеллект">
      <div className={styles['bar-brand']}><span className={styles['bar-brand__glow']} aria-hidden="true" /><Image name="neural-assistant-sign-circle_m_color" size={28} /><strong>Альфа-Интеллект</strong></div>
      <div className={styles['search-form-spacer']} aria-hidden="true" />
      <div className={styles['bank-contact']}><Image name="icon" size={20} /><span>Связь с банком</span></div>
    </section>
  </>;
}
