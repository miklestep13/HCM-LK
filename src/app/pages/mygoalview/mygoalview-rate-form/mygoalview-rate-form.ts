import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { goalLetterCap, goalScaleRows, goalToday } from '../../../core/demo/goals-store.service';
import { GOAL_SCALES } from '../../../data/goals.data';
import { AttachFile } from '../../../interface/attach';
import { GoalMark } from '../../../interface/goal';
import { Attach, attachBusy } from '../../../shared/ui/attach/attach';
import { Drawer } from '../../../shared/ui/drawer/drawer';
import { Field } from '../../../shared/ui/field/field';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { GoalRateRow } from '../goal-rate-row';
import { MygoalviewState } from '../mygoalview.state';

/**
 * Сайдбар оценки цели (как «Оценить» в бланке аттестации).
 * Качественная — шкала A–E, комментарий и документы (как прежняя «Ваша оценка»).
 * Количественная и бинарная — заглушка: отличия формы Миша опишет позже.
 */
@Component({
  selector: 'app-mygoalview-rate-form',
  imports: [Drawer, Field, Attach],
  template: `
    <app-drawer
      [title]="row().meth"
      panel="ipw glsrw gvrdf"
      [open]="true"
      [okLabel]="stub() ? '' : 'Сохранить'"
      [cancelLabel]="stub() ? 'Закрыть' : 'Отменить'"
      (openChange)="onOpen($event)"
      (ok)="save()"
      (cancel)="closed.emit()"
    >
      @if (stub()) {
        <p class="gr gvstub">Форма оценки для количественной и бинарной цели появится позже. Пока доступны строки таблицы.</p>
      } @else {
        <div class="iprun">
          <p class="glrhint">{{ hint() }}</p>
          <div class="afrs">Оценка</div>
          <div class="fld full afrv" [class.err]="!!err()">
            <div class="seg clbseg gvrseg">
              @for (r of scale(); track r[1]) {
                <span [class.on]="o() === r[1]" (click)="pick(r[1])">{{ r[1] }}</span>
              }
            </div>
          </div>
          @if (o()) {
            <div class="gvrauto"><span class="clbg" [class]="'g' + o()">{{ o() }}</span>{{ cap(o()) }}</div>
          }
          <div class="frm ipfrm">
            <app-field label="Комментарий" full [filled]="!!cm()">
              <textarea class="fta" rows="4" [value]="cm()" (input)="cm.set($any($event.target).value)"></textarea>
            </app-field>
          </div>
          <div class="afrs">Документы</div>
          <div><app-attach edit [(files)]="docs" /></div>
          @if (err()) {
            <div class="pqerr">{{ err() }}</div>
          }
        </div>
      }
    </app-drawer>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MygoalviewRateForm implements OnInit {
  private readonly s = inject(MygoalviewState);
  private readonly toast = inject(ToastService);
  readonly row = input.required<GoalRateRow>();
  readonly closed = output<void>();
  protected readonly cap = goalLetterCap;
  protected readonly o = signal('');
  protected readonly cm = signal('');
  protected readonly docs = signal<AttachFile[]>([]);
  protected readonly err = signal('');
  protected readonly stub = computed(() => this.s.F().kind !== 'txt');
  protected readonly scale = computed(() => (goalScaleRows(this.s.F()).length ? goalScaleRows(this.s.F()) : GOAL_SCALES['Пятиуровневая (A–E)']));
  protected readonly hint = computed(() =>
    this.row().kind === 'self'
      ? 'Самооценка исполнителя. Итоговая у качественной цели — средняя по участникам с учетом весов.'
      : 'Оценку ставит каждый участник, итоговая — средняя по всем участникам с учетом весов.',
  );

  ngOnInit(): void {
    const A = this.row().A;
    this.o.set(A?.o || '');
    this.cm.set(A?.cm || '');
    this.docs.set((A?.docs || []).map((f) => ({ ...f }) as AttachFile));
  }

  protected pick(letter: string): void {
    this.o.set(letter);
    this.err.set('');
  }
  protected onOpen(v: boolean): void {
    if (!v) this.closed.emit();
  }

  protected save(): void {
    if (this.stub()) return;
    const letter = this.o(),
      g = this.s.goal()!,
      row = this.row();
    if (!letter) {
      this.err.set('Выберите оценку от A до E.');
      return;
    }
    if (attachBusy(this.docs())) {
      this.toast.show('Документы загружаются', 'Дождитесь окончания загрузки файлов.');
      return;
    }
    const mark: GoalMark = {
      o: letter,
      n: this.cap(letter),
      fact: null,
      cm: this.cm().trim(),
      d: goalToday(),
      saved: true,
      docs: this.docs().filter((f) => f.st !== 'load') as never,
    };
    if (row.kind === 'self') {
      this.s.store.update(g.id, { self: mark });
      this.toast.show('Самооценка сохранена', '«' + g.t + '» — ' + letter + ', ' + this.cap(letter).toLowerCase() + '.');
    } else if (row.p) {
      this.s.store.saveEval(g.id, row.p.n, mark);
      const fin = this.s.store.goals().find((x) => x.id === g.id)?.fin;
      this.toast.show(
        'Оценка сохранена',
        '«' + g.t + '» — ' + letter + ', ' + this.cap(letter).toLowerCase() + '.' + (fin ? ' Итоговая оценка — ' + fin.o + '.' : ' Итоговая появится, когда оценят все участники.'),
      );
    }
    this.closed.emit();
  }
}
