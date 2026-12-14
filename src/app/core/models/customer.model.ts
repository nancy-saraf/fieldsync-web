export type AddressType = 'Billing' | 'Service' | 'Other';

export interface Address {
  id: string;
  customerId: string;
  type: AddressType;
  line1: string;
  line2: string | null;
  city: string;
  stateProvince: string;
  postalCode: string;
  countryCode: string;
  isPrimary: boolean;
}

export interface Service {
  id: string;
  customerId: string;
  name: string;
  purchasedPrice: number;
  purchasedPlanName: string;
  purchasedPlanCode: string;
  purchasedBenefitsSummary: string;
  installationSatisfied: boolean;
  paymentSatisfied: boolean;
  overrideApproved: boolean;
}

export interface Customer {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  addresses: Address[];
  services: Service[];
  createdAt: string;
  updatedAt: string;
}
