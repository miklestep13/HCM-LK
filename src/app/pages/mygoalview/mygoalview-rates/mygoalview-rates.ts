import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, effect, inject, signal, untracked } from '@angular/core';
import { goalMyEvaluator, goalNum, goalPeople, goalUnit } from '../../../core/demo/goals-store.service';
import { GOAL_EVM } from '../../../data/goals.data';
import { avCls } from '../../../data/people.data';
import { AttachFile } from '../../../interface/attach';
import { GoalMark } from '../../../interface/goal';
import { AttachPreviewService } from '../../../shared/ui/attach/attach-preview.service';
import { attachKind, attachSize } from '../../../shared/ui/attach/attach.utils';
import { Icon } from '../../../shared/ui/icon/icon';
import { GoalRateRow } from '../goal-rate-row';
import { MygoalviewRateForm } from '../mygoalview-rate-form/mygoalview-rate-form';
import { MygoalviewState } from '../mygoalview.state';

/**
 * Блок «Оценка» — таблица как «Требуемые оценки» в бланке аттестации:
 * способ, оценивающий, вес, дата, значение, статус; кнопка своей оценки (и правки);
 * у ответственного (роль руководителя) — можно проставить оценку по цели.
 * Качественная: строки самооценки, заказчиков и итоговой; сайдбар A–E.
 * Количественная и бинарная: две строки; у бинарной вторая — «Оценка руководителя», у количественной — «Итоговая оценка»; сайдбар — заглушка.
 * У качественной итоговая строка тоже «Оценка руководителя».
 */
@Component({
  selector: '[mygoalview-rates]',
  imports: [Icon, MygoalviewRateForm],
  template: `
    <div class="ch">
      <h3>Оценка</h3>
      <span class="chip">{{ rows().length }}</span>
    </div>
    <div class="cb">
      <div class="tw">
        <table class="tbl gvrtbl">
          <thead>
            <tr>
              <th style="width: 220px">Способ оценки</th>
              <th>Оценивающий</th>
              @if (txt()) {
                <th style="width: 72px">Вес</th>
              }
              <th style="width: 110px">Дата оценки</th>
              <th style="width: 120px">Значение</th>
              <th style="width: 132px">Статус</th>
              <th style="width: 56px"></th>
            </tr>
          </thead>
          <tbody>
            @for (r of rows(); track r.k) {
              @let d = r.st === 'done';
              @let docs = d && r.A ? okDocs(r.A) : [];
              @let x = d && !!r.A && (!!r.A.cm || !!docs.length);
              <tr class="afrow" [class.afexp]="x" [class.open]="x && opened().has(r.k)" (click)="x ? flip(r.k) : null">
                <td>
                  <span class="afcell"
                    >@if (x) {
                      <span class="afchev"><app-icon name="chevDown" /></span>
                    }<b>{{ r.meth }}</b></span
                  >
                </td>
                <td>
                  @if (r.p) {
                    <span class="gvper"
                      ><span class="av" [class]="av(r.p.n, r.p.av)"></span><span class="cnm"><b>{{ r.p.n }}</b><small>{{ r.p.role || r.p.pos }}</small></span></span
                    >
                  } @else {
                    <span class="gr">{{ num() ? 'По фактическому результату' : '—' }}</span>
                  }
                </td>
                @if (txt()) {
                  <td>{{ r.p?.w != null && r.p!.w !== '' ? r.p!.w + '%' : '—' }}</td>
                }
                <td>
                  @if (d && r.A?.d) {
                    {{ r.A!.d }}
                  } @else {
                    <span class="gr">—</span>
                  }
                </td>
                <td>
                  @if (d && r.A) {
                    <span class="gvval"
                      ><span class="clbg" [class]="'g' + r.A.o" [title]="r.A.n">{{ r.A.o }}</span>
                      @if (num() && r.A.fact != null) {
                        <small>{{ fmt(r.A.fact!) }}{{ us() }}</small>
                      } @else if (bin() && r.kind !== 'fin') {
                        <small>{{ r.A.o === 'A' ? 'Выполнено' : 'Не выполнено' }}</small>
                      }
                    </span>
                  } @else {
                    <span class="gr">—</span>
                  }
                </td>
                <td>
                  @switch (r.st) {
                    @case ('wait') {
                      <span class="bdg gry">Ждет оценки</span>
                    }
                    @case ('todo') {
                      <span class="bdg info">Ждет оценки</span>
                    }
                    @default {
                      <span class="bdg ok">{{ r.auto ? 'Автоматически' : 'Проставлена' }}</span>
                    }
                  }
                </td>
                <td>
                  <span class="acts">
                    @if (r.canAct) {
                      <button
                        class="actb"
                        [title]="d ? 'Изменить оценку' : 'Оценить'"
                        (click)="$event.stopPropagation(); rate.set(r)"
                      >
                        <app-icon name="checkSquare" />
                      </button>
                    }
                  </span>
                </td>
              </tr>
              @if (x) {
                <tr class="afacc" [class.hidden]="!opened().has(r.k)">
                  <td [attr.colspan]="txt() ? 7 : 6">
                    <div class="afaccb">
                      @if (r.A!.cm) {
                        <small>Комментарий</small>
                        <p>{{ r.A!.cm }}</p>
                      }
                      @if (docs.length) {
                        <small class="afaccd">Документы</small>
                        <div class="afdcs">
                          @for (f of docs; track f.id) {
                            <button class="afdch" title="Открыть предпросмотр" (click)="$event.stopPropagation(); pv.open(f)">
                              <span [class]="'atti k-' + kind(f.name)"><app-icon [name]="kind(f.name) === 'img' ? 'fileImg' : 'fileDoc'" /></span>
                              <span class="afdcn"><b>{{ f.name }}</b><small>{{ size(f.size) }}</small></span>
                              <span class="afdcd" title="Скачать" (click)="$event.stopPropagation(); pv.download(f)"><app-icon name="download" /></span>
                            </button>
                          }
                        </div>
                      }
                    </div>
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>
    </div>
    @if (rate(); as r) {
      <app-mygoalview-rate-form [row]="r" (closed)="rate.set(null)" />
    }
  `,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'c mb gvrates' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MygoalviewRates {
  protected readonly s = inject(MygoalviewState);
  protected readonly pv = inject(AttachPreviewService);
  protected readonly av = avCls;
  protected readonly kind = attachKind;
  protected readonly size = attachSize;
  protected readonly fmt = goalNum;
  protected readonly opened = signal(new Set<string>());
  protected readonly rate = signal<GoalRateRow | null>(null);
  private openedEdit = false;

  protected readonly txt = computed(() => this.s.F().kind === 'txt');
  protected readonly num = computed(() => this.s.F().kind === 'num');
  protected readonly bin = computed(() => this.s.F().kind === 'str');
  protected readonly us = computed(() => {
    const u = goalUnit(this.s.F().u);
    return u === '%' ? '%' : u ? ' ' + u : '';
  });
  private readonly mgr = computed(() => this.s.demo.goalRole() === 'mgr');
  private readonly evs = computed(() => goalPeople(this.s.goal()!).filter((p) => p.role !== 'Исполнитель'));
  private readonly me = computed(() => goalMyEvaluator(this.evs()));

  /** строки таблицы по типу измерения и этапу */
  protected readonly rows = computed<GoalRateRow[]>(() => {
    const g = this.s.goal()!,
      st = this.s.stage(),
      txt = this.txt(),
      auto = !txt,
      E = g.evs || {},
      exe = goalPeople(g)[0],
      me = this.me(),
      mgr = this.mgr();
    const R: GoalRateRow[] = [];

    // самооценка
    const selfA = g.self?.o ? g.self : null;
    const selfMine = st === 'self';
    R.push({
      k: 'self',
      kind: 'self',
      p: { ...exe, role: 'Исполнитель', w: null },
      meth: 'Самооценка',
      A: selfA,
      auto: false,
      st: selfA ? 'done' : selfMine ? 'todo' : 'wait',
      canAct: selfMine,
    });

    if (txt) {
      this.evs().forEach((p) => {
        const A = E[p.n]?.o ? E[p.n] : null;
        const mine = p === me && st === 'cust';
        const canAct = mine || (mgr && st === 'cust');
        R.push({
          k: p.n,
          kind: 'ev',
          p,
          meth: GOAL_EVM[p.role || ''] || 'Оценка участника',
          A,
          auto: false,
          st: A ? 'done' : canAct ? 'todo' : 'wait',
          canAct,
        });
      });
    }

    // вторая итоговая строка: у колич/бинарной — всегда; у качественной — когда есть или на итогах
    const finA = g.fin?.o ? g.fin : !txt && selfA ? { ...selfA, d: selfA.d } : null;
    const showFin = !txt || !!finA || st === 'fin' || st === 'wait';
    if (showFin) {
      const mgrRow = txt || this.bin();
      R.push({
        k: 'fin',
        kind: 'fin',
        // бинарная — строка руководителя с человеком; качественная — без дубля заказчика; количественная — по факту
        p: this.bin() && me ? { ...me, role: 'Руководитель', w: null } : null,
        meth: mgrRow ? 'Оценка руководителя' : 'Итоговая оценка',
        A: finA,
        auto: auto && !!finA,
        st: finA ? 'done' : 'wait',
        // колич/бинарная — заглушка сайдбара; у качественной кнопок на этой строке нет
        canAct: !txt && (st === 'self' || (mgr && (st === 'cust' || st === 'fin'))),
      });
    }
    return R;
  });

  constructor() {
    // mode=edit с карты целей — сразу открыть сайдбар своей / доступной оценки
    effect(() => {
      const edit = this.s.edit(),
        rows = this.rows();
      untracked(() => {
        if (!edit || this.openedEdit || this.rate()) return;
        const row = rows.find((r) => r.canAct && r.st === 'todo') || rows.find((r) => r.canAct);
        if (row) {
          this.openedEdit = true;
          this.rate.set(row);
        }
      });
    });
  }

  protected okDocs(A: GoalMark): AttachFile[] {
    return (A.docs || []).filter((f) => f.st !== 'load') as AttachFile[];
  }
  protected flip(k: string): void {
    this.opened.update((s) => {
      const n = new Set(s);
      n.has(k) ? n.delete(k) : n.add(k);
      return n;
    });
  }
}
