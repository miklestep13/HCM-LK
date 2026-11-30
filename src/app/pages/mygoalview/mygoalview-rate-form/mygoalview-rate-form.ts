import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { goalLetterCap, goalScaleRows, goalToday } from '../../../core/demo/goals-store.service';
import { GOAL_BIN, GOAL_SCALES } from '../../../data/goals.data';
import { AttachFile } from '../../../interface/attach';
import { GoalMark } from '../../../interface/goal';
import { Attach, attachBusy } from '../../../shared/ui/attach/attach';
import { Drawer } from '../../../shared/ui/drawer/drawer';
import { Field } from '../../../shared/ui/field/field';
import { Icon } from '../../../shared/ui/icon/icon';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { GoalRateRow } from '../goal-rate-row';
import { MygoalviewState } from '../mygoalview.state';

/**
 * Сайдбар «Оценить» на цели — как в бланке аттестации (`attncard-rate-form`):
 * шкала (свернута), оценка A–E, комментарий и документы.
 */
@Component({
  selector: 'app-mygoalview-rate-form',
  imports: [Drawer, Field, Icon, Attach],
  template: `
    <app-drawer
      [title]="row().meth"
      panel="gvrdf"
      cancelLabel="Отмена"
      [open]="true"
      (openChange)="onOpen($event)"
      (ok)="save()"
      (cancel)="closed.emit()"
    >
      <div class="iprun">
        <div class="afrs afrsh" [class.cold]="cold()">
          <button class="actb glsrcol" [title]="cold() ? 'Развернуть' : 'Свернуть'" [attr.aria-label]="cold() ? 'Развернуть' : 'Свернуть'" (click)="cold.set(!cold())">
            <app-icon name="chevSm" /></button
          >Шкала оценки
        </div>
        <div class="glsct glsrsc afrst" [class.hidden]="cold()">
          <div class="tw">
            <table class="tbl">
              <thead>
                <tr>
                  <th style="width: 80px">Значение</th>
                  <th>Описание</th>
                </tr>
              </thead>
              <tbody>
                @for (r of scale(); track r[1]) {
                  <tr [class.on]="o() === r[1]">
                    <td><span [class]="'clbg g' + r[1]">{{ r[1] }}</span></td>
                    <td>{{ r[0] }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
        <div class="afrs">Оценка</div>
        <div class="fld full afrv" [class.err]="!!err()">
          <div class="seg clbseg">
            @for (r of scale(); track r[1]) {
              <span [class.on]="o() === r[1]" (click)="pick(r[1])">{{ r[1] }}</span>
            }
          </div>
        </div>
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
  protected readonly cold = signal(true);
  protected readonly o = signal('');
  protected readonly cm = signal('');
  protected readonly docs = signal<AttachFile[]>([]);
  protected readonly err = signal('');
  /** строки шкалы цели: [описание, буква] */
  protected readonly scale = computed<[string, string][]>(() => {
    const F = this.s.F();
    if (F.kind === 'str') return GOAL_BIN.map((b) => [b[0], b[1]]);
    const rows = goalScaleRows(F);
    return rows.length ? rows : GOAL_SCALES['Пятиуровневая (A–E)'];
  });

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
    const letter = this.o(),
      g = this.s.goal()!,
      row = this.row(),
      F = this.s.F();
    if (!letter) {
      this.err.set('Выберите оценку от A до E.');
      return this.toast.show('Нужно значение', 'Выберите значение оценки от A до E.');
    }
    if (attachBusy(this.docs())) {
      this.toast.show('Документы загружаются', 'Дождитесь окончания загрузки файлов.');
      return;
    }
    const n = F.kind === 'str' ? (letter === 'A' ? 'Выполнено' : 'Не выполнено') : this.cap(letter);
    const mark: GoalMark = {
      o: letter,
      n,
      fact: row.A?.fact ?? null,
      cm: this.cm().trim(),
      d: goalToday(),
      saved: true,
      docs: this.docs().filter((f) => f.st !== 'load') as never,
    };
    const was = !!row.A?.o;
    if (row.kind === 'self') {
      const patch: { self: GoalMark; fin?: GoalMark } = { self: mark };
      if (F.kind !== 'txt') patch.fin = { o: letter, n };
      this.s.store.update(g.id, patch);
      this.toast.show(row.meth + (was ? ' изменена' : ' сохранена'), 'Значение ' + letter + ' — ' + n.toLowerCase() + '.');
    } else if (row.kind === 'fin') {
      this.s.store.update(g.id, { fin: mark });
      this.toast.show(row.meth + (was ? ' изменена' : ' сохранена'), 'Значение ' + letter + ' — ' + n.toLowerCase() + '.');
    } else if (row.p) {
      this.s.store.saveEval(g.id, row.p.n, mark);
      const fin = this.s.store.goals().find((x) => x.id === g.id)?.fin;
      this.toast.show(
        row.meth + (was ? ' изменена' : ' сохранена'),
        'Значение ' + letter + ' — ' + n.toLowerCase() + '.' + (fin ? ' Итоговая — ' + fin.o + '.' : ''),
      );
    }
    this.closed.emit();
  }
}
