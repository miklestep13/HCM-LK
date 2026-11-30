import { ChangeDetectionStrategy, Component, ViewEncapsulation, inject } from '@angular/core';
import { adaptPack } from '../../core/adapt-pack';
import { NavService } from '../../core/navigation/nav.service';

/** Заглушка выгрузки одного раздела: пункт меню есть, страницы раздела нет. */
@Component({
  selector: 'app-pack-empty',
  template: `
    <div class="c">
      <div class="cb pkempty">
        <b>В этой выгрузке нет этого раздела</b>
        @if (adapt()) {
          <p>Здесь только адаптация HR. Планы, шаблоны и этапы — в меню «Управление персоналом → Аттестация → Адаптации».</p>
          <button class="btn pri" type="button" (click)="nav.go('adapt')">К адаптации</button>
        } @else {
          <p>Карьера — в меню «Мой кабинет». Профили должностей — в «Управление персоналом».</p>
        }
      </div>
    </div>
  `,
  styles: `
    .pkempty {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      padding: 48px 24px;
      text-align: center;
    }
    .pkempty b {
      font: var(--q-font-ui-headline-3);
      color: var(--q-content-text);
    }
    .pkempty p {
      margin: 0;
      max-width: 460px;
      font: var(--q-font-ui-body-2);
      color: var(--q-base-500);
    }
  `,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'pg' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PackEmpty {
  protected readonly nav = inject(NavService);
  protected readonly adapt = adaptPack;
}
