import { GoalMark, GoalPerson } from '../../interface/goal';

/** Строка таблицы «Оценка» на просмотре цели */
export interface GoalRateRow {
  /** self — самооценка, ev — оценка участника, fin — итоговая */
  k: string;
  kind: 'self' | 'ev' | 'fin';
  p: GoalPerson | null;
  meth: string;
  A: GoalMark | null;
  /** оценка проставлена автоматически (количественная и бинарная — по результату) */
  auto: boolean;
  /** todo — моя очередь, wait — ждет другого, done — проставлена */
  st: 'todo' | 'wait' | 'done';
  /** показать кнопку «Оценить» / «Изменить» */
  canAct: boolean;
}
