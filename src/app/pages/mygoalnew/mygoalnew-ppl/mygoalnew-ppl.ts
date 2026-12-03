import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { iprPl } from '../../../core/demo/ipr-store.service';
import { GOAL_PEOPLE, GOAL_PROLES, MAP_PERIOD } from '../../../data/goals.data';
import { GoalPerson } from '../../../interface/goal';
import { Member, MemberField } from '../../../interface/member';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { Members } from '../../../widgets/members/members';
import { MygoalnewState } from '../mygoalnew.state';

/**
 * «Участники»: исполнитель и заказчики (сотрудник и вес; роль у заказчика фиксирована) и «Распределить поровну».
 * Список — общий виджет «Участники» (widgets/members) с правкой в строке; вид — таблица или карточки, переключается в dev-панели.
 */
@Component({
  selector: '[mygoalnew-ppl]',
  imports: [Members],
  template: `
    <div class="ch">
      <h3>Участники</h3>
      <span class="chip">{{ 1 + s.ppl().length }}</span>
      <span class="glpbtns">
        @if (s.ppl().length) {
          <button class="btn raised glpeq" (click)="spread()">Распределить поровну</button>
        }
</span
      >
    </div>
    <div class="cb">
      <app-members
        edit="inline"
        [newRow]="newRow"
        [view]="s.pview() === 'cmp' ? 'cards' : 'table'"
        [fields]="fields"
        [roles]="roles"
        [pool]="pool"
        [people]="rows()"
        (peopleChange)="set($event)"
        [sub]="sub"
        empty="Добавьте хотя бы одного заказчика."
        (removed)="removed($event)"
      />
    </div>
  `,
  host: { class: 'c mb glpw' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MygoalnewPpl {
  protected readonly s = inject(MygoalnewState);
  private readonly toast = inject(ToastService);
  protected readonly roles = GOAL_PROLES;
  protected readonly pool = GOAL_PEOPLE;
  protected readonly fields: MemberField[] = ['av', 'name', 'pos', 'role', 'w'];
  protected readonly sum = this.s.pplSum;
  /** исполнитель — первой строкой, без правки и веса; дальше — заказчики */
  protected readonly rows = computed<Member[]>(() => [{ ...this.s.exe(), role: 'Исполнитель', w: null, lock: true }, ...this.s.ppl()]);
  protected readonly sub = (p: Member) => {
    const t = (p as GoalPerson).team;
    return t ? t.cnt + ' ' + iprPl(t.cnt, 'сотрудник', 'сотрудника', 'сотрудников') + ' · оценка — среднее по команде' : p.pos;
  };
  protected set(list: Member[]): void {
    this.s.ppl.set(list.filter((m) => !m.lock) as GoalPerson[]);
    this.s.err.set('');
  }
  /** новая строка («Добавить участника» под списком): заказчик, остаток веса, период исполнителя */
  protected readonly newRow = (): Partial<Member> => {
    const ex = this.s.exe();
    // у участника цели есть период участия (from / to) — сверх полей Member
    const row = { role: 'Заказчик', w: Math.max(0, 100 - this.sum()) || '', from: ex.from || MAP_PERIOD.from, to: ex.to || MAP_PERIOD.to };
    return row;
  };
  protected removed(p: Member): void {
    if (p.n) this.toast.show('Оценивающий убран', p.n + (p.w ? '. Освободилось ' + p.w + '% веса.' : '.'));
  }
  protected spread(): void {
    const n = this.s.ppl().length, base = Math.floor(100 / n);
    this.s.ppl.update((l) => l.map((p, i) => ({ ...p, w: base + (i < 100 - base * n ? 1 : 0) })));
  }
}
