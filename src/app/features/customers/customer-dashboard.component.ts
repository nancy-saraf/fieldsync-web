import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import {
  CreateCustomerDto,
  CustomerAddressType,
  CustomerRecord,
  CustomerService,
  UpdateCustomerDto,
} from '../../core/services/customer.service';

const PAGE_SIZE = 10;

@Component({
  selector: 'app-customer-dashboard',
  imports: [ReactiveFormsModule],
  templateUrl: './customer-dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomerDashboardComponent implements OnInit {
  private readonly customerService = inject(CustomerService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly auth = inject(AuthService);

  readonly customers = signal<CustomerRecord[]>([]);
  readonly page = signal(1);
  readonly busy = signal(false);
  readonly saving = signal(false);
  readonly modalOpen = signal(false);
  readonly editingCustomer = signal<CustomerRecord | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  readonly currentBranch = computed(
    () => this.auth.branches().find((branch) => branch.id === this.auth.currentBranchId()) ?? null,
  );
  readonly totalCustomers = computed(() => this.customers().length);
  readonly activeCustomers = computed(
    () => this.customers().filter((customer) => this.isActive(customer)).length,
  );
  readonly pendingInstallations = computed(() =>
    this.customers().reduce((total, customer) => total + (customer.pendingInstallations ?? 0), 0),
  );
  readonly activeSubscriptions = computed(() =>
    this.customers().reduce((total, customer) => total + (customer.activeSubscriptions ?? 0), 0),
  );

  readonly form = this.formBuilder.nonNullable.group({
    customerNumber: ['', Validators.required],
    name: ['', Validators.required],
    contactEmail: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, Validators.pattern(/^[+()0-9 .-]{7,20}$/)]],
    street: ['', Validators.required],
    city: ['', Validators.required],
    state: ['', Validators.required],
    postalCode: ['', Validators.required],
    addressType: this.formBuilder.nonNullable.control<CustomerAddressType>('Installation'),
  });

  ngOnInit(): void {
    this.loadCustomers();
  }

  loadCustomers(search = ''): void {
    this.busy.set(true);
    this.errorMessage.set(null);
    this.customerService
      .getCustomers(this.page(), PAGE_SIZE, search)
      .pipe(finalize(() => this.busy.set(false)))
      .subscribe({
        next: (customers) => this.customers.set(customers),
        error: () => this.errorMessage.set('Customers could not be loaded. Please try again.'),
      });
  }

  searchCustomers(search: string): void {
    this.page.set(1);
    this.loadCustomers(search.trim());
  }

  changePage(direction: -1 | 1, search: string): void {
    const nextPage = this.page() + direction;
    if (nextPage < 1 || (direction > 0 && this.customers().length < PAGE_SIZE)) return;
    this.page.set(nextPage);
    this.loadCustomers(search.trim());
  }

  openCreateModal(): void {
    this.editingCustomer.set(null);
    this.form.reset({
      customerNumber: '',
      name: '',
      contactEmail: '',
      phone: '',
      street: '',
      city: '',
      state: '',
      postalCode: '',
      addressType: 'Installation',
    });
    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(customer: CustomerRecord): void {
    this.editingCustomer.set(customer);
    this.form.reset({
      customerNumber: customer.customerNumber,
      name: customer.name,
      contactEmail: customer.contactEmail ?? '',
      phone: customer.phone ?? '',
      street: customer.address?.street ?? '',
      city: customer.address?.city ?? '',
      state: customer.address?.state ?? '',
      postalCode: customer.address?.postalCode ?? '',
      addressType: customer.address?.addressType ?? 'Installation',
    });
    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    this.modalOpen.set(false);
    this.editingCustomer.set(null);
    this.form.reset();
  }

  saveCustomer(search: string): void {
    const customer = this.editingCustomer();
    const requiredControls = customer
      ? [
          this.form.controls.customerNumber,
          this.form.controls.name,
          this.form.controls.contactEmail,
          this.form.controls.phone,
        ]
      : Object.values(this.form.controls);

    if (requiredControls.some((control) => control.invalid) || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();
    this.saving.set(true);
    this.errorMessage.set(null);

    const request = customer
      ? this.customerService.updateCustomer(customer.id, {
          name: values.name,
          contactEmail: values.contactEmail,
          phone: values.phone,
        } satisfies UpdateCustomerDto)
      : this.customerService.createCustomer({
          customerNumber: values.customerNumber,
          name: values.name,
          contactEmail: values.contactEmail,
          phone: values.phone,
          address: {
            street: values.street,
            city: values.city,
            state: values.state,
            postalCode: values.postalCode,
            addressType: values.addressType,
            isPrimary: true,
          },
        } satisfies CreateCustomerDto);

    request.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.modalOpen.set(false);
        this.editingCustomer.set(null);
        this.successMessage.set(customer ? 'Customer updated.' : 'Customer registered.');
        this.loadCustomers(search.trim());
      },
      error: () => this.errorMessage.set('Customer could not be saved. Please try again.'),
    });
  }

  deleteCustomer(customer: CustomerRecord, search: string): void {
    if (!window.confirm(`Delete ${customer.name}? This action cannot be undone.`)) return;

    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.customerService.deleteCustomer(customer.id).subscribe({
      next: () => {
        this.successMessage.set('Customer deleted.');
        if (this.customers().length === 1 && this.page() > 1) this.page.update((page) => page - 1);
        this.loadCustomers(search.trim());
      },
      error: () => this.errorMessage.set('Customer could not be deleted. Please try again.'),
    });
  }

  isActive(customer: CustomerRecord): boolean {
    return customer.isActive === true || customer.status?.toLowerCase() === 'active';
  }

  addressLabel(customer: CustomerRecord): string {
    const address = customer.address;
    return address
      ? [address.street, address.city, address.state, address.postalCode].filter(Boolean).join(', ')
      : 'No address';
  }
}
