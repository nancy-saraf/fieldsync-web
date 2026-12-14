import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environment/environment';

export type CustomerAddressType = 'Installation' | 'Billing' | 'Both';

export interface CustomerAddress {
  street: string;
  city: string;
  state: string;
  postalCode: string;
  addressType: CustomerAddressType;
  isPrimary?: boolean;
}

export interface CustomerRecord {
  id: string;
  customerNumber: string;
  name: string;
  contactEmail: string | null;
  phone: string | null;
  status?: string | null;
  isActive?: boolean;
  pendingInstallations?: number;
  activeSubscriptions?: number;
  services?: CustomerServiceRecord[];
  address?: CustomerAddress;
}

export interface CustomerServiceRecord {
  id: string;
  name: string;
  purchasedPrice: number;
  paymentSatisfied: boolean;
  installationSatisfied: boolean;
  overrideApproved?: boolean;
  status?: 'PendingPayment' | 'PendingInstallation' | 'Active';
}

export interface CreateCustomerDto {
  customerNumber: string;
  name: string;
  contactEmail: string;
  phone: string;
  address: CustomerAddress & { isPrimary: true };
}

export interface UpdateCustomerDto {
  name: string;
  contactEmail: string;
  phone: string;
}

@Injectable({ providedIn: 'root' })
export class CustomerService {
  private readonly http = inject(HttpClient);
  private readonly customersUrl = `${environment.apiBaseUrl}/customers`;

  getCustomers(page = 1, pageSize = 10, search?: string): Observable<CustomerRecord[]> {
    const params = new HttpParams()
      .set('page', page)
      .set('pageSize', pageSize)
      .set('search', search || '');

    return this.http.get<CustomerRecord[]>(this.customersUrl, { params });
  }

  getCustomerById(id: string): Observable<CustomerRecord> {
    return this.http.get<CustomerRecord>(`${this.customersUrl}/${encodeURIComponent(id)}`);
  }

  createCustomer(dto: CreateCustomerDto): Observable<CustomerRecord> {
    return this.http.post<CustomerRecord>(this.customersUrl, dto);
  }

  updateCustomer(id: string, dto: UpdateCustomerDto): Observable<CustomerRecord> {
    return this.http.put<CustomerRecord>(`${this.customersUrl}/${encodeURIComponent(id)}`, dto);
  }

  deleteCustomer(id: string): Observable<void> {
    return this.http.delete<void>(`${this.customersUrl}/${encodeURIComponent(id)}`);
  }
}
