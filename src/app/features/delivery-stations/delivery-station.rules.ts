import { Validators } from '@angular/forms';

/** Minimum order price of a zone — same rules when adding and when editing. */
export const MIN_ORDER_VALIDATORS = [
  Validators.required,
  Validators.min(1),
  Validators.max(1_000_000),
];

/** Pre-filled value for newly selected zones (same as before the redesign). */
export const DEFAULT_MIN_ORDER = 1;
