import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { goalNum, goalUnit } from '../../../core/demo/goals-store.service';
import { GOAL_BIN, GOAL_KINDS } from '../../../data/goals.data';
import { goalStatusOf } from '../../../interface/goal';
import { Icon } from '../../../shared/ui/icon/icon';
import { MygoalviewState } from '../mygoalview.state';
import { MygoalviewScale } from '../mygoalview-scale/mygoalview-scale';

/**
 * «Показатель и критерии»: тип и единица, плановый результат (количественная), шкала оценки.
 * Факт / результат бинарной и оценка — в сайдбаре блока «Оценка».
 * На «Периоде оценки» и «Завершена» — свёрнут по умолчанию.
 */
@Component({
  selector: '[mygoalview-meas]',
  imports: [Icon, MygoalviewScale],
  template: `
    @let F = s.F();
    <div class="ch">
      <button class="actb ipcol" [title]="cold() ? 'Развернуть' : 'Свернуть'" (click)="cold.set(!cold())"><app-icon name="chevSm" /></button>
      <h3>Показатель и критерии</h3>
    </div>
    <div class="cb">
      <div class="glvw">
        <div class="glvrow two">
          <div class="glvkv"><span class="l">Тип измерения</span>{{ kinds[F.kind] }}</div>
          @if (F.kind === 'num') {
            <div class="glvkv"><span class="l">Единица измерения</span>{{ u() || '—' }}</div>
          }
        </div>
        @if (F.kind === 'num') {
          <div class="glvrow two glvrf">
            <div class="glvkv"><span class="l">Плановый результат</span>{{ plan() }}</div>
          </div>
        }
        @if (F.kind === 'str') {
          <div class="glmsh glvmsh">Шкала оценки</div>
          <div class="glvkv"><span class="l">Шкала</span>Бинарная</div>
          <div class="glsct glbtbl">
            <div class="tw">
              <table class="tbl">
                <thead>
                  <tr><th style="width: 128px">Значение</th><th style="width: 280px">Описание</th><th>Критерий достижения</th></tr>
                </thead>
                <tbody>
                  @for (b of bin; track b[1]) {
                    <tr><td><span class="clbg" [class]="'g' + b[1]">{{ b[1] }}</span></td><td>{{ b[0] }}</td><td>{{ b[2] }}</td></tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        } @else {
          <div class="glmsh glvmsh">Шкала оценки</div>
          <div class="glvkv"><span class="l">Шкала</span>{{ F.sc || 'Пятиуровневая (A–E)' }}</div>
          <div mygoalview-scale></div>
        }
      </div>
    </div>
  `,
  host: { class: 'c mb glvmeas ipsect', '[class.ipcold]': 'cold()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MygoalviewMeas {
  protected readonly s = inject(MygoalviewState);
  protected readonly cold = signal(false);
  protected readonly kinds = GOAL_KINDS;
  protected readonly bin = GOAL_BIN;
  protected readonly g = computed(() => this.s.goal()!);
  protected readonly u = computed(() => goalUnit(this.s.F().u));
  protected readonly us = computed(() => (this.u() === '%' ? '%' : ' ' + this.u()));
  protected readonly plan = computed(() => {
    const F = this.s.F(),
      k = this.g().krs[0];
    const p = F.plan != null && F.plan !== '' ? F.plan : k && k.g !== '' && k.g != null ? k.g : '';
    return p !== '' ? goalNum(+p) + this.us() : '—';
  });

  constructor() {
    // «Период оценки» (eval) и «Завершена» (fin) — блок свёрнут
    effect(() => {
      const st = goalStatusOf(this.s.stage());
      this.cold.set(st === 'eval' || st === 'fin');
    });
  }
}
