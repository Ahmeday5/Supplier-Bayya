import { AbstractControl, FormGroup } from '@angular/forms';
import { ApiError } from '../../core/http/api-error';

/** Pattern used for whole numbers (quantities, limits) → gets a specific message. */
const INTEGER_PATTERN = String(/^\d+$/);

/**
 * The Arabic message for a control's first error, once the user touched it.
 * Templates: `@if (errorOf(form.controls.price); as e) { <span>{{ e }}</span> }`
 */
export function errorOf(control: AbstractControl | null | undefined): string | null {
  if (!control || !control.errors || !(control.touched || control.dirty)) return null;
  const e = control.errors;
  if (e['server']) return e['server'];
  if (e['required']) return 'هذا الحقل مطلوب';
  if (e['maxlength']) return `الحد الأقصى ${e['maxlength'].requiredLength} حرف`;
  if (e['minlength']) return `الحد الأدنى ${e['minlength'].requiredLength} أحرف`;
  if (e['min']) return `القيمة يجب ألا تقل عن ${e['min'].min}`;
  if (e['max']) return `القيمة يجب ألا تزيد عن ${e['max'].max}`;
  if (e['email']) return 'البريد الإلكتروني غير صحيح';
  if (e['pattern']) {
    // Validators.pattern(/re/) stores `requiredPattern` as the regex's toString().
    return String(e['pattern'].requiredPattern) === INTEGER_PATTERN
      ? 'أدخل رقمًا صحيحًا بدون كسور'
      : 'الصيغة غير صحيحة';
  }
  const custom = Object.values(e).find((v) => typeof v === 'string');
  return (custom as string | undefined) ?? 'قيمة غير صحيحة';
}

/**
 * Puts ASP.NET validation errors (`errors: { Price: [...] }`) on the matching
 * controls. Returns true when at least one field error was applied.
 */
export function applyServerErrors(form: FormGroup, error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  let applied = false;
  for (const [field, message] of Object.entries(error.fieldErrors)) {
    const control = form.get(field);
    if (control) {
      control.setErrors({ ...control.errors, server: message });
      control.markAsTouched();
      applied = true;
    }
  }
  return applied;
}
