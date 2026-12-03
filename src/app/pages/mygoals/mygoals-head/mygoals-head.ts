import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, inject } from '@angular/core';
import { goalAvgLetter, goalState } from '../../../core/demo/goals-store.service';
import { MAP_ME } from '../../../data/goals.data';
import { GOAL_STAGES, goalStatusOf } from '../../../interface/goal';
import { Tone } from '../../../interface/common';
import { roleWithGrade } from '../../../data/org.data';
import { ME, ME_PHOTO } from '../../../data/people.data';
import { Progress } from '../../../shared/ui/progress/progress';
import { MygoalsState } from '../mygoals.state';

/**
 * Шапка карты (как у ИПР): название периода и этап, карточка сотрудника;
 * плитки — период, общий вес, итоговая самооценка, итоговая / предварительная оценка;
 * у руководителя справа — «Оценка после калибровки»; снизу прогресс.
 */
@Component({
  selector: '[mygoals-head]',
  imports: [Progress],
  template: `
    <div class="cb">
      <div class="iptit">
        <h2 class="tkt">{{ per.title }}</h2>
        <span class="gltags iptbdg"><span class="bdg" [class]="badge()[0]">{{ badge()[1] }}</span></span>
      </div>
      @if (mgr()) {
        <div class="glemp">
          <img [src]="photo" alt="" />
          <span class="cnm"><b>{{ name }}</b><small>{{ role }}</small><small>Подразделение: {{ me.unit }}</small></span>
        </div>
      }
      <div class="kpis ipkpi glhk" [class.k4]="!mgr()" [class.k5]="mgr()">
        <div class="rst"><div class="l">Оцениваемый период</div><div class="v txt">{{ per.from }} – {{ per.to }}</div></div>
        <div class="rst glhw">
          <div class="l">Общий вес</div>
          <div class="v txt">
            @let ws = s.weight();
            <span class="glhwv" [class.dg]="ws > 100" [class.wn]="ws < 100">{{ ws }}%@if (ws !== 100 && s.list().length) {<small>{{ ws > 100 ? 'больше 100% на ' + (ws - 100) + '%' : 'осталось ' + (100 - ws) + '%' }}</small>}</span>
          </div>
        </div>
        <div class="rst">
          <div class="l">Итоговая самооценка</div>
          <div class="v txt">
            @if (selfTotal(); as t) {
              <span class="glsv glhtot"><span class="clbg" [class]="'g' + t">{{ t }}</span></span>
            } @else {
              —
            }
          </div>
        </div>
        <div class="rst">
          <div class="l">{{ mgr() ? 'Предварительная оценка' : 'Итоговая оценка' }}</div>
          <div class="v txt">
            @if (total(); as t) {
              <span class="glsv glhtot"><span class="clbg" [class]="'g' + t">{{ t }}</span></span>
            } @else {
              —
            }
          </div>
        </div>
        @if (mgr()) {
          <div class="rst">
            <div class="l">Оценка после калибровки</div>
            <div class="v txt">
              @if (calib(); as t) {
                <span class="glsv glhtot"><span class="clbg" [class]="'g' + t">{{ t }}</span></span>
              } @else {
                —
              }
            </div>
          </div>
        }
      </div>
      <app-progress
        class="prgbar ipprg"
        label="Выполнено"
        [value]="progress() + '%'"
        [percent]="progress()"
        [tone]="progressTone()"
        [caption]="'Закрыто ' + doneN() + ' из ' + totalN() + ' целей'"
      />
    </div>
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MygoalsHead {
  protected readonly s = inject(MygoalsState);
  protected readonly per = this.s.store.period;
  protected readonly me = MAP_ME;
  protected readonly name = ME[0];
  /** «Старший кредитный специалист» */
  protected readonly role = roleWithGrade(MAP_ME.role, MAP_ME.grade);
  protected readonly photo = ME_PHOTO;
  protected readonly mgr = computed(() => this.s.demo.goalRole() === 'mgr');
  /** статус карты: заведение целей, утверждено, период оценки, завершена */
  protected readonly badge = computed(() => {
    const st = GOAL_STAGES.find((x) => x.value === goalStatusOf(this.s.stage()))!;
    return [st.tone, st.label];
  });
  /** итоговая самооценка карты — средняя по самооценкам целей с учетом весов */
  protected readonly selfTotal = computed(() => {
    const L = this.s.list();
    if (!L.length || !L.every((g) => g.self?.o)) return '';
    return goalAvgLetter(L.map((g) => [g.self!.o, +(g.w ?? 0) || 0]));
  });
  /** предварительная / итоговая — по подтвержденным итоговым оценкам (средняя с учетом весов) */
  protected readonly total = computed(() => {
    const L = this.s.list(), st = this.s.stage();
    if (!L.length) return '';
    if ((st === 'fin' || st === 'cust' || st === 'self') && L.every((g) => g.fin?.o && (g.fin.saved || st === 'fin')))
      return goalAvgLetter(L.map((g) => [g.fin!.o, +(g.w ?? 0) || 0]));
    return '';
  });
  /** оценка после калибровки — появляется, когда карта завершена */
  protected readonly calib = computed(() => (this.s.stage() === 'fin' ? this.total() : ''));
  /** закрытые цели — статус «Завершено» (как бейдж в списке) */
  protected readonly doneN = computed(
    () => this.s.list().filter((g) => goalState(g, this.s.stage())[1] === 'Завершено').length,
  );
  protected readonly totalN = computed(() => this.s.list().length);
  protected readonly progress = computed(() =>
    this.totalN() ? Math.round((this.doneN() / this.totalN()) * 100) : 0,
  );
  protected readonly progressTone = computed<Tone>(() =>
    this.totalN() && this.doneN() === this.totalN() ? 'ok' : '',
  );
}
