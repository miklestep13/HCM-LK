import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, inject, signal } from '@angular/core';
import {
  ADAPT_HR_FREE,
  ADAPT_HR_MENTOR,
  ADAPT_HR_PLANS,
  ADAPT_HR_TPLS,
  ADAPT_HR_TYPES,
  ADAPT_HR_WHO,
  AdaptHrPlan,
  AdaptHrStage,
  AdaptHrTask,
  AdaptHrTpl,
} from '../../../data/adapthr.data';
import { ConfirmService } from '../../../shared/ui/confirm/confirm.service';
import { DateField } from '../../../shared/ui/date-field/date-field';
import { Drawer } from '../../../shared/ui/drawer/drawer';
import { Field } from '../../../shared/ui/field/field';
import { FilterBar } from '../../../shared/ui/filter-bar/filter-bar';
import { Icon } from '../../../shared/ui/icon/icon';
import { PageHead } from '../../../shared/ui/page-head/page-head';
import { Pager, paginate } from '../../../shared/ui/pager/pager';
import { Select } from '../../../shared/ui/select/select';
import { StatCell } from '../../../shared/ui/stat-cell/stat-cell';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { CtSort } from '../../ctrack/ct-sort';
import { adaptPack } from '../../../core/adapt-pack';

/** Сегодня в демо — 30.09.2026 */
const TODAY = Date.UTC(2026, 8, 30);

interface Draft {
  id: string;
  fresh: boolean;
  name: string;
  forWhom: string;
  scope: string;
  days: string;
  auto: boolean;
  author: string;
  uses: number;
  mentor: string;
  stages: AdaptHrStage[];
}

let seq = 0;
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${++seq}`;

const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

const stamp = (s: string): number => {
  const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(s.trim());
  return m ? Date.UTC(+m[3], +m[2] - 1, +m[1]) : NaN;
};

/**
 * Реестр адаптации HR: планы и шаблоны.
 * «Управление персоналом → Аттестация → Адаптации».
 * Шаблон собирается из этапов-вкладок, этап добавляется кнопкой «Добавить этап».
 */
@Component({
  selector: 'app-adapt-hr',
  imports: [PageHead, FilterBar, Select, Pager, Drawer, Field, DateField, Icon, StatCell, CtSort],
  templateUrl: './adapt-hr.html',
  styleUrl: './adapt-hr.scss',
  encapsulation: ViewEncapsulation.None,
  host: { class: 'pg pg-adapthr' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdaptHr {
  protected readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  /** полоска сценариев только в файле для коллеги */
  protected readonly pack = adaptPack;
  protected readonly packScenarios = [
    { id: 'plans', label: 'Список планов' },
    { id: 'run', label: 'В процессе' },
    { id: 'late', label: 'Просрочен' },
    { id: 'done', label: 'Выполнен' },
    { id: 'agree', label: 'На согласовании' },
    { id: 'newplan', label: 'Новый план' },
    { id: 'tpls', label: 'Шаблоны' },
    { id: 'tpl', label: 'Шаблон с этапами' },
    { id: 'newtpl', label: 'Новый шаблон' },
  ];

  protected readonly types = ADAPT_HR_TYPES;
  protected readonly who = ADAPT_HR_WHO;
  protected readonly mentors = ADAPT_HR_MENTOR;
  protected readonly cols = [
    { k: 'name', t: 'Сотрудник', num: false },
    { k: 'type', t: 'Тип плана', num: false },
    { k: 'status', t: 'Статус', num: false },
    { k: 'start', t: 'Дата начала', num: false },
    { k: 'end', t: 'Дата окончания', num: false },
    { k: 'probation', t: 'Испытательный срок', num: false },
    { k: 'progress', t: 'Прогресс', num: true },
    { k: 'role', t: 'Моя роль', num: false },
  ];

  protected readonly tab = signal<'plans' | 'tpls'>('plans');
  protected readonly plans = signal<AdaptHrPlan[]>(copy(ADAPT_HR_PLANS));
  protected readonly tpls = signal<AdaptHrTpl[]>(copy(ADAPT_HR_TPLS));
  protected readonly q = signal('');
  protected readonly tq = signal('');
  protected readonly plansOpen = signal(false);
  protected readonly tplsOpen = signal(false);
  protected readonly view = signal('');
  protected readonly kind = signal('');
  protected readonly assign = signal('');
  protected readonly sort = signal<{ k: string; d: 1 | -1 }>({ k: 'name', d: 1 });

  protected readonly draft = signal<Draft | null>(null);
  protected readonly planId = signal<string | null>(null);
  protected readonly stage = signal(0);

  protected readonly planOpen = signal(false);
  protected readonly stageOpen = signal(false);
  protected readonly taskOpen = signal(false);
  protected readonly stageAt = signal<number | null>(null);

  protected readonly pEmp = signal('');
  protected readonly pType = signal(ADAPT_HR_TYPES[0]);
  protected readonly pTpl = signal('Без шаблона');
  protected readonly pStart = signal('');
  protected readonly pEnd = signal('');
  protected readonly pProb = signal('');

  protected readonly sName = signal('');
  protected readonly sDays = signal('5 рабочих дней');
  protected readonly tName = signal('');
  protected readonly tResult = signal('');
  protected readonly tWho = signal(ADAPT_HR_WHO[0]);

  protected readonly screen = computed(() => (this.draft() ? 'tpl' : this.planId() ? 'plan' : 'list'));
  protected readonly lateN = computed(() => this.plans().filter((p) => p.overdue).length);
  protected readonly runN = computed(() => this.plans().filter((p) => p.status === 'В процессе').length);
  protected readonly tplNames = computed(() => ['Без шаблона', ...this.tpls().map((t) => t.name)]);
  protected readonly free = computed(() => ADAPT_HR_FREE.filter((p) => !this.plans().some((r) => r.name === p.name)));
  protected readonly freeNames = computed(() => this.free().map((p) => p.name));

  protected readonly rows = computed(() => {
    const q = this.q().trim().toLowerCase();
    const view = this.view();
    const kind = this.kind();
    let list = this.plans().filter((p) => {
      if (kind && p.type !== kind) return false;
      if (view === 'Мои' && !p.role) return false;
      if (view === 'Активные' && (p.overdue || p.status === 'Выполнено')) return false;
      if (view === 'Завершенные' && p.status !== 'Выполнено') return false;
      if (view === 'Просроченные' && !p.overdue) return false;
      if (!q) return true;
      return (p.name + ' ' + p.post + ' ' + p.type).toLowerCase().includes(q);
    });
    const { k, d } = this.sort();
    list = [...list].sort((a, b) => d * this.cmp(a, b, k));
    return list;
  });

  protected readonly pg = paginate(() => this.rows());

  protected readonly cards = computed(() => {
    const q = this.tq().trim().toLowerCase();
    const assign = this.assign();
    return this.tpls().filter((t) => {
      if (assign === 'Автоматически' && !t.auto) return false;
      if (assign === 'Вручную' && t.auto) return false;
      if (!q) return true;
      return (t.name + ' ' + t.forWhom + ' ' + t.scope).toLowerCase().includes(q);
    });
  });

  protected readonly opened = computed(() => this.plans().find((p) => p.id === this.planId()) ?? null);
  protected readonly openedTpl = computed(() => {
    const p = this.opened();
    if (!p) return null;
    return this.tpls().find((t) => t.name === p.tpl) ?? null;
  });

  protected showLate(): void {
    this.draft.set(null);
    this.planId.set(null);
    this.tab.set('plans');
    this.view.set('Просроченные');
    this.plansOpen.set(true);
  }

  /** сценарий в файле для коллеги: список, карточки планов, создание и редактор этапов */
  protected showPack(id: string): void {
    this.planOpen.set(false);
    this.stageOpen.set(false);
    this.taskOpen.set(false);
    this.q.set('');
    this.tq.set('');
    this.view.set('');
    this.kind.set('');
    this.assign.set('');
    this.stage.set(0);
    if (id === 'newtpl') {
      this.freshTpl();
      return;
    }
    this.draft.set(null);
    this.planId.set(null);
    this.tab.set(id === 'tpls' || id === 'tpl' ? 'tpls' : 'plans');
    if (id === 'newplan') {
      this.planOpen.set(true);
      return;
    }
    if (id === 'tpl') {
      const tpl = this.tpls().find((t) => t.id === 't-new');
      if (tpl) this.openTpl(tpl);
      return;
    }
    const planId = ({ run: 'p-ershov', late: 'p-morozova', done: 'p-guseva', agree: 'p-panova' } as Record<string, string>)[id];
    const plan = planId ? this.plans().find((p) => p.id === planId) : undefined;
    if (plan) this.openPlan(plan);
  }

  protected packOn(): string {
    if (this.planOpen()) return 'newplan';
    const draft = this.draft();
    if (draft?.fresh) return 'newtpl';
    if (draft) return 'tpl';
    const id = this.planId();
    if (id === 'p-ershov') return 'run';
    if (id === 'p-morozova') return 'late';
    if (id === 'p-guseva') return 'done';
    if (id === 'p-panova') return 'agree';
    return this.tab() === 'tpls' ? 'tpls' : 'plans';
  }

  protected sortBy(k: string, e: Event): void {
    e.stopPropagation();
    const s = this.sort();
    this.sort.set(s.k === k ? { k, d: s.d > 0 ? -1 : 1 } : { k, d: 1 });
    this.pg.page.set(0);
  }

  protected colClass(c: { k: string; num: boolean }): string {
    return `ahr-c-${c.k}${c.num ? ' num' : ''}`;
  }

  protected tone(status: string): string {
    if (status === 'Выполнено') return 'ok';
    if (status === 'Просрочен') return 'dg';
    if (status === 'В процессе') return 'warn';
    if (status === 'На согласовании') return 'info';
    return 'vt';
  }

  protected bar(p: AdaptHrPlan): string {
    if (p.status === 'Выполнено') return 'ok';
    if (p.overdue) return 'dg';
    return 'warn';
  }

  protected pct(p: AdaptHrPlan): number {
    return p.total ? Math.round((p.done / p.total) * 100) : 0;
  }

  protected tasksOf(t: AdaptHrTpl): number {
    return t.stages.reduce((n, s) => n + s.tasks.length, 0);
  }

  protected plural(n: number, one: string, few: string, many: string): string {
    const m = n % 100;
    const m10 = n % 10;
    if (m > 10 && m < 20) return `${n} ${many}`;
    if (m10 === 1) return `${n} ${one}`;
    if (m10 > 1 && m10 < 5) return `${n} ${few}`;
    return `${n} ${many}`;
  }

  protected openPlan(p: AdaptHrPlan): void {
    this.planId.set(p.id);
    this.stage.set(0);
  }

  protected closePlan(): void {
    this.planId.set(null);
  }

  /** Ершов: 6 + 2 выполнено, третье задание второй недели просрочено, в третьей неделе выполнено первое */
  protected taskState(plan: AdaptHrPlan, flat: number): 'done' | 'late' | 'open' {
    if (plan.id === 'p-ershov') {
      if (flat === 8) return 'late';
      if (flat < 8 || flat === 9) return 'done';
      return 'open';
    }
    if (flat < plan.done) return 'done';
    if (plan.overdue && flat === plan.done) return 'late';
    return 'open';
  }

  protected flatIndex(stages: AdaptHrStage[], si: number, ti: number): number {
    let n = ti;
    for (let i = 0; i < si; i++) n += stages[i].tasks.length;
    return n;
  }

  protected async dropPlan(p: AdaptHrPlan, e?: Event): Promise<void> {
    e?.stopPropagation();
    const ok = await this.confirm.ask({
      title: 'Удалить план?',
      text: `План сотрудника **${p.name}** будет удален из реестра.`,
      ok: 'Удалить',
      danger: true,
    });
    if (!ok) return;
    this.plans.update((list) => list.filter((r) => r.id !== p.id));
    if (this.planId() === p.id) this.planId.set(null);
    this.toast.show('План удален', p.name);
  }

  protected createPlan(): void {
    const person = this.free().find((p) => p.name === this.pEmp());
    if (!person) {
      this.toast.show('Выберите сотрудника', 'В списке те, у кого плана еще нет');
      return;
    }
    const start = stamp(this.pStart());
    const end = stamp(this.pEnd());
    const prob = stamp(this.pProb());
    if (Number.isNaN(start) || Number.isNaN(end) || Number.isNaN(prob)) {
      this.toast.show('Укажите даты', 'Дата начала, дата окончания и испытательный срок');
      return;
    }
    const tplName = this.pTpl() === 'Без шаблона' ? '' : this.pTpl();
    const tpl = this.tpls().find((t) => t.name === tplName);
    const total = tpl ? this.tasksOf(tpl) : 0;
    const overdue = end < TODAY;
    const row: AdaptHrPlan = {
      id: uid('p'),
      name: person.name,
      post: person.post,
      av: person.av,
      type: this.pType(),
      status: overdue ? 'Просрочен' : 'Создан',
      start: this.pStart().trim(),
      end: this.pEnd().trim(),
      probation: this.pProb().trim(),
      done: 0,
      total,
      role: 'HR-партнер',
      overdue,
      tpl: tplName,
    };
    this.plans.update((list) => [row, ...list]);
    if (tpl) this.tpls.update((list) => list.map((t) => (t.id === tpl.id ? { ...t, uses: t.uses + 1 } : t)));
    this.planOpen.set(false);
    this.pEmp.set('');
    this.pStart.set('');
    this.pEnd.set('');
    this.pProb.set('');
    this.pg.page.set(0);
    this.toast.show('План создан', person.name);
    this.openPlan(row);
  }

  protected freshTpl(): void {
    this.planId.set(null);
    this.stage.set(0);
    this.draft.set({
      id: uid('t'),
      fresh: true,
      name: '',
      forWhom: '',
      scope: '',
      days: '3 недели',
      auto: false,
      author: 'Смирнова В. О.',
      uses: 0,
      mentor: ADAPT_HR_MENTOR[0],
      stages: [
        { id: uid('s'), name: 'Первая неделя', days: '5 рабочих дней', tasks: [] },
        { id: uid('s'), name: 'Вторая неделя', days: '5 рабочих дней', tasks: [] },
        { id: uid('s'), name: 'Третья неделя', days: '5 рабочих дней', tasks: [] },
      ],
    });
  }

  protected openTpl(t: AdaptHrTpl): void {
    this.planId.set(null);
    this.stage.set(0);
    this.draft.set({ ...copy(t), fresh: false });
  }

  protected closeTpl(): void {
    this.draft.set(null);
    this.tab.set('tpls');
  }

  protected patch(fn: (d: Draft) => void): void {
    const d = this.draft();
    if (!d) return;
    const next = copy(d);
    fn(next);
    this.draft.set(next);
  }

  protected setDraft(key: 'name' | 'forWhom' | 'scope' | 'days', value: string): void {
    this.patch((d) => {
      d[key] = value;
    });
  }

  protected setMentor(value: string): void {
    this.patch((d) => {
      d.mentor = value;
    });
  }

  protected setAuto(value: boolean): void {
    this.patch((d) => {
      d.auto = value;
    });
  }

  protected cur(): AdaptHrStage | null {
    const d = this.draft();
    if (!d?.stages.length) return null;
    return d.stages[Math.min(this.stage(), d.stages.length - 1)] ?? null;
  }

  protected stageIndex(t: AdaptHrTpl): number {
    const i = this.stage();
    return i >= 0 && i < t.stages.length ? i : 0;
  }

  protected planStage(t: AdaptHrTpl): AdaptHrStage | null {
    return t.stages[this.stageIndex(t)] ?? null;
  }

  protected saveTpl(): void {
    const d = this.draft();
    if (!d) return;
    const name = d.name.trim();
    if (!name) {
      this.toast.show('Укажите название шаблона');
      return;
    }
    if (!d.stages.length) {
      this.toast.show('Добавьте хотя бы один этап');
      return;
    }
    const prev = this.tpls().find((t) => t.id === d.id);
    const saved: AdaptHrTpl = {
      id: d.id,
      name,
      forWhom: d.forWhom.trim() || 'Все новые сотрудники',
      scope: d.scope.trim() || 'АО «Меридиан Банк»',
      days: d.days.trim() || '3 недели',
      auto: d.auto,
      author: d.author,
      uses: d.uses,
      mentor: d.mentor,
      stages: d.stages,
    };
    this.tpls.update((list) => (prev ? list.map((t) => (t.id === saved.id ? saved : t)) : [saved, ...list]));
    if (prev && prev.name !== saved.name) {
      this.plans.update((list) => list.map((p) => (p.tpl === prev.name ? { ...p, tpl: saved.name } : p)));
    }
    this.draft.set(null);
    this.tab.set('tpls');
    this.toast.show(prev ? 'Шаблон сохранен' : 'Шаблон создан', name);
  }

  protected async delTpl(t?: AdaptHrTpl): Promise<void> {
    const d = t ?? this.draft();
    if (!d) return;
    const ok = await this.confirm.ask({
      title: 'Удалить шаблон?',
      text: `Шаблон **${d.name || 'без названия'}** будет удален. Планы, которые уже созданы по нему, останутся.`,
      ok: 'Удалить',
      danger: true,
    });
    if (!ok) return;
    this.tpls.update((list) => list.filter((x) => x.id !== d.id));
    if (this.draft()?.id === d.id) this.draft.set(null);
    this.tab.set('tpls');
    this.toast.show('Шаблон удален');
  }

  protected editStage(): void {
    const s = this.cur();
    if (!s) return;
    this.stageAt.set(this.stage());
    this.sName.set(s.name);
    this.sDays.set(s.days);
    this.stageOpen.set(true);
  }

  protected addStage(): void {
    this.stageAt.set(null);
    this.sName.set('');
    this.sDays.set('5 рабочих дней');
    this.stageOpen.set(true);
  }

  protected saveStage(): void {
    const name = this.sName().trim();
    if (!name) {
      this.toast.show('Укажите название этапа');
      return;
    }
    const days = this.sDays().trim() || '5 рабочих дней';
    const at = this.stageAt();
    if (at === null) {
      this.patch((d) => d.stages.push({ id: uid('s'), name, days, tasks: [] }));
      const n = this.draft()?.stages.length ?? 1;
      this.stage.set(n - 1);
    } else {
      this.patch((d) => {
        const s = d.stages[at];
        if (s) {
          s.name = name;
          s.days = days;
        }
      });
    }
    this.stageOpen.set(false);
  }

  protected async delStage(): Promise<void> {
    const d = this.draft();
    const s = this.cur();
    if (!d || !s) return;
    if (d.stages.length < 2) {
      this.toast.show('Нужен хотя бы один этап');
      return;
    }
    const ok = await this.confirm.ask({
      title: 'Удалить этап?',
      text: `Этап **${s.name}** и его задания будут удалены из шаблона.`,
      ok: 'Удалить',
      danger: true,
    });
    if (!ok) return;
    const at = this.stage();
    this.patch((draft) => draft.stages.splice(at, 1));
    this.stage.set(Math.max(0, at - 1));
  }

  protected addTask(): void {
    this.tName.set('');
    this.tResult.set('');
    this.tWho.set(ADAPT_HR_WHO[0]);
    this.taskOpen.set(true);
  }

  protected saveTask(): void {
    const name = this.tName().trim();
    if (!name) {
      this.toast.show('Укажите название задания');
      return;
    }
    const at = this.stage();
    const task: AdaptHrTask = { id: uid('a'), name, result: this.tResult().trim() || 'Задание выполнено', who: this.tWho() };
    this.patch((d) => d.stages[at]?.tasks.push(task));
    this.taskOpen.set(false);
  }

  protected async delTask(id: string): Promise<void> {
    const s = this.cur();
    const task = s?.tasks.find((t) => t.id === id);
    if (!task) return;
    const ok = await this.confirm.ask({
      title: 'Удалить задание?',
      text: `Задание **${task.name}** будет удалено из этапа.`,
      ok: 'Удалить',
      danger: true,
    });
    if (!ok) return;
    const at = this.stage();
    this.patch((d) => {
      const stage = d.stages[at];
      if (stage) stage.tasks = stage.tasks.filter((t) => t.id !== id);
    });
  }

  private cmp(a: AdaptHrPlan, b: AdaptHrPlan, k: string): number {
    if (k === 'progress') return this.pct(a) - this.pct(b) || a.name.localeCompare(b.name, 'ru');
    if (k === 'start' || k === 'end' || k === 'probation') return (stamp(a[k]) || 0) - (stamp(b[k]) || 0);
    const av = k === 'role' ? a.role || '—' : String(a[k as keyof AdaptHrPlan] ?? '');
    const bv = k === 'role' ? b.role || '—' : String(b[k as keyof AdaptHrPlan] ?? '');
    return av.localeCompare(bv, 'ru');
  }
}
