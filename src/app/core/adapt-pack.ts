import { signal } from '@angular/core';

/** Выгрузка «только адаптация HR»: в адресе export=adapt. Обычный прототип этот флаг не ставит. */
export const adaptPack = signal(/[?&]export=adapt\b/.test(location.href));
