import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  ActivatedRoute,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import {
  LucideBuilding2,
  LucideClipboardList,
  LucideCreditCard,
  LucideDynamicIcon,
  LucideLayoutDashboard,
  LucideLogOut,
  LucideMapPin,
  LucideMenu,
  LucideUsers,
  LucideWifi,
  LucideWifiOff,
  LucideWrench,
  LucideX,
} from '@lucide/angular';
import type { LucideIcon } from '@lucide/angular';
import { UserRole } from '../../core/models/auth.model';
import { AuthService } from '../../core/services/auth.service';
import { CustomerDashboardComponent } from '../customers/customer-dashboard.component';

interface NavigationItem {
  label: string;
  mobileLabel: string;
  path: string;
  icon: LucideIcon;
  roles?: readonly UserRole[];
}

const NAVIGATION_ITEMS: readonly NavigationItem[] = [
  { label: 'Dashboard', mobileLabel: 'Home', path: '/dashboard', icon: LucideLayoutDashboard },
  { label: 'Customers', mobileLabel: 'Customers', path: '/customers', icon: LucideUsers },
  { label: 'Installation Jobs', mobileLabel: 'Jobs', path: '/installations', icon: LucideWrench },
  {
    label: 'Payments',
    mobileLabel: 'Payments',
    path: '/payments',
    icon: LucideCreditCard,
    roles: ['Admin', 'OfficeStaff'],
  },
  {
    label: 'Audit Logs',
    mobileLabel: 'Audit',
    path: '/audit-logs',
    icon: LucideClipboardList,
    roles: ['Admin'],
  },
];

const MAIN_LAYOUT_ICONS = {
  Building2: LucideBuilding2,
  ClipboardList: LucideClipboardList,
  CreditCard: LucideCreditCard,
  LayoutDashboard: LucideLayoutDashboard,
  LogOut: LucideLogOut,
  MapPin: LucideMapPin,
  Menu: LucideMenu,
  Users: LucideUsers,
  Wrench: LucideWrench,
  Wifi: LucideWifi,
  WifiOff: LucideWifiOff,
  X: LucideX,
};

@Component({
  selector: 'app-main-layout',
  imports: [
    CustomerDashboardComponent,
    LucideDynamicIcon,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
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
  readonly mobileMenuOpen = signal(false);
  readonly simulatedRole = signal<UserRole>(
    this.auth.currentUser()?.role === 'FieldEngineer' ? 'FieldEngineer' : 'OfficeStaff',
  );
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
    const role = this.simulatedRole();
    return NAVIGATION_ITEMS.filter(
      (item) => !item.roles || (role !== undefined && item.roles.includes(role)),
    );
  });

  setSimulatedRole(role: UserRole): void {
    if (role === 'OfficeStaff' || role === 'FieldEngineer') this.simulatedRole.set(role);
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((open) => !open);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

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
