import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import {
  CreateCustomerDto,
  CustomerAddressType,
  CustomerRecord,
  CustomerService,
  UpdateCustomerDto,
} from '../../core/services/customer.service';

const PAGE_SIZE = 10;

@Component({
  selector: 'app-customer-management',
  imports: [ReactiveFormsModule],
  templateUrl: './customer-management.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomerManagementComponent implements OnInit {
  private readonly customerService = inject(CustomerService);
  private readonly formBuilder = inject(FormBuilder);

  readonly customers = signal<CustomerRecord[]>([]);
  readonly page = signal(1);
  readonly busy = signal(false);
  readonly saving = signal(false);
  readonly showForm = signal(false);
  readonly editingCustomer = signal<CustomerRecord | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  readonly form = this.formBuilder.nonNullable.group({
    customerNumber: ['', Validators.required],
    name: ['', Validators.required],
    contactEmail: ['', [Validators.required, Validators.email]],
    phone: [''],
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

  openCreateForm(): void {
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
    this.showForm.set(true);
  }

  openEditForm(customer: CustomerRecord): void {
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
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.editingCustomer.set(null);
    this.form.reset();
  }

  saveCustomer(search: string): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();
    const customer = this.editingCustomer();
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
        this.showForm.set(false);
        this.editingCustomer.set(null);
        this.successMessage.set(customer ? 'Customer updated.' : 'Customer created.');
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
}
