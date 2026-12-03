import { Injectable, computed, inject, signal } from '@angular/core';
import { DemoState } from '../../core/demo/demo-state.service';
import { GoalsStore, goalForm, goalScaleDef } from '../../core/demo/goals-store.service';
import { GOAL_TXT_SCALE } from '../../data/goals.data';
import { AttachFile } from '../../interface/attach';
import { GoalForm, GoalMark, ProtoGoal } from '../../interface/goal';

export type GoalViewMode = 'view' | 'self' | 'cust' | 'res';

interface GoalGradeSnap {
  id: string;
  self: GoalMark | null | undefined;
  fin: GoalMark | null | undefined;
  evs: Record<string, GoalMark> | undefined;
  resF: number | null | undefined;
}

const cloneSnap = <T>(v: T): T => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

/** Состояние страницы цели: цель, как она измеряется, этап карты и вид страницы. Общее для блоков. */
@Injectable()
export class MygoalviewState {
  readonly demo = inject(DemoState);
  readonly store = inject(GoalsStore);
  readonly id = signal('');
  /** открыта в режиме «Проставление оценки» (по кнопке checkSquare с карты целей) */
  readonly grading = signal(false);
  /** снимок оценок цели до входа в режим проставления — для отката по «Отмена» */
  private snap: GoalGradeSnap | null = null;
  /** демо: та же цель как количественная / качественная / бинарная */
  readonly kind = signal('');

  readonly goal = computed<ProtoGoal | undefined>(() => this.store.goals().find((g) => g.id === this.id()));
  readonly stage = computed(() => this.demo.goalStage());
  /** вид страницы: просмотр (до самооценки), самооценка, оценка заказчиков, результаты (отправлено и итог) */
  readonly mode = computed<GoalViewMode>(() => {
    const st = this.stage();
    return st === 'self' ? 'self' : st === 'cust' ? 'cust' : st === 'wait' || st === 'fin' ? 'res' : 'view';
  });
  readonly F0 = computed<GoalForm>(() => (this.goal() ? goalForm(this.goal()!) : { kind: 'num' }));
  readonly F = computed<GoalForm>(() => {
    const k = this.kind(), F0 = this.F0();
    if (this.mode() === 'self' || this.mode() === 'cust' || !k || k === F0.kind) return F0;
    if (k === 'txt') return { kind: 'txt', u: '', sc: 'Пятиуровневая (A–E)', vals: GOAL_TXT_SCALE, txt: 1 };
    if (k === 'str') return { kind: 'str', u: '', sc: 'Бинарная' };
    return { kind: 'num', u: '%', dir: 'up', sc: 'Пятиуровневая (A–E)', vals: goalScaleDef('Пятиуровневая (A–E)', 'up') };
  });
  /** демо-тип отличается от настоящего — данных оценки нет */
  readonly demoKind = computed(() => !!this.kind() && this.kind() !== this.F0().kind);
  /** самооценка (форма на этапе самооценки): буква, фактический результат, комментарий, документы */
  readonly self = signal<GoalMark>({ o: '', n: '' });
  readonly selfDocs = signal<AttachFile[]>([]);
  readonly selfErr = signal('');
  /** заполнить форму самооценки из цели */
  initSelf(): void {
    const S = this.goal()?.self;
    this.self.set({ o: S?.o || '', n: S?.n || '', fact: S?.fact ?? null, cm: S?.cm || '' });
    this.selfDocs.set((S?.docs || []).map((f) => ({ ...f }) as AttachFile));
    this.selfErr.set('');
  }

  /** войти в режим «Проставление оценки» и сохранить снимок для возможной отмены */
  startGrading(): void {
    const g = this.goal();
    this.grading.set(true);
    this.snap = g
      ? {
          id: g.id,
          self: cloneSnap(g.self),
          fin: cloneSnap(g.fin),
          evs: cloneSnap(g.evs),
          resF: g.resF,
        }
      : null;
  }

  /** откатить правки оценок к снимку и выйти из режима проставления */
  discardGrading(): void {
    const sn = this.snap;
    this.snap = null;
    this.grading.set(false);
    if (!sn) return;
    this.store.update(sn.id, {
      self: cloneSnap(sn.self),
      fin: cloneSnap(sn.fin),
      evs: cloneSnap(sn.evs),
      resF: sn.resF,
    });
    this.initSelf();
  }

  /** завершить режим проставления (после сохранения или при переходе в просмотр) */
  clearSnap(): void {
    this.snap = null;
    this.grading.set(false);
  }

  /** единица: «%» или « Дни» */
  readonly us = computed(() => (this.F().u === '%' ? '%' : this.F().u ? ' ' + this.F().u : ''));
}
