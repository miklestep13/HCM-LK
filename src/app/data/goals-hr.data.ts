import {
  GoalProcedure,
  GoalProcedurePeriodType,
  GoalSeason,
  GoalTypicalFunc,
  GoalTypicalTemplate,
} from '../interface/goal';

/** Опорная дата прототипа для расчета текущего этапа процедур (30.09.2026) */
export const GOAL_SEASONS_TODAY = new Date(2026, 8, 30);

export const GOAL_PERIOD_TYPES: GoalProcedurePeriodType[] = ['Годовая', 'Полугодовая', 'Квартальная'];

/** Сезоны целеполагания (GL_SEASON из legacy/index.html) */
export const GOAL_SEASONS: GoalSeason[] = [
  { id: 's26', name: 'Сезон 2026', from: '01.01.2026', to: '31.12.2026', procIds: ['h2', 'h1', 'q3'] },
  { id: 's27', name: 'Сезон 2027', from: '01.01.2027', to: '31.12.2027', procIds: ['h1n'] },
];

/** Процедуры целеполагания (GL_CYC + GL_PTYPE из legacy/index.html) */
export const GOAL_PROCEDURES: GoalProcedure[] = [
  {
    id: 'h2',
    name: 'Цели на II полугодие 2026',
    periodType: 'Полугодовая',
    from: '01.07.2026',
    to: '31.12.2026',
    status: 'active',
    coverage: 77,
    people: 412,
    goalsCount: 74,
    badGoalsCount: 6,
    stages: [
      { name: 'Постановка целей', from: '01.07.2026', to: '20.07.2026' },
      { name: 'Согласование', from: '21.07.2026', to: '31.07.2026' },
      { name: 'Обновление прогресса', from: '01.08.2026', to: '14.12.2026' },
      { name: 'Закрытие', from: '15.12.2026', to: '31.12.2026' },
    ],
  },
  {
    id: 'h1',
    name: 'Цели на I полугодие 2026',
    periodType: 'Полугодовая',
    from: '01.01.2026',
    to: '30.06.2026',
    status: 'done',
    coverage: 84,
    people: 398,
    goalsCount: 0,
    results: [142, 61, 23],
  },
  {
    id: 'q3',
    name: 'Цели на III квартал 2026',
    periodType: 'Квартальная',
    from: '01.07.2026',
    to: '30.09.2026',
    status: 'active',
    coverage: 68,
    people: 126,
    goalsCount: 0,
    badGoalsCount: 0,
    stages: [
      { name: 'Постановка целей', from: '01.07.2026', to: '15.07.2026' },
      { name: 'Согласование', from: '16.07.2026', to: '25.07.2026' },
      { name: 'Самооценка', from: '10.09.2026', to: '19.09.2026' },
      { name: 'Оценка руководителем', from: '20.09.2026', to: '10.10.2026' },
    ],
  },
  {
    id: 'h1n',
    name: 'Цели на I полугодие 2027',
    periodType: 'Полугодовая',
    from: '01.01.2027',
    to: '30.06.2027',
    status: 'draft',
    coverage: 0,
    people: 0,
    goalsCount: 0,
  },
];

/** Типовые цели (GL_TPL из legacy/index.html, без целей адаптации — они в разделе «Адаптация») */
export const GOAL_TYPICAL_TEMPLATES: GoalTypicalTemplate[] = [
  {
    id: 't2',
    title: 'Участие в оценке и обратной связи',
    func: 'HR',
    weight: 10,
    group: 'Персонал',
    audience: 'Все сотрудники · полугодие',
    author: 'Иванов П. С.',
    uses: 276,
    krs: [
      { title: 'Самооценка подана в срок', mode: 'bin', start: 0, goal: 1, unit: '' },
      { title: 'Анкеты 360 на коллег заполнены', mode: 'pct', start: 0, goal: 100, unit: '%' },
    ],
  },
  {
    id: 't3',
    title: 'Выполнение плана развития',
    func: 'HR',
    weight: 15,
    group: 'Развитие',
    audience: 'Сотрудники с ИПР · полугодие',
    author: 'Кравцова Е. С.',
    uses: 141,
    krs: [
      { title: 'Задания ИПР закрыты', mode: 'pct', start: 0, goal: 80, unit: '%' },
      { title: 'Контрольная встреча с руководителем', mode: 'bin', start: 0, goal: 1, unit: '' },
    ],
  },
  {
    id: 't4',
    title: 'Продажи · Менеджер: повышение до старшего',
    func: 'Продажи',
    weight: 30,
    group: 'Развитие',
    audience: 'Менеджер по работе с клиентами · грейд «Специалист» → «Старший»',
    author: 'Васильев И. Н.',
    uses: 14,
    krs: [
      { title: 'Выполнение годового плана продаж', mode: 'pct', start: 0, goal: 100, unit: '%' },
      { title: 'Новые клиенты за год', mode: 'num', start: 0, goal: 24, unit: 'шт.' },
      { title: 'Сертификация по продуктовой линейке', mode: 'bin', start: 0, goal: 1, unit: '' },
      { title: 'Наставничество над новичком', mode: 'bin', start: 0, goal: 1, unit: '' },
    ],
  },
  {
    id: 't5',
    title: 'Продажи · Менеджер: повышение до ведущего',
    func: 'Продажи',
    weight: 30,
    group: 'Развитие',
    audience: 'Менеджер по работе с клиентами · грейд «Старший» → «Ведущий»',
    author: 'Васильев И. Н.',
    uses: 6,
    krs: [
      { title: 'Выполнение годового плана продаж', mode: 'pct', start: 0, goal: 110, unit: '%' },
      { title: 'Сделки от 5 млн ₽', mode: 'num', start: 0, goal: 6, unit: 'шт.' },
      { title: 'Развитие ключевого клиента', mode: 'bin', start: 0, goal: 1, unit: '' },
      { title: 'Подопечные в наставничестве', mode: 'num', start: 0, goal: 2, unit: 'чел.' },
    ],
  },
  {
    id: 't6',
    title: 'Дополнительная роль: наставник',
    func: 'HR',
    weight: 15,
    group: 'Развитие',
    audience: 'Сотрудники с подопечными · полугодие',
    author: 'Егорова Т. Ю.',
    uses: 23,
    krs: [
      { title: 'Подопечные прошли адаптацию в срок', mode: 'pct', start: 0, goal: 100, unit: '%' },
      { title: 'Встречи 1:1 с подопечным', mode: 'task', start: 0, goal: 12, unit: 'встреч' },
      { title: 'Оценка подопечными', mode: 'num', start: 3, goal: 4.5, unit: 'балла' },
    ],
  },
];

/** Иконка-фон направления типовой цели (rpi в прототипе) */
export const GOAL_TPL_FUNC_TONE: Record<GoalTypicalFunc, string> = {
  HR: 'eng',
  Продажи: 'rec',
  Адаптация: 'edu',
  Разработка: 'ppl',
  Финансы: 'pay',
};

/** Вышестоящие цели компании и подразделений для привязки при назначении типовой цели */
export const GOAL_PARENT_OPTIONS: string[] = [
  'Увеличить активную клиентскую базу на 15% к концу года',
  'Удержать ключевых сотрудников и ускорить выход новичков на план',
  'Выпустить обновленный клиентский портал во II полугодии',
  'Выполнить план продаж корпоративного блока на 2,4 млрд ₽',
  'Запустить единый личный кабинет сотрудника и сократить ручные заявки',
  'Спроектировать и передать в разработку три ключевых раздела портала',
  'Обеспечить доступность сервисов не ниже 99,9% и ускорить релизы',
  'Подключить новый платежный шлюз для корпоративных клиентов',
  'Вывести 90% новичков на плановые показатели за три месяца',
  'Провести полугодовую оценку для 95% сотрудников банка',
];
