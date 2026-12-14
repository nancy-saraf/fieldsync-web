import { Route, Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/guards/auth.guard';
import { UserRole } from './core/models/auth.model';

const loadMainLayout = () =>
  import('./features/layout/main-layout.component').then((module) => module.MainLayoutComponent);

function protectedRoute(path: string, title: string, allowedRoles?: readonly UserRole[]): Route {
  return {
    path,
    loadComponent: loadMainLayout,
    canActivate: allowedRoles ? [authGuard, roleGuard(allowedRoles)] : [authGuard],
    data: { title },
  };
}

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login.component').then((module) => module.LoginComponent),
  },
  protectedRoute('dashboard', 'Dashboard'),
  {
    ...protectedRoute('customers', 'Customers'),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/customers/customer-dashboard.component').then(
            (module) => module.CustomerDashboardComponent,
          ),
      },
    ],
  },
  {
    ...protectedRoute('installations', 'Installation Jobs'),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/installations/engineer-job-list.component').then(
            (module) => module.EngineerJobListComponent,
          ),
      },
    ],
  },
  {
    ...protectedRoute('payments', 'Payments', ['Admin', 'OfficeStaff']),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/payments/payment-dashboard.component').then(
            (module) => module.PaymentDashboardComponent,
          ),
      },
    ],
  },
  protectedRoute('audit-logs', 'Audit Logs', ['Admin']),
  { path: '', pathMatch: 'full', redirectTo: 'customers' },
  { path: '**', redirectTo: 'customers' },
];
