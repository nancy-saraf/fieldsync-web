export type InstallationStatus = 'Pending' | 'Scheduled' | 'InProgress' | 'Completed' | 'Cancelled';

export type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded';

export interface JobMaterial {
  id: string;
  installationJobId: string;
  sku: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface Payment {
  id: string;
  installationJobId: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  paymentMethod: string;
  reference: string | null;
  paidAt: string | null;
  createdAt: string;
}

export interface InstallationJob {
  id: string;
  jobNumber: string;
  customerId: string;
  serviceId: string;
  serviceAddressId: string;
  assignedEngineerId: string | null;
  status: InstallationStatus;
  scheduledAt: string | null;
  completedAt: string | null;
  notes: string | null;
  materials: JobMaterial[];
  payments: Payment[];
  createdAt: string;
  updatedAt: string;
}
