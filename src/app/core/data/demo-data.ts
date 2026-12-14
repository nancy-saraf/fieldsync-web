import type { LoginResponse, UserRole } from '../models/auth.model';
import type { AssignedInstallationJob } from '../services/installation.service';
import type { CustomerRecord } from '../services/customer.service';

export const DEMO_PASSWORD = 'FieldSync!123';

export function createDemoLogin(email: string, branchId: string): LoginResponse | null {
  const role: UserRole | null =
    email === 'office.staff@fieldsync.test'
      ? 'OfficeStaff'
      : email === 'field.engineer@fieldsync.test'
        ? 'FieldEngineer'
        : null;

  if (!role) return null;

  const branchName =
    branchId === 'b2222222-2222-4222-a222-222222222222'
      ? 'South Operations Center'
      : 'North Regional Hub';

  const user: LoginResponse['user'] = {
    id: role === 'OfficeStaff' ? 'demo-office-user' : 'demo-engineer-user',
    email,
    fullName: role === 'OfficeStaff' ? 'Morgan Reed' : 'Jordan Blake',
    role,
    branchId,
    branchName,
  };

  return { token: 'demo-fieldsync-token', user };
}

export const DEMO_CUSTOMERS: CustomerRecord[] = [
  {
    id: 'cust-north-001',
    customerNumber: 'CUST-1001',
    name: 'Apex Roofing Services',
    contactEmail: 'dispatch@apexroofing.test',
    phone: '(555) 010-1001',
    status: 'Active',
    isActive: true,
    pendingInstallations: 1,
    activeSubscriptions: 1,
    address: {
      street: '1250 Market Street',
      city: 'Denver',
      state: 'CO',
      postalCode: '80202',
      addressType: 'Installation',
      isPrimary: true,
    },
    services: [
      {
        id: 'svc-north-001',
        name: 'Business Connectivity Plus',
        purchasedPrice: 249,
        paymentSatisfied: true,
        installationSatisfied: false,
        status: 'PendingInstallation',
      },
    ],
  },
  {
    id: 'cust-north-002',
    customerNumber: 'CUST-1002',
    name: 'Blue Harbor Dental',
    contactEmail: 'office@blueharbor.test',
    phone: '(555) 010-1002',
    status: 'Active',
    isActive: true,
    pendingInstallations: 0,
    activeSubscriptions: 1,
    address: {
      street: '48 Harbor Avenue',
      city: 'Aurora',
      state: 'CO',
      postalCode: '80014',
      addressType: 'Both',
      isPrimary: true,
    },
    services: [
      {
        id: 'svc-north-002',
        name: 'Secure Voice Bundle',
        purchasedPrice: 179,
        paymentSatisfied: true,
        installationSatisfied: true,
        status: 'Active',
      },
    ],
  },
  {
    id: 'cust-south-001',
    customerNumber: 'CUST-2001',
    name: 'Sunline Auto Group',
    contactEmail: 'service@sunlineauto.test',
    phone: '(555) 020-2001',
    status: null,
    isActive: false,
    pendingInstallations: 0,
    activeSubscriptions: 0,
    address: {
      street: '730 Commerce Parkway',
      city: 'Plano',
      state: 'TX',
      postalCode: '75024',
      addressType: 'Billing',
      isPrimary: true,
    },
    services: [
      {
        id: 'svc-south-001',
        name: 'Managed Network Essentials',
        purchasedPrice: 299,
        paymentSatisfied: false,
        installationSatisfied: false,
        status: 'PendingPayment',
      },
    ],
  },
];

export const DEMO_INSTALLATION_JOBS: AssignedInstallationJob[] = [
  {
    id: 'job-north-001',
    jobNumber: 'JOB-3001',
    status: 'Scheduled',
    scheduledAt: '2026-12-16T14:00:00.000Z',
    customerName: 'Apex Roofing Services',
    address: {
      street: '1250 Market Street',
      city: 'Denver',
      state: 'CO',
      postalCode: '80202',
    },
  },
  {
    id: 'job-north-002',
    jobNumber: 'JOB-3002',
    status: 'Assigned',
    scheduledAt: '2026-12-17T16:30:00.000Z',
    customerName: 'Blue Harbor Dental',
    address: {
      street: '48 Harbor Avenue',
      city: 'Aurora',
      state: 'CO',
      postalCode: '80014',
    },
  },
  {
    id: 'job-south-001',
    jobNumber: 'JOB-4001',
    status: 'Assigned',
    scheduledAt: '2026-12-18T18:00:00.000Z',
    customerName: 'Sunline Auto Group',
    address: {
      street: '730 Commerce Parkway',
      city: 'Plano',
      state: 'TX',
      postalCode: '75024',
    },
  },
];
