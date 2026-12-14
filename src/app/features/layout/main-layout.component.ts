import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink, RouterLinkActive } from '@angular/router';
import {
  Building2,
  ClipboardList,
  CreditCard,
  LUCIDE_ICONS,
  LayoutDashboard,
  LogOut,
  LucideAngularModule,
  LucideIconProvider,
  MapPin,
  Users,
  Wifi,
  WifiOff,
  Wrench,
} from 'lucide-angular';
import type { LucideIconData } from 'lucide-angular';
import { UserRole } from '../../core/models/auth.model';
import { AuthService } from '../../core/services/auth.service';

interface NavigationItem {
  label: string;
  mobileLabel: string;
  path: string;
  icon: LucideIconData;
  roles?: readonly UserRole[];
}

const NAVIGATION_ITEMS: readonly NavigationItem[] = [
  { label: 'Dashboard', mobileLabel: 'Home', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Customers', mobileLabel: 'Customers', path: '/customers', icon: Users },
  { label: 'Installation Jobs', mobileLabel: 'Jobs', path: '/installations', icon: Wrench },
  {
    label: 'Payments',
    mobileLabel: 'Payments',
    path: '/payments',
    icon: CreditCard,
    roles: ['Admin', 'OfficeStaff'],
  },
  {
    label: 'Audit Logs',
    mobileLabel: 'Audit',
    path: '/audit-logs',
    icon: ClipboardList,
    roles: ['Admin'],
  },
];

const MAIN_LAYOUT_ICONS = {
  Building2,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  LogOut,
  MapPin,
  Users,
  Wrench,
  Wifi,
  WifiOff,
};

@Component({
  selector: 'app-main-layout',
  imports: [LucideAngularModule, RouterLink, RouterLinkActive],
  providers: [
    {
      provide: LUCIDE_ICONS,
      useValue: new LucideIconProvider(MAIN_LAYOUT_ICONS),
      multi: true,
    },
  ],
  templateUrl: './main-layout.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MainLayoutComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly branches = this.auth.branches;
  readonly currentBranchId = this.auth.currentBranchId;
  readonly currentUser = this.auth.currentUser;
  readonly icons = MAIN_LAYOUT_ICONS;
  readonly isOnline = signal(true);
  private readonly routeData = toSignal(this.route.data, {
    initialValue: this.route.snapshot.data,
  });

  readonly pageTitle = computed(() => {
    const title = this.routeData()['title'];
    return typeof title === 'string' ? title : 'Dashboard';
  });
  readonly currentBranch = computed(
    () => this.branches().find((branch) => branch.id === this.currentBranchId()) ?? null,
  );
  readonly userInitials = computed(() => {
    const name = this.currentUser()?.fullName.trim();
    return name
      ? name
          .split(/\s+/)
          .slice(0, 2)
          .map((part) => part.charAt(0))
          .join('')
          .toUpperCase()
      : 'FS';
  });
  readonly navigationItems = computed(() => {
    const role = this.currentUser()?.role;
    return NAVIGATION_ITEMS.filter(
      (item) => !item.roles || (role !== undefined && item.roles.includes(role)),
    );
  });

  switchBranch(branchId: string): void {
    if (this.branches().some((branch) => branch.id === branchId)) {
      this.auth.switchBranch(branchId);
    }
  }

  toggleNetworkStatus(): void {
    this.isOnline.update((online) => !online);
  }

  signOut(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }
}
