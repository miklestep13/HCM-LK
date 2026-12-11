import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, effect, inject, signal, untracked } from '@angular/core';
import { CareerRoleStore } from '../../../core/demo/career-role.service';
import { NavService } from '../../../core/navigation/nav.service';
import { EVM_TYPES } from '../../../data/event-members.data';
import { CP_CRITERIA, CP_WAYS, ctWayFacts } from '../../../data/career-path.data';
import { CpWay } from '../../../interface/career-path';
import { EvCol } from '../../../interface/member';
import { Icon } from '../../../shared/ui/icon/icon';
import { EventMembers } from '../../../widgets/event-members/event-members';
import { CtLevel } from '../../ctrack/ct-level';

/** как интервал опыта звучит в просмотре. В форме хранится короткое значение списка */
const EXP_LABEL: Record<string, string> = {
  '0-1': '0-1 год',
  '1-3': '1-3 года',
  '3-6': '3-6 лет',
  'более 6': 'более 6 лет',
};

/**
 * Просмотр карточки должности: тот же трек, что видит сотрудник, но без человека.
 * Шаги серые, без дат присвоения и без фактического уровня — только требуемый.
 */
@Component({
  selector: '[career-hr-view]',
  imports: [Icon, CtLevel, EventMembers],
  template: `
    <div class="c career-road">
      <div class="ch cphead">
        <div class="cphead-tx">
          <h3>
            {{ s.name() }}
            <span class="bdg" [class.ok]="s.status() === 'Действует'">{{ s.status() }}</span>
          </h3>
          @if (s.desc()) {
            <p class="cppos">{{ s.desc() }}</p>
          }
        </div>
      </div>
      <div class="cb">
        @if (s.grades().length) {
          <ol class="cproad">
            @for (g of s.grades(); track g.name; let i = $index, last = $last) {
              <li class="cpstep" [class.cpsel]="g.name === grade()">
                @if (!last) {
                  <span class="cpline"></span>
                }
                <button type="button" class="cpnode" [attr.aria-pressed]="g.name === grade()" [attr.aria-label]="'Требования грейда «' + g.name + '»'" (click)="grade.set(g.name)">
                  <span class="cpdot">{{ i + 1 }}</span>
                  <span class="cptxt">
                    <b>{{ g.name }}</b>
                    <small>Компетенций: {{ compCount(g.name) }}</small>
                  </span>
                </button>
              </li>
            }
          </ol>
        } @else {
          <p class="cpnote"><app-icon name="info" />Грейды еще не добавлены. Откройте редактирование и соберите лестницу должности.</p>
        }
      </div>
    </div>

    <div class="c career-req">
          <div class="ch">
            <h3>{{ grade() ? 'Требования грейда «' + grade() + '»' : 'Требования грейда' }}</h3>
          </div>
          <div class="cb">
            @if (current(); as g) {
              @if (g.desc) {
                <p class="cpdesc">{{ g.desc }}</p>
              }
              @if (extras(g); as rows) {
                @if (rows.length) {
                  <div class="cpxreq" [class.open]="extraOpen()">
                    <button type="button" class="cpxreq-h" [attr.aria-expanded]="extraOpen()" (click)="extraOpen.set(!extraOpen())">
                      <app-icon name="chevSm" />Дополнительные требования
                    </button>
                    @if (extraOpen()) {
                      @for (f of rows; track f.l) {
                        <div class="cpxreq-f"><span class="l">{{ f.l }}</span>{{ f.v }}</div>
                      }
                    }
                  </div>
                }
              }
              <div class="cpsect">
                <div class="cpsh">
                  <h4>Компетенции</h4>
                  <span class="chip">{{ gradeComps().length }}</span>
                </div>
                @if (gradeComps().length) {
                  <div class="tw">
                    <table class="tbl ctt cpt">
                      <thead>
                        <tr>
                          <th>Компетенция</th>
                          <th>Требуется</th>
                        </tr>
                      </thead>
                      <tbody>
                        @for (c of gradeComps(); track c.name) {
                          <tr>
                            <td>
                              <button type="button" class="cpcomp" [class.open]="isOpen(c.name)" [attr.aria-expanded]="isOpen(c.name)" (click)="toggle(c.name)">
                                <app-icon name="chevron" />
                                <span><b>{{ c.name }}</b><small>{{ c.group }}</small></span>
                              </button>
                            </td>
                            <td>
                              <span class="cplv">
                                <ct-level [level]="c.levels[g.name] || ''" [comp]="c.name" [grade]="g.name" />
                                @if (c.levels[g.name]; as lv) {
                                  <small>{{ lv }}</small>
                                }
                              </span>
                            </td>
                          </tr>
                          @if (isOpen(c.name)) {
                            <tr class="cpxrow">
                              <td colspan="2">
                                <div class="cpx">
                                  <div class="cpxk">
                                    <b>Критерии</b>
                                    <ul>
                                      @for (line of criteria(); track line) {
                                        <li>{{ line }}</li>
                                      } @empty {
                                        <li>Критерии еще не описаны.</li>
                                      }
                                    </ul>
                                  </div>
                                  @if (ways(c.name).length) {
                                    <div class="cpxw">
                                      <b>Способы развития</b>
                                      <div class="cpxcard">
                                        @for (w of ways(c.name); track w.title) {
                                          <div class="prow">
                                            <span class="cico"><app-icon [name]="w.icon" /></span>
                                            <div>
                                              @if (w.link) {
                                                <button type="button" class="cpway" (click)="openWay(w)">{{ w.title }}</button>
                                              } @else {
                                                <b>{{ w.title }}</b>
                                              }
                                              @if (facts(w).length) {
                                                <div class="prm">
                                                  @for (m of facts(w); track m.text) {
                                                    <span>@if (m.icon) { <app-icon [name]="m.icon" /> }{{ m.text }}</span>
                                                  }
                                                </div>
                                              }
                                            </div>
                                          </div>
                                        }
                                      </div>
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
                } @else {
                  <p class="cpnote"><app-icon name="info" />Компетенции еще не добавлены.</p>
                }
              </div>
            } @else {
              <p class="cpnote"><app-icon name="info" />Требования появятся, когда в карточке будет хотя бы один грейд.</p>
            }
          </div>
    </div>
    <div
      class="c"
      event-members
      title="Лидеры и эксперты"
      [rows]="curators()"
      [pool]="s.memberPool"
      [types]="memberTypes"
      [roles]="curatorRoles"
      [cols]="curatorCols"
      memberLabel="Сотрудник"
      edit="none"
      filters
      paging="pages"
      roleMode="multi"
    ></div>
    <div
      class="c"
      event-members
      title="Сотрудники с должностью"
      [rows]="staff()"
      [pool]="s.memberPool"
      [types]="memberTypes"
      [roles]="staffRoles()"
      [cols]="staffCols"
      memberLabel="Сотрудник"
      roleLabel="Грейд"
      fromLabel="Дата присвоения"
      edit="none"
      filters
      paging="pages"
      roleMode="single"
    ></div>
  `,
  styleUrls: ['../career-road/career-road.scss', '../career-req/career-req.scss'],
  encapsulation: ViewEncapsulation.None,
  host: { class: 'hrview' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CareerHrView {
  protected readonly s = inject(CareerRoleStore);
  protected readonly nav = inject(NavService);

  /** какой грейд открыт в требованиях. Цвета ступеней от этого не зависят: все серые */
  protected readonly grade = signal('');
  /** карточка «Дополнительные требования» */
  protected readonly extraOpen = signal(true);
  protected readonly memberTypes = EVM_TYPES;
  protected readonly staffCols: EvCol[] = ['member', 'role', 'from'];
  /** лидер и эксперты не зависят от выбранного грейда */
  protected readonly curatorRoles = ['Лидер должности', 'Эксперт'];
  protected readonly curatorCols: EvCol[] = ['member', 'role', 'from'];
  /** список уже сужен выбранным грейдом, поэтому фильтр предлагает только его */
  protected readonly staff = computed(() => this.s.holders().filter((h) => h.roles.includes(this.grade())));
  protected readonly staffRoles = computed(() => (this.grade() ? [this.grade()] : []));
  private readonly openedOn = signal<{ grade: string; comps: string[] }>({ grade: '', comps: [] });
  protected readonly curators = computed(() => this.s.members().filter((m) => m.n && (m.roles.includes('Лидер должности') || m.roles.includes('Эксперт'))));
  protected readonly current = computed(() => this.s.grades().find((g) => g.name === this.grade()));
  protected readonly opened = computed(() => (this.openedOn().grade === this.grade() ? this.openedOn().comps : []));
  /** в таблице грейда только компетенции с заданным уровнем */
  protected readonly gradeComps = computed(() => {
    const g = this.grade();
    return this.s.comps().filter((c) => !!c.levels[g]);
  });

  constructor() {
    effect(() => {
      const names = this.s.gradeNames();
      const cur = this.grade();
      if (!names.includes(cur)) untracked(() => this.grade.set(names[0] || ''));
    });
  }

  /** те же поля, что в форме грейда, сверху вниз. Пустое пояснение не показываем */
  protected extras(g: { expBand: string; exp: string; eduLevel: string; edu: string }): { l: string; v: string }[] {
    const rows: { l: string; v: string }[] = [];
    if (EXP_LABEL[g.expBand]) rows.push({ l: 'Опыт', v: EXP_LABEL[g.expBand] });
    if (g.exp) rows.push({ l: 'Требования к опыту', v: g.exp });
    if (g.eduLevel) rows.push({ l: 'Уровень образования', v: g.eduLevel });
    if (g.edu) rows.push({ l: 'Требования к образованию', v: g.edu });
    return rows;
  }
  protected compCount(grade: string): number {
    return this.s.comps().filter((c) => !!c.levels[grade]).length;
  }
  protected criteria(): string[] {
    return CP_CRITERIA[this.grade()] || [];
  }
  protected ways(comp: string): CpWay[] {
    const grade = this.grade();
    return (CP_WAYS[comp] || []).filter((w) => w.grades.includes(grade));
  }
  /** тип материала, длительность и грейд. Срок назначения — дата сотрудника, в шаблоне ее нет */
  protected facts(w: CpWay): { icon: string; text: string }[] {
    return ctWayFacts(w, this.grade() ? [this.grade()] : []);
  }
  protected isOpen(comp: string): boolean {
    return this.opened().includes(comp);
  }
  protected toggle(comp: string): void {
    const grade = this.grade();
    const cur = this.openedOn().grade === grade ? this.openedOn().comps : [];
    this.openedOn.set({ grade, comps: cur.includes(comp) ? cur.filter((c) => c !== comp) : [...cur, comp] });
  }
  protected openWay(w: CpWay): void {
    const link = w.link;
    if (!link) return;
    if (link.page === 'kb') this.nav.go('kb', { kbo: link.id });
    else this.nav.go('course', link.ev ? { crs: link.id, kind: 'trn' } : { crs: link.id });
  }
}
