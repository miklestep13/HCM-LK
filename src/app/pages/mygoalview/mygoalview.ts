import { ChangeDetectionStrategy, Component, OnDestroy, ViewEncapsulation, computed, effect, inject, input, untracked } from '@angular/core';
import { goalEvalPhase, goalForm, goalToday } from '../../core/demo/goals-store.service';
import { DevControl, DevPanelService, devValue } from '../../core/layout/dev-panel/dev-panel.service';
import { NavService } from '../../core/navigation/nav.service';
import { GOAL_STAGES } from '../../interface/goal';
import { ConfirmService } from '../../shared/ui/confirm/confirm.service';
import { PageHead } from '../../shared/ui/page-head/page-head';
import { ToastService } from '../../shared/ui/toast/toast.service';
import { MygoalviewHead } from './mygoalview-head/mygoalview-head';
import { MygoalviewMeas } from './mygoalview-meas/mygoalview-meas';
import { MygoalviewPpl } from './mygoalview-ppl/mygoalview-ppl';
import { MygoalviewRates } from './mygoalview-rates/mygoalview-rates';
import { MygoalviewState } from './mygoalview.state';

/**
 * «Цели → Просмотр цели / Проставление оценки»: шапка цели и блоки по этапу карты.
 * Клик по названию цели на карте всегда открывает просмотр (mode=view);
 * клик по кнопке проставления оценки (checkSquare) — режим «Проставление оценки» (mode=grade) с футером Отмена / Сохранить.
 * Из HR (?hr=1) — всегда руководитель, сотрудник в шапке, «Назад» к /goals.
 */
@Component({
  selector: 'app-mygoalview',
  imports: [PageHead, MygoalviewHead, MygoalviewPpl, MygoalviewMeas, MygoalviewRates],
  template: `
    <app-page-head
      [title]="s.grading() ? 'Проставление оценки' : 'Просмотр цели'"
      [backTo]="fromHr() ? 'goals' : 'mygoals'"
      [backLabel]="fromHr() ? 'К списку целей' : 'К карте целей'"
    >
      @if (canEdit()) {
        <span class="objacts">
          <button class="btn dng" (click)="remove()">Удалить</button>
          <button class="btn raised" (click)="edit()">Редактировать</button>
        </span>
      }
    </app-page-head>
    @if (s.goal(); as g) {
      <div mygoalview-head [showEmp]="fromHr() || s.demo.goalRole() === 'mgr'"></div>
      @switch (s.mode()) {
        @case ('self') {
          <div mygoalview-meas></div>
          <div mygoalview-ppl collapsed></div>
          <div mygoalview-rates></div>
        }
        @case ('cust') {
          <div mygoalview-meas></div>
          <div mygoalview-ppl collapsed></div>
          <div mygoalview-rates></div>
        }
        @default {
          <div mygoalview-meas></div>
          <div mygoalview-ppl [collapsed]="s.mode() === 'res'"></div>
          @if (s.mode() === 'res') {
            <div mygoalview-rates></div>
          }
        }
      }
      @if (s.grading()) {
        <div class="c ipisl glgradef">
          <div class="ipff">
            <button class="btn raised" type="button" (click)="cancelGrading()">Отмена</button>
            <button class="btn pri" type="button" (click)="saveGrading()">Сохранить</button>
          </div>
        </div>
      }
    }
  `,
  styleUrl: './mygoalview.scss',
  encapsulation: ViewEncapsulation.None,
  providers: [MygoalviewState],
  host: { class: 'pg pg-mygoalview', '[class.glgvro]': "s.mode() === 'self' || s.mode() === 'cust'" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Mygoalview implements OnDestroy {
  protected readonly s = inject(MygoalviewState);
  private readonly nav = inject(NavService);
  private readonly dev = inject(DevPanelService);
  /** цель (параметр адреса) */
  readonly gl = input('');
  /** grade — режим «Проставление оценки», view — просмотр цели */
  readonly mode = input('');
  /** этап карты (параметр адреса) */
  readonly ev = input('');
  /** из HR-реестра «Цели» (?hr=1): руководитель, сотрудник в шапке, «Назад» к /goals */
  readonly hr = input('');
  protected readonly fromHr = computed(() => this.hr() === '1');
  protected readonly canEdit = computed(() => ['draft', 'appr'].includes(this.s.stage()));
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private lastGradeKey = '';
  private backPage(): string {
    return this.fromHr() ? 'goals' : 'mygoals';
  }

  constructor() {
    effect(() => {
      const ev = this.ev();
      if (!ev) return;
      untracked(() => {
        if (ev === 'self') {
          this.s.demo.goalRole.set('emp');
          this.s.demo.goalStage.set('self');
        } else if (ev === 'cust') {
          this.s.demo.goalRole.set('mgr');
          this.s.demo.goalStage.set('cust');
        } else if (ev === 'draft' || ev === 'plan' || ev === 'fin') {
          this.s.demo.goalStage.set(ev);
        }
      });
    });
    effect(() => {
      const hr = this.fromHr();
      untracked(() => {
        if (hr) this.s.demo.goalRole.set('mgr');
      });
    });
    // демо-данные этапа, выбор цели и вход в режим проставления оценки
    effect(() => {
      const id = this.gl(),
        m = this.mode(),
        st = this.s.stage();
      untracked(() => {
        this.s.store.prepare(st);
        this.s.id.set(id);
        this.s.kind.set('');
        if (id) this.s.initSelf();
        const wantGrade = (m === 'grade' || m === 'edit') && ['self', 'cust', 'wait'].includes(st);
        const key = id + '|' + st;
        if (wantGrade) {
          if (!this.s.grading() || this.lastGradeKey !== key) {
            this.lastGradeKey = key;
            this.s.startGrading();
          }
        } else {
          this.lastGradeKey = '';
          this.s.clearSnap();
        }
      });
    });
    effect((onCleanup) => {
      const c: DevControl[] = [
        {
          id: 'goalStage',
          label: 'Статус карты целей',
          options: GOAL_STAGES.map((x) => ({ value: x.value, label: x.label })),
          value: this.s.demo.goalStatus,
        },
      ];
      if (!this.fromHr())
        c.push({
          id: 'goalRole',
          label: 'Роль',
          options: [
            { value: 'emp', label: 'Сотрудник' },
            { value: 'mgr', label: 'Руководитель' },
          ],
          value: this.s.demo.goalRole,
        });
      onCleanup(this.dev.register(...c));
    });
    // демо: та же цель как количественная / качественная / бинарная — в просмотре и результатах
    effect((onCleanup) => {
      if (this.s.mode() === 'self' || this.s.mode() === 'cust') return;
      onCleanup(
        this.dev.register({
          id: 'goalKind',
          label: 'Тип измерения',
          options: [
            { value: 'num', label: 'Количественная' },
            { value: 'txt', label: 'Качественная' },
            { value: 'str', label: 'Бинарная' },
          ],
          value: devValue<string>(
            () => this.s.F().kind,
            (v) => this.s.kind.set(v),
          ),
        }),
      );
    });
  }

  ngOnDestroy(): void {
    if (this.s.grading()) this.s.discardGrading();
  }

  protected cancelGrading(): void {
    this.s.discardGrading();
    this.nav.go(this.backPage());
  }

  protected saveGrading(): void {
    const g = this.s.goal();
    if (!g) {
      this.s.clearSnap();
      this.nav.go(this.backPage());
      return;
    }
    const st = this.s.stage();
    if (st === 'self') {
      if (!g.self?.o) {
        this.toast.show('Нет оценки', 'Проставьте самооценку в таблице, чтобы сохранить.');
        return;
      }
      if (goalForm(g).kind !== 'txt' && !g.fin?.o) {
        this.s.store.update(g.id, {
          fin: { o: g.self.o, n: g.self.n, fact: g.self.fact ?? null, saved: false },
        });
      }
      this.s.clearSnap();
      this.toast.show('Самооценка сохранена', 'Статус цели изменен на «Ожидание итоговой оценки».');
      this.nav.go(this.backPage());
      return;
    }
    if (st === 'cust') {
      if (g.fin?.o && !g.fin.saved) {
        this.s.store.update(g.id, {
          fin: { ...g.fin, d: g.fin.d || goalToday(), saved: true },
        });
      }
      const cur = this.s.goal()!;
      if (!cur.fin?.o || !cur.fin.saved) {
        this.toast.show('Нет оценки', 'Проставьте оценку в таблице, чтобы сохранить.');
        return;
      }
      this.s.clearSnap();
      const done = goalEvalPhase(cur) === 'done';
      this.toast.show(
        'Оценка сохранена',
        done ? 'Итоговая оценка подтверждена, статус цели — «Завершено».' : 'Итоговая оценка подтверждена.',
      );
      this.nav.go(this.backPage());
      return;
    }
    this.s.clearSnap();
    this.nav.go(this.backPage());
  }

  protected edit(): void {
    this.nav.go('mygoalnew', { edit: this.s.id() });
  }
  protected async remove(): Promise<void> {
    const g = this.s.goal()!;
    if (!(await this.confirm.ask({ title: 'Удалить цель?', text: '«' + g.t + '» будет убрана из карты. Действие нельзя отменить.', ok: 'Удалить', danger: true }))) return;
    this.s.store.remove(g.id);
    this.toast.show('Цель удалена', 'Карта обновлена.');
    this.nav.go(this.backPage());
  }
}
