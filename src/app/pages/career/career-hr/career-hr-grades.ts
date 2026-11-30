import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CareerRoleStore, HrGrade } from '../../../core/demo/career-role.service';
import { Field } from '../../../shared/ui/field/field';
import { Grow } from '../../../shared/ui/grow/grow';
import { Icon } from '../../../shared/ui/icon/icon';
import { Select } from '../../../shared/ui/select/select';

/** интервалы стажа в списке «Опыт» */
const EXP_BANDS = ['0-1', '1-3', '3-6', 'более 6'];
/** уровни в списке «Уровень образования» */
const EDU_LEVELS = ['Среднее общее', 'Среднее специальное', 'Неоконченное высшее', 'Высшее', 'Магистратура', 'Несколько высших', 'Ученая степень'];

/** Грейды выбранной должности: группа полей на каждый грейд, без ручного добавления */
@Component({
  selector: '[career-hr-grades]',
  imports: [Field, Grow, Icon, Select],
  template: `
    <div class="ch">
      <span class="hrht"><h3>Требования к грейдам</h3><span class="chip">{{ s.grades().length }}</span></span>
    </div>
    <div class="cb">
      @if (!s.grades().length) {
        <div class="empty">
          <div class="wipi"><app-icon name="emptyTarget" /></div>
          <b>{{ s.name() || s.copied() ? 'Грейдов нет' : 'Грейды еще не подтянулись' }}</b>
          <small>{{ s.name() || s.copied() ? 'У этой должности нет лестницы грейдов.' : 'Выберите должность — сюда подтянутся грейды, которые к ней привязаны.' }}</small>
        </div>
      } @else {
        <div class="hrgl">
          @for (g of s.grades(); track g.name) {
            <section class="hrg">
              <h4>{{ g.name }}</h4>
              <div class="frm">
                <app-field label="Описание" full [filled]="!!g.desc">
                  <textarea class="fta" appGrow [appGrow]="g.desc" [growRows]="4" rows="4" placeholder="Что делает сотрудник на этом грейде" [value]="g.desc" (input)="set(g, 'desc', $any($event.target).value)"></textarea>
                </app-field>
                <app-field label="Опыт" [filled]="!!g.expBand">
                  <app-select [options]="expBands" placeholder="Выберите интервал" [value]="g.expBand" (valueChange)="set(g, 'expBand', $event)" />
                </app-field>
                <app-field label="Требования к опыту" [filled]="!!g.exp">
                  <input class="fin" placeholder="Например: от 2 лет в кредитовании" [value]="g.exp" (input)="set(g, 'exp', $any($event.target).value)" />
                </app-field>
                <app-field label="Уровень образования" [filled]="!!g.eduLevel">
                  <app-select [options]="eduLevels" placeholder="Выберите уровень" [value]="g.eduLevel" (valueChange)="set(g, 'eduLevel', $event)" />
                </app-field>
                <app-field label="Требования к образованию" [filled]="!!g.edu">
                  <input class="fin" placeholder="Например: высшее экономическое" [value]="g.edu" (input)="set(g, 'edu', $any($event.target).value)" />
                </app-field>
              </div>
            </section>
          }
        </div>
      }
    </div>
  `,
  host: { class: 'c career-hr-grades' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CareerHrGrades {
  protected readonly s = inject(CareerRoleStore);
  protected readonly expBands = EXP_BANDS;
  protected readonly eduLevels = EDU_LEVELS;

  protected set(g: HrGrade, key: 'desc' | 'exp' | 'expBand' | 'edu' | 'eduLevel', value: string): void {
    this.s.patchGrade(g.name, { [key]: value });
  }
}
