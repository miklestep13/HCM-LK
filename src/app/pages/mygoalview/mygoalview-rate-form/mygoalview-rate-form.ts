import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { goalGrade, goalLetterCap, goalNum, goalScaleRows, goalToday, goalUnit } from '../../../core/demo/goals-store.service';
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
 * Сайдбар оценки на цели — три состояния по типу измерения:
 * качественная — шкала + A–E; количественная — факт → итоговая; бинарная — Выполнено/Не выполнено → итоговая.
 * Заголовок: «Добавление оценки» / «Редактирование оценки» (не способ из таблицы).
 */
@Component({
  selector: 'app-mygoalview-rate-form',
  imports: [Drawer, Field, Icon, Attach],
  template: `
    <app-drawer
      [title]="title()"
      panel="gvrdf"
      cancelLabel="Отмена"
      [open]="true"
      (openChange)="onOpen($event)"
      (ok)="save()"
      (cancel)="closed.emit()"
    >
      <div class="iprun" [class.gvrnum]="num()" [class.gvrbin]="bin()" [class.gvrtxt]="txt()">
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
                  @if (!txt()) {
                    <th style="width: 120px">Критерий</th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (r of scale(); track r[1]; let i = $index) {
                  <tr [class.on]="o() === r[1]">
                    <td><span [class]="'clbg g' + r[1]">{{ r[1] }}</span></td>
                    <td>{{ r[0] }}</td>
                    @if (!txt()) {
                      <td>{{ crit(i) }}</td>
                    }
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        @if (num()) {
          <div class="afrs">Результат</div>
          <div class="glvkv glrplan">
            <span class="l">Плановый результат</span>
            <span>{{ plan() }}</span>
          </div>
          <div class="frm ipfrm glrfact">
            <app-field label="Фактический результат" required [filled]="fact() !== ''">
              <div class="numin glpfu">
                <input class="fin" inputmode="decimal" [value]="fact()" (input)="setFact($event)" /><span class="nusf">{{ u() }}</span>
              </div>
            </app-field>
          </div>
          <div class="afrs">Оценка</div>
          <div class="glvkv glrfin">
            <span class="l">Итоговая оценка</span>
            @if (o()) {
              <div class="glsrg glrauto"><span class="clbg" [class]="'g' + o()">{{ o() }}</span>{{ n() || cap(o()) }}</div>
            } @else {
              <span class="gr">—</span>
            }
          </div>
        } @else if (bin()) {
          <div class="afrs">Результат</div>
          <div class="fld full afrv" [class.err]="!!err()">
            <div class="seg clbseg glbseg">
              @for (b of binOpts; track b[1]) {
                <span [class.on]="o() === b[1]" (click)="pickBin(b[1], b[0])">{{ b[0] }}</span>
              }
            </div>
          </div>
          <div class="afrs">Оценка</div>
          <div class="glvkv glrfin">
            <span class="l">Итоговая оценка</span>
            @if (o()) {
              <div class="glsrg glrauto"><span class="clbg" [class]="'g' + o()">{{ o() }}</span>{{ n() || cap(o()) }}</div>
            } @else {
              <span class="gr">—</span>
            }
          </div>
        } @else {
          <div class="afrs">Оценка</div>
          <div class="fld full afrv" [class.err]="!!err()">
            <div class="seg clbseg">
              @for (r of scale(); track r[1]) {
                <span [class.on]="o() === r[1]" (click)="pick(r[1])">{{ r[1] }}</span>
              }
            </div>
          </div>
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
  protected readonly binOpts = GOAL_BIN;
  protected readonly cold = signal(true);
  protected readonly o = signal('');
  protected readonly n = signal('');
  protected readonly fact = signal('');
  protected readonly cm = signal('');
  protected readonly docs = signal<AttachFile[]>([]);
  protected readonly err = signal('');

  protected readonly kind = computed(() => this.s.F().kind);
  protected readonly num = computed(() => this.kind() === 'num');
  protected readonly bin = computed(() => this.kind() === 'str');
  protected readonly txt = computed(() => this.kind() === 'txt');
  protected readonly u = computed(() => goalUnit(this.s.F().u));
  protected readonly us = computed(() => {
    const u = this.u();
    return u === '%' ? '%' : u ? ' ' + u : '';
  });
  /** плановый результат из карточки цели */
  protected readonly plan = computed(() => {
    const F = this.s.F(),
      g = this.s.goal()!,
      k = g.krs[0];
    const p = F.plan != null && F.plan !== '' ? F.plan : k && k.g !== '' && k.g != null ? k.g : '';
    return p !== '' ? goalNum(+p) + this.us() : '—';
  });
  /** добавление vs правка уже проставленной оценки */
  protected readonly title = computed(() => (this.row().A?.o ? 'Редактирование оценки' : 'Добавление оценки'));
  /** строки шкалы цели: [описание, буква] */
  protected readonly scale = computed<[string, string][]>(() => {
    const F = this.s.F();
    if (F.kind === 'str') return GOAL_BIN.map((b) => [b[0], b[1]]);
    const rows = goalScaleRows(F);
    return rows.length ? rows : GOAL_SCALES['Пятиуровневая (A–E)'];
  });

  ngOnInit(): void {
    const row = this.row();
    const A = row.A;
    const self = row.kind === 'self' ? this.s.self() : null;
    this.o.set(A?.o || self?.o || '');
    this.n.set(A?.n || self?.n || '');
    this.cm.set(A?.cm || self?.cm || '');
    this.docs.set((A?.docs || self?.docs || []).map((f) => ({ ...f }) as AttachFile));
    const f = A?.fact ?? self?.fact;
    this.fact.set(f != null ? String(f).replace('.', ',') : '');
  }

  protected crit(i: number): string {
    const F = this.s.F();
    if (F.kind === 'str') return GOAL_BIN[i]?.[2] || '—';
    const v = F.vals?.[i];
    if (v == null || v === '') return '—';
    const cu = F.cu ? (F.cu === '%' ? '%' : ' ' + F.cu) : this.u() === '%' ? '%' : this.u() ? ' ' + this.u() : '';
    return v + (F.kind === 'num' ? cu : '');
  }

  protected pick(letter: string): void {
    this.o.set(letter);
    this.n.set(this.cap(letter));
    this.err.set('');
  }
  protected pickBin(letter: string, name: string): void {
    this.o.set(letter);
    this.n.set(name);
    this.err.set('');
  }
  protected setFact(e: Event): void {
    const i = e.target as HTMLInputElement;
    i.value = i.value.replace(/[^\d.,]/g, '');
    const v = i.value.trim().replace(',', '.'),
      ok = v !== '' && !isNaN(+v),
      R = ok ? goalGrade(this.s.F(), +v) : null;
    this.fact.set(i.value);
    this.o.set(R?.o || '');
    this.n.set(R?.n || '');
    this.err.set('');
  }
  protected onOpen(v: boolean): void {
    if (!v) this.closed.emit();
  }

  protected save(): void {
    const g = this.s.goal()!,
      row = this.row(),
      F = this.s.F();
    let letter = this.o(),
      name = this.n(),
      fact: number | null = null;

    if (F.kind === 'num') {
      const raw = this.fact().trim().replace(',', '.'),
        ok = raw !== '' && !isNaN(+raw);
      if (!ok) {
        this.err.set('Укажите фактический результат числом.');
        return this.toast.show('Нужен результат', 'Укажите фактический результат — оценка рассчитается по шкале.');
      }
      fact = +raw;
      const R = goalGrade(F, fact);
      if (!R?.o) {
        this.err.set('Не удалось рассчитать оценку по шкале.');
        return this.toast.show('Нет оценки', 'Проверьте фактический результат и шкалу цели.');
      }
      letter = R.o;
      name = R.n;
    } else if (F.kind === 'str') {
      if (!letter) {
        this.err.set('Выберите «Выполнено» или «Не выполнено».');
        return this.toast.show('Нужен результат', 'Выберите «Выполнено» или «Не выполнено».');
      }
      name = letter === 'A' ? 'Выполнено' : 'Не выполнено';
    } else if (!letter) {
      this.err.set('Выберите оценку от A до E.');
      return this.toast.show('Нужно значение', 'Выберите значение оценки от A до E.');
    } else {
      name = name || this.cap(letter);
    }

    if (attachBusy(this.docs())) {
      this.toast.show('Документы загружаются', 'Дождитесь окончания загрузки файлов.');
      return;
    }

    const mark: GoalMark = {
      o: letter,
      n: name,
      fact: F.kind === 'num' ? fact : null,
      cm: this.cm().trim(),
      d: goalToday(),
      saved: true,
      docs: this.docs().filter((f) => f.st !== 'load') as never,
    };
    const was = !!row.A?.o;
    const tip =
      F.kind === 'num'
        ? 'Факт ' + goalNum(fact!) + (this.u() === '%' ? '%' : this.u() ? ' ' + this.u() : '') + ' — ' + letter + ' (' + name.toLowerCase() + ').'
        : 'Значение ' + letter + ' — ' + name.toLowerCase() + '.';

    if (row.kind === 'self') {
      const patch: { self: GoalMark; fin?: GoalMark } = { self: mark };
      if (F.kind !== 'txt' && !g.fin?.saved) patch.fin = { o: letter, n: name, fact: mark.fact, saved: false };
      this.s.store.update(g.id, patch);
      this.s.self.set({ ...mark });
      this.toast.show(row.meth + (was ? ' изменена' : ' сохранена'), tip);
    } else if (row.kind === 'fin') {
      this.s.store.update(g.id, { fin: mark });
      this.toast.show(row.meth + (was ? ' изменена' : ' сохранена'), tip);
    } else if (row.p) {
      this.s.store.saveEval(g.id, row.p.n, mark);
      const fin = this.s.store.goals().find((x) => x.id === g.id)?.fin;
      this.toast.show(row.meth + (was ? ' изменена' : ' сохранена'), tip + (fin ? ' Итоговая — ' + fin.o + '.' : ''));
    }
    this.closed.emit();
  }
}
