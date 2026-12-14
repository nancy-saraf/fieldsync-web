export type UserRole = 'Admin' | 'OfficeStaff' | 'FieldEngineer';

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  branchId: string;
  branchName: string;
}

export interface LoginRequest {
  email: string;
  password: string;
  branchId: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface Branch {
  id: string;
  name: string;
  code: string;
  region: string;
}
