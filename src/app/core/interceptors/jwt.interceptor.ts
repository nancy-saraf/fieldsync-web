import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

export const jwtInterceptor: HttpInterceptorFn = (request, next) => {
  const isApiRequest =
    /^\/api\//.test(request.url) || /^https?:\/\/[^/]+\/api\//i.test(request.url);

  if (!isApiRequest) return next(request);

  const auth = inject(AuthService);
  let headers = request.headers.set('X-Branch-Id', auth.currentBranchId());
  const token = auth.token();
  const userId = auth.currentUser()?.id;

  if (token) headers = headers.set('Authorization', `Bearer ${token}`);
  if (userId) headers = headers.set('X-User-Id', userId);

  return next(request.clone({ headers }));
};
