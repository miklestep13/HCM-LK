import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { plural } from '../../../../data/org.data';
import { avCls } from '../../../../data/people.data';
import { GoalTypicalAssignMode } from '../../../../interface/goal';
import { Drawer } from '../../../../shared/ui/drawer/drawer';
import { EmpPick } from '../../../../shared/ui/emp-pick/emp-pick';
import { Field } from '../../../../shared/ui/field/field';
import { Seg } from '../../../../shared/ui/seg/seg';
import { Select } from '../../../../shared/ui/select/select';
import { GoalsTemplatesState, OrgPersonItem } from '../goals-templates.state';

const ASSIGN_MODES: { value: GoalTypicalAssignMode; label: string }[] = [
  { value: 'emp', label: 'Сотрудники' },
  { value: 'unit', label: 'Подразделение' },
  { value: 'pos', label: 'Должность' },
  { value: 'all', label: 'Вся компания' },
];

/** Сайдбар назначения типовой цели (glTplApply прототипа) */
@Component({
  selector: 'app-goals-templates-assign',
  imports: [Drawer, Seg, Field, EmpPick, Select],
  template: `
    <app-drawer
      [title]="s.assignTarget() ? 'Назначить цель «' + s.assignTarget()!.title + '»' : ''"
      okLabel="Назначить"
      wide
      [open]="!!s.assignTarget()"
      (openChange)="$event ? null : s.closeAssign()"
      (ok)="submit()"
    >
      @if (s.assignTarget(); as t) {
        <div class="gt-asg">
          <div class="cusum">
            Цель придет в карту с весом <b>{{ t.weight }}%</b> в группе «{{ t.group }}». Сотрудник не сможет ее удалить и изменить вес.
          </div>

          <app-seg [options]="modes" [value]="mode()" (valueChange)="setMode($event)" wide />

          @switch (mode()) {
            @case ('emp') {
              <app-field label="Сотрудники" [float]="false" required>
                <app-emp-pick [people]="s.pickPeople" [(value)]="pickedNames" />
              </app-field>
            }
            @case ('unit') {
              <app-field label="Подразделение" [float]="false" required>
                <app-select
                  placeholder="Выберите подразделение"
                  [options]="s.units"
                  [(value)]="pickedUnit"
                  [search]="true"
                />
              </app-field>
            }
            @case ('pos') {
              <app-field label="Должность" [float]="false" required>
                <app-select
                  placeholder="Выберите должность"
                  [options]="s.roles"
                  [(value)]="pickedRole"
                  [search]="true"
                />
              </app-field>
            }
          }

          <div class="cusum">
            @if (recipients().length) {
              Цель получат <b>{{ recipientsText() }}</b>.
              <div class="gt-ppl">
                @for (p of recipients().slice(0, 10); track p.id) {
                  <span class="gt-pill">
                    <span class="av" [class]="av(p)"></span>
                    <span>{{ p.shortName }}</span>
                  </span>
                }
                @if (recipients().length > 10) {
                  <span class="gt-pill gt-more">и еще {{ recipients().length - 10 }}</span>
                }
              </div>
            } @else {
              Никто не выбран.
            }
          </div>

          <app-field label="Вышестоящая цель" [float]="false">
            <app-select
              [options]="s.parentGoals"
              [(value)]="parentGoal"
              [search]="true"
            />
          </app-field>

          <app-field label="Кто согласует" [float]="false">
            <app-select
              [options]="s.approvers"
              [(value)]="approver"
              [search]="true"
            />
          </app-field>
        </div>
      }
    </app-drawer>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GoalsTemplatesAssign {
  protected readonly s = inject(GoalsTemplatesState);
  protected readonly modes = ASSIGN_MODES;

  protected readonly mode = signal<GoalTypicalAssignMode>('emp');
  protected readonly pickedNames = signal<string[]>([]);
  protected readonly pickedUnit = signal('');
  protected readonly pickedRole = signal('');
  protected readonly parentGoal = signal('Без вышестоящей цели');
  protected readonly approver = signal('По оргструктуре сотрудника');

  constructor() {
    effect(() => {
      if (this.s.assignTarget()) {
        this.mode.set('emp');
        this.pickedNames.set([]);
        this.pickedUnit.set('');
        this.pickedRole.set('');
        this.parentGoal.set('Без вышестоящей цели');
        this.approver.set('По оргструктуре сотрудника');
      }
    });
  }

  protected readonly recipients = computed<OrgPersonItem[]>(() => {
    switch (this.mode()) {
      case 'emp': {
        const picked = new Set(this.pickedNames());
        return this.s.people.filter((p) => picked.has(p.name));
      }
      case 'unit': {
        const u = this.pickedUnit();
        return u ? this.s.people.filter((p) => p.unit === u) : [];
      }
      case 'pos': {
        const r = this.pickedRole();
        return r ? this.s.people.filter((p) => p.role === r) : [];
      }
      case 'all':
        return this.s.people;
    }
  });

  protected readonly recipientsText = computed(() => {
    const n = this.recipients().length;
    return `${n} ${plural(n, 'сотрудник', 'сотрудника', 'сотрудников')}`;
  });

  protected setMode(m: GoalTypicalAssignMode): void {
    this.mode.set(m);
  }

  protected av(p: OrgPersonItem): string {
    return avCls(p.name, p.av);
  }

  protected submit(): void {
    const t = this.s.assignTarget();
    if (!t) return;
    this.s.applyAssign(t, this.recipients(), this.mode());
  }
}
