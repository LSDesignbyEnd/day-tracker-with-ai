export type View = 'dashboard' | 'todo' | 'calendar' | 'expenses' | 'bills' | 'contacts' | 'journal';

export interface TodoItem {
  id: string;
  text: string;
  completed: boolean;
  date: string; // YYYY-MM-DD
  dueTime?: string; // HH:MM
  photo?: string; // base64 encoded image
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  color: string;
}

export enum ExpenseCategory {
  Fuel = 'Fuel',
  Food = 'Food',
  Utilities = 'Utilities',
  Health = 'Health',
  Medical = 'Medical',
  MortgageRent = 'Mortgage and rent',
  Clothes = 'Clothes',
  Maintenance = 'Maintenance and repairs',
  Travel = 'Travel',
  Miscellaneous = 'Miscellaneous',
  Uncategorized = 'Uncategorized',
}

export interface Expense {
  id: string;
  description: string;
  amount: number;
  date: string; // YYYY-MM-DD
  category: ExpenseCategory;
}

export type Recurrence = 'none' | 'weekly' | 'monthly' | 'yearly';

export interface Bill {
  id: string;
  name: string;
  amount: number;
  dueDate: string; // YYYY-MM-DD
  repeats: Recurrence;
}

export interface Contact {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  birthday?: string; // YYYY-MM-DD
  photo?: string; // base64 encoded image
}

export interface JournalEntry {
  id: string;
  title: string;
  content: string;
  date: string; // ISO String
  photo?: string; // base64 encoded image
}
