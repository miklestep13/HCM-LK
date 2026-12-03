import { Injectable, computed, inject, signal } from '@angular/core';
import {
  GOAL_PARENT_OPTIONS,
  GOAL_TPL_FUNC_TONE,
  GOAL_TYPICAL_TEMPLATES,
} from '../../../data/goals-hr.data';
import { ORG, orgUnit, plural, shortFio } from '../../../data/org.data';
import {
  GoalTypicalAssignMode,
  GoalTypicalFunc,
  GoalTypicalKr,
  GoalTypicalTemplate,
} from '../../../interface/goal';
import { PickPerson } from '../../../shared/ui/emp-pick/emp-pick';
import { ToastService } from '../../../shared/ui/toast/toast.service';

export interface OrgPersonItem {
  id: string;
  name: string;
  shortName: string;
  role: string;
  unit: string;
  av: number;
  photo?: string;
}

const avNum = (av: string | undefined, idx: number): number => {
  const m = av?.match(/\d+/);
  return m ? Number(m[0]) : (idx % 8) + 1;
};

@Injectable()
export class GoalsTemplatesState {
  private readonly toast = inject(ToastService);

  readonly q = signal('');
  readonly func = signal('');
  readonly group = signal('');
  readonly ftOpen = signal(false);

  readonly templates = signal<GoalTypicalTemplate[]>(
    GOAL_TYPICAL_TEMPLATES.map((t) => ({
      ...t,
      krs: t.krs.map((k) => ({ ...k })),
    })),
  );

  readonly assignTargetId = signal<string | null>(null);

  readonly assignTarget = computed(() => {
    const id = this.assignTargetId();
    return id ? (this.templates().find((t) => t.id === id) ?? null) : null;
  });

  readonly funcs = computed(() =>
    Array.from(new Set(this.templates().filter((t) => !t.archived).map((t) => t.func))),
  );

  readonly groups = computed(() =>
    Array.from(new Set(this.templates().filter((t) => !t.archived).map((t) => t.group))),
  );

  readonly visible = computed(() => {
    const query = this.q().trim().toLowerCase();
    const fn = this.func();
    const gr = this.group();
    return this.templates().filter(
      (t) =>
        !t.archived &&
        (!fn || t.func === fn) &&
        (!gr || t.group === gr) &&
        (!query ||
          (t.title + ' ' + t.audience + ' ' + t.func + ' ' + t.group).toLowerCase().includes(query)),
    );
  });

  readonly people: OrgPersonItem[] = ORG.filter((o) => o.id !== 'ceo').map((o, idx) => ({
    id: o.id,
    name: o.name,
    shortName: shortFio(o.name),
    role: o.role,
    unit: orgUnit(o.id),
    av: avNum(o.av, idx),
    photo: o.photo,
  }));

  readonly pickPeople: PickPerson[] = this.people.map((p) => ({
    name: p.name,
    post: p.role,
    av: p.av,
  }));

  readonly units: string[] = Array.from(new Set(this.people.map((p) => p.unit).filter(Boolean)));
  readonly roles: string[] = Array.from(new Set(this.people.map((p) => p.role).filter(Boolean)));
  readonly parentGoals: string[] = ['Без вышестоящей цели', ...GOAL_PARENT_OPTIONS];
  readonly approvers: string[] = [
    'По оргструктуре сотрудника',
    ...ORG.filter((o) =>
      ORG.some((x) => x.parent === o.id),
    ).map((o) => `${shortFio(o.name)} · ${o.role}`),
  ];

  funcTone(fn: GoalTypicalFunc): string {
    return GOAL_TPL_FUNC_TONE[fn] ?? 'pay';
  }

  krCountText(n: number): string {
    return `${n} ${plural(n, 'показатель', 'показателя', 'показателей')}`;
  }

  usesText(n: number): string {
    return `${n} ${plural(n, 'раз', 'раза', 'раз')}`;
  }

  krTargetText(k: GoalTypicalKr): string {
    if (k.mode === 'bin') return 'да / нет';
    return `${k.start} → ${k.goal}${k.unit ? ' ' + k.unit : ''}`;
  }

  createNew(): void {
    this.toast.show(
      'Новая типовая цель',
      'Конструктор: формулировка, вес, показатели и фиксированные параметры для массового назначения.',
    );
  }

  duplicate(t: GoalTypicalTemplate): void {
    const copy: GoalTypicalTemplate = {
      ...t,
      id: 't' + Date.now(),
      title: `${t.title} (копия)`,
      author: 'Иванов П. С.',
      uses: 0,
      krs: t.krs.map((k) => ({ ...k })),
    };
    this.templates.update((list) => [...list, copy]);
    this.toast.show('Копия создана', `«${copy.title}» добавлена в библиотеку.`);
  }

  edit(t: GoalTypicalTemplate): void {
    this.toast.show(
      'Редактирование',
      `Изменения типовой цели «${t.title}» не затронут уже назначенные цели.`,
    );
  }

  archive(t: GoalTypicalTemplate): void {
    this.templates.update((list) =>
      list.map((item) => (item.id === t.id ? { ...item, archived: true } : item)),
    );
    this.toast.show(
      'Убрана в архив',
      'Назначенные ранее цели остались в картах сотрудников.',
    );
  }

  openAssign(t: GoalTypicalTemplate): void {
    this.assignTargetId.set(t.id);
  }

  closeAssign(): void {
    this.assignTargetId.set(null);
  }

  applyAssign(
    t: GoalTypicalTemplate,
    recipients: OrgPersonItem[],
    mode: GoalTypicalAssignMode,
  ): void {
    if (!recipients.length) {
      const msg =
        mode === 'emp'
          ? 'Выберите хотя бы одного сотрудника.'
          : mode === 'unit'
            ? 'Выберите подразделение.'
            : 'Выберите должность.';
      this.toast.show('Выберите получателей', msg);
      return;
    }
    this.templates.update((list) =>
      list.map((item) =>
        item.id === t.id ? { ...item, uses: item.uses + recipients.length } : item,
      ),
    );
    this.assignTargetId.set(null);
    this.toast.show(
      'Цель назначена',
      `«${t.title}» добавлена в карты ${recipients.length} ${plural(recipients.length, 'сотрудника', 'сотрудников', 'сотрудников')}.`,
    );
  }
}
