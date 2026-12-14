import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import {
  CustomerRecord,
  CustomerService,
  CustomerServiceRecord,
} from '../../core/services/customer.service';
import {
  PaymentCallbackPayload,
  PaymentProvider,
  PaymentService,
} from '../../core/services/payment.service';

type ActivationStatus = 'PendingPayment' | 'PendingInstallation' | 'Active';

interface ServiceActivationRow {
  customerId: string;
  customerName: string;
  service: CustomerServiceRecord;
  status: ActivationStatus;
}

interface ProcessedPayment {
  transactionId: string;
  amount: number;
  idempotencyKey: string;
  processedAt: string;
  duplicate: boolean;
}

@Component({
  selector: 'app-payment-dashboard',
  imports: [CurrencyPipe, DatePipe, ReactiveFormsModule],
  templateUrl: './payment-dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentDashboardComponent implements OnInit {
  private readonly customerService = inject(CustomerService);
  private readonly paymentService = inject(PaymentService);
  private readonly formBuilder = inject(FormBuilder);

  readonly customers = signal<CustomerRecord[]>([]);
  readonly history = signal<ProcessedPayment[]>([]);
  readonly idempotencyKey = signal('');
  readonly lastPayload = signal<PaymentCallbackPayload | null>(null);
  readonly busy = signal(false);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly feedbackMessage = signal<string | null>(null);
  readonly feedbackKind = signal<'success' | 'error'>('success');

  readonly selectedCustomer = computed(
    () =>
      this.customers().find((customer) => customer.id === this.form.controls.customerId.value) ??
      null,
  );
  readonly selectedServices = computed(() => this.selectedCustomer()?.services ?? []);
  readonly activationServices = computed<ServiceActivationRow[]>(() =>
    this.customers().flatMap((customer) =>
      (customer.services ?? []).map((service) => ({
        customerId: customer.id,
        customerName: customer.name,
        service,
        status: this.activationStatus(service),
      })),
    ),
  );

  readonly form = this.formBuilder.nonNullable.group({
    customerId: ['', Validators.required],
    serviceId: ['', Validators.required],
    amount: [0, [Validators.required, Validators.min(0.01)]],
    provider: this.formBuilder.nonNullable.control<PaymentProvider>('Stripe', Validators.required),
  });

  ngOnInit(): void {
    this.loadCustomers();
  }

  loadCustomers(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.customerService
      .getCustomers(1, 100)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (customers) => {
          this.customers.set(customers);
          const firstCustomer = customers[0];
          if (firstCustomer) {
            this.form.patchValue({
              customerId: firstCustomer.id,
              serviceId: firstCustomer.services?.[0]?.id ?? '',
              amount: firstCustomer.services?.[0]?.purchasedPrice ?? 0,
            });
          }
        },
        error: () => this.errorMessage.set('Customers and services could not be loaded.'),
      });
  }

  onCustomerChange(customerId: string): void {
    const customer = this.customers().find((entry) => entry.id === customerId);
    const firstService = customer?.services?.[0];
    this.form.patchValue({
      customerId,
      serviceId: firstService?.id ?? '',
      amount: firstService?.purchasedPrice ?? 0,
    });
    this.lastPayload.set(null);
    this.feedbackMessage.set(null);
  }

  onServiceChange(serviceId: string): void {
    const service = this.selectedServices().find((entry) => entry.id === serviceId);
    this.form.patchValue({ serviceId, amount: service?.purchasedPrice ?? 0 });
    this.lastPayload.set(null);
    this.feedbackMessage.set(null);
  }

  generateIdempotencyKey(): void {
    this.idempotencyKey.set(globalThis.crypto.randomUUID());
    this.lastPayload.set(null);
    this.feedbackMessage.set(null);
  }

  processPaymentCallback(): void {
    if (this.form.invalid || !this.idempotencyKey() || this.busy()) {
      this.form.markAllAsTouched();
      if (!this.idempotencyKey()) {
        this.feedbackKind.set('error');
        this.feedbackMessage.set('Generate a unique idempotency key before processing.');
      }
      return;
    }

    const values = this.form.getRawValue();
    const payload: PaymentCallbackPayload = {
      customerId: values.customerId,
      serviceId: values.serviceId,
      amount: values.amount,
      provider: values.provider,
      providerTransactionId: globalThis.crypto.randomUUID(),
      idempotencyKey: this.idempotencyKey(),
    };
    this.lastPayload.set(payload);
    this.sendPayload(payload, false);
  }

  sendDuplicateCallback(): void {
    const payload = this.lastPayload();
    if (payload && !this.busy()) this.sendPayload(payload, true);
  }

  activationStatus(service: CustomerServiceRecord): ActivationStatus {
    if (service.status) return service.status;
    if (service.paymentSatisfied && service.installationSatisfied) return 'Active';
    if (service.paymentSatisfied) return 'PendingInstallation';
    return 'PendingPayment';
  }

  private sendPayload(payload: PaymentCallbackPayload, duplicateAttempt: boolean): void {
    this.busy.set(true);
    this.errorMessage.set(null);
    this.feedbackMessage.set(null);
    this.paymentService
      .simulatePaymentCallback(payload)
      .pipe(finalize(() => this.busy.set(false)))
      .subscribe({
        next: (response) => {
          const duplicate =
            duplicateAttempt || response.duplicate === true || response.isDuplicate === true;
          this.feedbackKind.set('success');
          this.feedbackMessage.set(
            duplicate
              ? '200 OK: Duplicate Callback Handled Safely (Idempotency Key Recognized)'
              : '200 OK: Payment accepted, Service Activated',
          );
          this.history.update((payments) => [
            {
              transactionId: response.providerTransactionId ?? payload.providerTransactionId,
              amount: payload.amount,
              idempotencyKey: payload.idempotencyKey,
              processedAt: new Date().toISOString(),
              duplicate,
            },
            ...payments,
          ]);
        },
        error: (error: unknown) => {
          this.feedbackKind.set('error');
          if (error instanceof HttpErrorResponse && error.status === 409) {
            this.feedbackMessage.set(
              '409 Conflict: Payment callback could not be applied to this service.',
            );
            return;
          }
          this.errorMessage.set('Payment callback failed. Check the service and try again.');
        },
      });
  }
}
