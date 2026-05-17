/**
 * Types for the Hishab Nikash application.
 */

export type TransactionType = 'dena' | 'paona'; // dena = payable, paona = receivable

export interface Transaction {
  id: string;
  type: TransactionType;
  personName: string;
  amount: number;
  date: string; // ISO string
  note: string;
  status: 'pending' | 'paid';
  dueDate?: string; // ISO string
}

export interface AppState {
  transactions: Transaction[];
  userName: string;
  businessName: string;
}
