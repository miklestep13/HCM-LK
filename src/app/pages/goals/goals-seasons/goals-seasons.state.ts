import { Injectable, computed, inject, signal } from '@angular/core';
import { NavService } from '../../../core/navigation/nav.service';
import {
  GOAL_PERIOD_TYPES,
  GOAL_PROCEDURES,
  GOAL_SEASONS,
  GOAL_SEASONS_TODAY,
} from '../../../data/goals-hr.data';
import { plural } from '../../../data/org.data';
import {
  GoalProcedure,
  GoalProcedureStage,
  GoalSeason,
} from '../../../interface/goal';
import { ToastService } from '../../../shared/ui/toast/toast.service';

export type SeasonSortKey = 'name' | 'periodType' | 'period' | 'stage' | 'coverage' | 'people';

export interface SeasonView {
  season: GoalSeason;
  open: boolean;
  procedures: GoalProcedure[];
}

const parseRuDate = (s: string): number => {
  const [d, m, y] = s.split('.').map(Number);
  return new Date(y, (m || 1) - 1, d || 1).getTime();
};

const STATUS_LABEL: Record<string, string> = {
  Активна: 'active',
  Завершена: 'done',
  Черновик: 'draft',
};

@Injectable()
export class GoalsSeasonsState {
  private readonly nav = inject(NavService);
  private readonly toast = inject(ToastService);

  readonly q = signal('');
  readonly periodType = signal('');
  readonly status = signal('');
  readonly ftOpen = signal(false);

  readonly periodTypes = GOAL_PERIOD_TYPES;
  readonly statuses = Object.keys(STATUS_LABEL);

  readonly openIds = signal<string[]>(['s26']);
  readonly procedures = signal<GoalProcedure[]>(
    GOAL_PROCEDURES.map((p) => ({
      ...p,
      stages: p.stages ? p.stages.map((s) => ({ ...s })) : undefined,
      results: p.results ? ([...p.results] as [number, number, number]) : undefined,
    })),
  );

  readonly sort = signal<{ key: SeasonSortKey | ''; dir: 1 | -1 }>({ key: '', dir: 1 });
  readonly nextModalProcId = signal<string | null>(null);

  readonly nextModalProc = computed(() => {
    const id = this.nextModalProcId();
    return id ? (this.procedures().find((p) => p.id === id) ?? null) : null;
  });

  readonly seasons = computed<SeasonView[]>(() => {
    const query = this.q().trim().toLowerCase();
    const ptype = this.periodType();
    const stFilter = STATUS_LABEL[this.status()] ?? '';
    const open = new Set(this.openIds());
    const byId = new Map(this.procedures().map((p) => [p.id, p]));
    const { key, dir } = this.sort();

    return GOAL_SEASONS.map((season) => {
      let procs = season.procIds
        .map((id) => byId.get(id))
        .filter((p): p is GoalProcedure => !!p)
        .filter((p) => (!ptype || p.periodType === ptype) && (!stFilter || p.status === stFilter))
        .filter(
          (p) =>
            !query ||
            (p.name + ' ' + p.periodType + ' ' + this.stageLabel(p)).toLowerCase().includes(query),
        );

      if (key) {
        procs = [...procs].sort((a, b) => this.compare(a, b, key) * dir);
      }

      return {
        season,
        open: open.has(season.id),
        procedures: procs,
      };
    });
  });

  toggleSeason(id: string): void {
    this.openIds.update((list) =>
      list.includes(id) ? list.filter((x) => x !== id) : [...list, id],
    );
  }

  sortBy(key: SeasonSortKey): void {
    const cur = this.sort();
    this.sort.set({ key, dir: cur.key === key ? (-cur.dir as 1 | -1) : 1 });
  }

  sortAria(key: SeasonSortKey): string | null {
    const cur = this.sort();
    if (cur.key !== key) return null;
    return cur.dir > 0 ? 'ascending' : 'descending';
  }

  currentStageIndex(p: GoalProcedure): number {
    if (!p.stages?.length) return -1;
    if (p.stageIndex != null) return Math.min(p.stageIndex, p.stages.length - 1);
    const today = GOAL_SEASONS_TODAY.getTime();
    const idx = p.stages.findIndex((s) => parseRuDate(s.to) >= today);
    return idx >= 0 ? idx : p.stages.length - 1;
  }

  currentStage(p: GoalProcedure): GoalProcedureStage | null {
    if (!p.stages?.length) return null;
    const idx = this.currentStageIndex(p);
    return idx >= 0 ? p.stages[idx] : null;
  }

  nextStage(p: GoalProcedure): GoalProcedureStage | null {
    if (!p.stages?.length) return null;
    const idx = this.currentStageIndex(p);
    return idx >= 0 && idx + 1 < p.stages.length ? p.stages[idx + 1] : null;
  }

  stageLabel(p: GoalProcedure): string {
    if (p.status === 'active') return this.currentStage(p)?.name ?? 'Активна';
    if (p.status === 'done') return 'Завершена';
    return 'Черновик';
  }

  goalsCountText(n: number): string {
    return `${n} ${plural(n, 'цель', 'цели', 'целей')}`;
  }

  openGoals(): void {
    this.nav.go('goals');
  }

  newProcedure(e: Event, season: GoalSeason): void {
    e.stopPropagation();
    this.toast.show(
      `Новая процедура · ${season.name}`,
      'Откроется мастер: основное, участники, этапы и сроки, правила и шкала рейтинга.',
    );
  }

  remind(e: Event, p: GoalProcedure): void {
    e.stopPropagation();
    this.toast.show(
      'Напоминание отправлено',
      `Участникам процедуры «${p.name}» ушло письмо и задача.`,
    );
  }

  openNextModal(e: Event, p: GoalProcedure): void {
    e.stopPropagation();
    this.nextModalProcId.set(p.id);
  }

  closeNextModal(): void {
    this.nextModalProcId.set(null);
  }

  confirmNextStage(): void {
    const p = this.nextModalProc();
    if (!p) return;
    const curIdx = this.currentStageIndex(p);
    const next = this.nextStage(p);
    this.procedures.update((list) =>
      list.map((item) => {
        if (item.id !== p.id) return item;
        if (!next) {
          return { ...item, status: 'done', stageIndex: curIdx };
        }
        return { ...item, stageIndex: curIdx + 1 };
      }),
    );
    this.nextModalProcId.set(null);
    const targetName = next ? next.name : 'Завершение процедуры';
    this.toast.show(
      'Этап переведен',
      `Процедура «${p.name}» перешла на этап «${targetName}». Уведомления разосланы.`,
    );
  }

  continueSetup(e: Event, p: GoalProcedure): void {
    e.stopPropagation();
    this.toast.show(
      `Настройка: ${p.name}`,
      'Мастер откроется на шаге, где остановились.',
    );
  }

  showResults(e: Event, p: GoalProcedure): void {
    e.stopPropagation();
    const text = p.results
      ? `Выполнено ${p.results[0]}, частично ${p.results[1]}, не выполнено ${p.results[2]}. Охват ${p.coverage}%.`
      : 'Отчет по итогам откроется в разделе «Отчеты».';
    this.toast.show(p.name, text);
  }

  private compare(a: GoalProcedure, b: GoalProcedure, key: SeasonSortKey): number {
    switch (key) {
      case 'name':
        return a.name.localeCompare(b.name, 'ru');
      case 'periodType':
        return a.periodType.localeCompare(b.periodType, 'ru');
      case 'period':
        return parseRuDate(a.from) - parseRuDate(b.from);
      case 'stage':
        return this.stageLabel(a).localeCompare(this.stageLabel(b), 'ru');
      case 'coverage':
        return (a.status === 'draft' ? -1 : a.coverage) - (b.status === 'draft' ? -1 : b.coverage);
      case 'people':
        return a.people - b.people;
    }
  }
}
