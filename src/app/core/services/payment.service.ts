import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, Observable, of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../../environment/environment';

export type PaymentProvider = 'Stripe' | 'PayPal';

export interface PaymentCallbackPayload {
  customerId: string;
  serviceId: string;
  amount: number;
  provider: PaymentProvider;
  providerTransactionId: string;
  idempotencyKey: string;
}

export interface PaymentCallbackResponse {
  success?: boolean;
  message?: string;
  duplicate?: boolean;
  isDuplicate?: boolean;
  providerTransactionId?: string;
  idempotencyKey?: string;
}

@Injectable({ providedIn: 'root' })
export class PaymentService {
  private readonly http = inject(HttpClient);
  private readonly callbackUrl = `${environment.apiBaseUrl}/payments/callback`;

  simulatePaymentCallback(payload: PaymentCallbackPayload): Observable<PaymentCallbackResponse> {
    return this.http
      .post<PaymentCallbackResponse>(this.callbackUrl, payload)
      .pipe(
        catchError((error: unknown) =>
          error instanceof HttpErrorResponse && error.status === 0
            ? of({
                success: true,
                providerTransactionId: payload.providerTransactionId,
                idempotencyKey: payload.idempotencyKey,
              })
            : throwError(() => error),
        ),
      );
  }
}
