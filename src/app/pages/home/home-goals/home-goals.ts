import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  effect,
  inject,
  untracked,
} from '@angular/core';
import { Card } from '../../../shared/ui/card/card';
import { ListItem } from '../../../shared/ui/list-item/list-item';
import { StatCell } from '../../../shared/ui/stat-cell/stat-cell';
import { PlanSummary } from '../../../widgets/plan-summary/plan-summary';
import { NavService } from '../../../core/navigation/nav.service';
import { DemoState } from '../../../core/demo/demo-state.service';
import {
  GoalsStore,
  goalAvgLetter,
  goalOrder,
  goalState,
} from '../../../core/demo/goals-store.service';
import { GOAL_STAGES, Grade, ProtoGoal, goalStatusOf } from '../../../interface/goal';
import { BadgeData, Tone } from '../../../interface/common';
import { gradeLabel } from '../../../data/grades';

/**
 * Блок «Карта целей» на главной: шапка карты (период, статус, прогресс по целям в статусе «Завершено»)
 * и перечень целей из GoalsStore, синхронизированный со статусом карты целей.
 */
@Component({
  selector: 'app-home-goals',
  imports: [Card, ListItem, StatCell, PlanSummary],
  templateUrl: './home-goals.html',
  styleUrl: './home-goals.scss',
  encapsulation: ViewEncapsulation.None,
  host: { class: 'hm-goals' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeGoals {
  protected readonly nav = inject(NavService);
  private readonly demo = inject(DemoState);
  private readonly store = inject(GoalsStore);
  protected readonly period = this.store.period;
  protected readonly goals = computed(() => goalOrder(this.store.current()));
  protected readonly stage = computed(() =>
    GOAL_STAGES.find((s) => s.value === goalStatusOf(this.demo.goalStage()))!,
  );
  protected readonly isFinal = computed(() => this.demo.goalStage() === 'fin');
  /** прогресс двигается только по целям в статусе «Завершено» */
  protected readonly doneN = computed(
    () => this.goals().filter((g) => goalState(g, this.demo.goalStage())[1] === 'Завершено').length,
  );
  protected readonly progress = computed(() =>
    this.goals().length ? Math.round((this.doneN() / this.goals().length) * 100) : 0,
  );
  protected readonly progressTone = computed<Tone>(() =>
    this.doneN() === this.goals().length && this.goals().length ? 'ok' : '',
  );
  protected readonly caption = computed(
    () => 'Закрыто ' + this.doneN() + ' из ' + this.goals().length + ' целей',
  );
  protected readonly finalGrade = computed<Grade | ''>(() => {
    const L = this.goals();
    if (!L.length || !L.every((g) => g.fin?.o)) return '';
    return goalAvgLetter(L.map((g) => [g.fin!.o, +(g.w ?? 0) || 0])) as Grade;
  });
  protected readonly gradeLabel = gradeLabel;

  constructor() {
    effect(() => {
      const st = this.demo.goalStage();
      untracked(() => this.store.prepare(st));
    });
  }

  protected badgeOf(g: ProtoGoal): BadgeData {
    const [tone, text] = goalState(g, this.demo.goalStage());
    return { text, tone };
  }
}
