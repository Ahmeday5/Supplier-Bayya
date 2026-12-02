import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { AuthApi } from '../../../../core/services/auth-api.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly authApi = inject(AuthApi);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    phoneNumber: ['', Validators.required],
    rememberMe: [false],
  });

  protected readonly isLoading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected onSubmit(): void {
    this.errorMessage.set(null);

    if (this.form.invalid) {
      this.errorMessage.set('يرجى تعبئة جميع الحقول بشكل صحيح.');
      return;
    }

    this.isLoading.set(true);
    this.authApi
      .login(this.form.getRawValue())
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (response) => {
          try {
            this.authService.login(response);
          } catch (error) {
            this.errorMessage.set(error instanceof Error ? error.message : 'حدث خطأ غير معروف.');
            return;
          }
          this.router.navigate(['/orders']);
        },
        error: (error) => this.errorMessage.set(error.message || 'حدث خطأ غير معروف.'),
      });
  }
}
