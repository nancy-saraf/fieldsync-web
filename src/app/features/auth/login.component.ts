import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { LucideDynamicIcon, LucideEye, LucideEyeOff } from '@lucide/angular';
import { AuthService } from '../../core/services/auth.service';
import { DEMO_PASSWORD } from '../../core/data/demo-data';

@Component({
  selector: 'app-login',
  imports: [LucideDynamicIcon, ReactiveFormsModule],
  templateUrl: './login.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly branches = this.auth.branches;
  readonly currentUser = this.auth.currentUser;
  readonly isLoading = signal(false);
  readonly passwordVisible = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly passwordIcons = { Eye: LucideEye, EyeOff: LucideEyeOff };
  readonly loginForm = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
    branchId: [this.auth.currentBranchId(), Validators.required],
  });

  choosePreset(role: 'OfficeStaff' | 'FieldEngineer'): void {
    const email =
      role === 'OfficeStaff' ? 'office.staff@fieldsync.test' : 'field.engineer@fieldsync.test';
    this.loginForm.controls.email.setValue(email);
    this.loginForm.controls.password.setValue(DEMO_PASSWORD);
    this.loginForm.controls.email.markAsTouched();
    this.errorMessage.set(null);
  }

  togglePasswordVisibility(): void {
    this.passwordVisible.update((visible) => !visible);
  }

  continueToOperations(): void {
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    const destination =
      returnUrl?.startsWith('/') && !returnUrl.startsWith('//') ? returnUrl : '/dashboard';
    void this.router.navigateByUrl(destination);
  }

  submit(): void {
    this.errorMessage.set(null);
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.auth
      .login(this.loginForm.getRawValue())
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: () => this.continueToOperations(),
        error: (error: unknown) => this.errorMessage.set(this.getErrorMessage(error)),
      });
  }

  logout(): void {
    this.auth.logout();
  }

  private getErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse && typeof error.error?.message === 'string') {
      return error.error.message;
    }
    return 'Sign-in failed. Check your credentials and try again.';
  }
}
