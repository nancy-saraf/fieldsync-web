import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import {
  LucideAlertTriangle,
  LucideBuilding2,
  LucideCheck,
  LucideClipboardList,
  LucideCreditCard,
  LucideEye,
  LucideEyeOff,
  LucideLayoutDashboard,
  LucideLogOut,
  LucideMapPin,
  LucideMenu,
  LucidePen,
  LucidePhone,
  LucidePlus,
  LucideRefreshCw,
  LucideSettings,
  LucideShield,
  LucideTrash2,
  LucideUsers,
  LucideWifi,
  LucideWifiOff,
  LucideWrench,
  LucideX,
  provideLucideIcons,
} from '@lucide/angular';

import { routes } from './app.routes';
import { branchInterceptor } from './core/interceptors/branch.interceptor';
import { jwtInterceptor } from './core/interceptors/jwt.interceptor';

const APP_ICONS = [
  LucideUsers,
  LucidePen,
  LucideTrash2,
  LucidePlus,
  LucideCheck,
  LucideAlertTriangle,
  LucideShield,
  LucideMapPin,
  LucidePhone,
  LucideSettings,
  LucideRefreshCw,
  LucideCreditCard,
  LucideEye,
  LucideEyeOff,
  LucideLayoutDashboard,
  LucideLogOut,
  LucideBuilding2,
  LucideClipboardList,
  LucideMenu,
  LucideWifi,
  LucideWifiOff,
  LucideWrench,
  LucideX,
];

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([branchInterceptor, jwtInterceptor])),
    provideLucideIcons(...APP_ICONS),
  ],
};
