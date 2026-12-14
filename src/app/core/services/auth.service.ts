import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, Observable, of, tap, throwError } from 'rxjs';
import { Branch, LoginRequest, LoginResponse, User } from '../models/auth.model';
import { createDemoLogin, DEMO_PASSWORD } from '../data/demo-data';

const DEFAULT_BRANCH_ID = 'b1111111-1111-4111-a111-111111111111';
const TOKEN_STORAGE_KEY = 'fieldsync.auth.token';
const USER_STORAGE_KEY = 'fieldsync.auth.user';
const BRANCH_STORAGE_KEY = 'branchId';
const LEGACY_BRANCH_STORAGE_KEY = 'fieldsync.auth.branchId';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  readonly branches = signal<Branch[]>([
    {
      id: DEFAULT_BRANCH_ID,
      name: 'North Regional Hub',
      code: 'NORTH',
      region: 'North',
    },
    {
      id: 'b2222222-2222-4222-a222-222222222222',
      name: 'South Operations Center',
      code: 'SOUTH',
      region: 'South',
    },
  ]);
  readonly currentUser = signal<User | null>(this.readUser());
  readonly token = signal<string | null>(this.readToken());
  readonly currentBranchId = signal<string>(this.readBranchId());

  readonly isAuthenticated = computed(() => Boolean(this.token() && this.currentUser()));
  readonly isEngineer = computed(() => this.currentUser()?.role === 'FieldEngineer');
  readonly isOfficeStaff = computed(() => this.currentUser()?.role === 'OfficeStaff');

  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>('/api/auth/login', credentials).pipe(
      tap(({ token, user }) => {
        this.token.set(token);
        this.currentUser.set(user);
        this.currentBranchId.set(user.branchId);
        this.persistSession();
      }),
      catchError((error: unknown) => {
        if (
          error instanceof HttpErrorResponse &&
          (error.status === 0 || error.status === 401) &&
          credentials.password === DEMO_PASSWORD
        ) {
          const demoLogin = createDemoLogin(credentials.email, credentials.branchId);
          if (demoLogin) {
            this.token.set(demoLogin.token);
            this.currentUser.set(demoLogin.user);
            this.currentBranchId.set(demoLogin.user.branchId);
            this.persistSession();
            return of(demoLogin);
          }
        }
        return throwError(() => error);
      }),
    );
  }

  logout(): void {
    this.token.set(null);
    this.currentUser.set(null);
    this.removeStoredValue(TOKEN_STORAGE_KEY);
    this.removeStoredValue(USER_STORAGE_KEY);
  }

  switchBranch(branchId: string): void {
    this.currentBranchId.set(branchId);
    this.storeValue(BRANCH_STORAGE_KEY, branchId);
  }

  private persistSession(): void {
    const user = this.currentUser();
    const token = this.token();

    if (user && token) {
      this.storeValue(USER_STORAGE_KEY, JSON.stringify(user));
      this.storeValue(TOKEN_STORAGE_KEY, token);
      this.storeValue(BRANCH_STORAGE_KEY, this.currentBranchId());
    }
  }

  private readToken(): string | null {
    try {
      return typeof localStorage === 'undefined' ? null : localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  }

  private readUser(): User | null {
    try {
      if (typeof localStorage === 'undefined') return null;
      const value = localStorage.getItem(USER_STORAGE_KEY);
      return value ? (JSON.parse(value) as User) : null;
    } catch {
      return null;
    }
  }

  private readBranchId(): string {
    try {
      return (
        (typeof localStorage === 'undefined'
          ? null
          : (localStorage.getItem(BRANCH_STORAGE_KEY) ??
            localStorage.getItem(LEGACY_BRANCH_STORAGE_KEY))) ?? DEFAULT_BRANCH_ID
      );
    } catch {
      return DEFAULT_BRANCH_ID;
    }
  }

  private storeValue(key: string, value: string): void {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
    } catch {}
  }

  private removeStoredValue(key: string): void {
    try {
      if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
    } catch {}
  }
}
