import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

export const branchInterceptor: HttpInterceptorFn = (request, next) => {
  const isApiRequest =
    /^\/api\//.test(request.url) || /^https?:\/\/[^/]+\/api\//i.test(request.url);

  if (!isApiRequest) return next(request);

  const branchId = inject(AuthService).currentBranchId();
  return next(request.clone({ setHeaders: { 'X-Branch-Id': branchId } }));
};
