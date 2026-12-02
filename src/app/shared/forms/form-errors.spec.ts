import { FormControl, Validators } from '@angular/forms';
import { errorOf } from './form-errors';

describe('errorOf', () => {
  const touched = (control: FormControl) => {
    control.markAsTouched();
    return control;
  };

  it('stays silent until the user touched the field', () => {
    expect(errorOf(new FormControl('', Validators.required))).toBeNull();
  });

  it('returns Arabic messages for the built-in validators', () => {
    expect(errorOf(touched(new FormControl('', Validators.required)))).toBe('هذا الحقل مطلوب');
    expect(errorOf(touched(new FormControl(0, Validators.min(1))))).toBe('القيمة يجب ألا تقل عن 1');
  });

  it('has a specific message for whole numbers', () => {
    const control = touched(new FormControl<number | string>('1.5', Validators.pattern(/^\d+$/)));
    expect(errorOf(control)).toBe('أدخل رقمًا صحيحًا بدون كسور');
  });

  it('prefers the server message', () => {
    const control = touched(new FormControl('x'));
    control.setErrors({ server: 'الاسم مستخدم بالفعل' });
    expect(errorOf(control)).toBe('الاسم مستخدم بالفعل');
  });
});
