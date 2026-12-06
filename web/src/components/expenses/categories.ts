import {
  Car,
  Clapperboard,
  Droplets,
  GraduationCap,
  HeartPulse,
  Home,
  LucideIcon,
  MoreHorizontal,
  ShoppingBag,
  ShoppingBasket,
  Utensils,
  Wrench,
  Zap,
} from 'lucide-react';
import { ExpenseCategory } from '@/types/expenses/expense.types';

export interface CategoryMeta {
  label: string;
  icon: LucideIcon;
  chipClass: string;
  dotColor: string;
}

export const CATEGORY_META: Record<ExpenseCategory, CategoryMeta> = {
  food: {
    label: 'Food',
    icon: Utensils,
    chipClass: 'bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-300',
    dotColor: '#ea580c',
  },
  groceries: {
    label: 'Groceries',
    icon: ShoppingBasket,
    chipClass: 'bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300',
    dotColor: '#16a34a',
  },
  transportation: {
    label: 'Transportation',
    icon: Car,
    chipClass: 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
    dotColor: '#2563eb',
  },
  electricity: {
    label: 'Electricity',
    icon: Zap,
    chipClass: 'bg-yellow-50 text-yellow-700 dark:bg-yellow-950 dark:text-yellow-300',
    dotColor: '#ca8a04',
  },
  water: {
    label: 'Water',
    icon: Droplets,
    chipClass: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300',
    dotColor: '#0891b2',
  },
  rent: {
    label: 'Rent',
    icon: Home,
    chipClass: 'bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300',
    dotColor: '#7c3aed',
  },
  medical: {
    label: 'Medical',
    icon: HeartPulse,
    chipClass: 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300',
    dotColor: '#dc2626',
  },
  shopping: {
    label: 'Shopping',
    icon: ShoppingBag,
    chipClass: 'bg-pink-50 text-pink-700 dark:bg-pink-950 dark:text-pink-300',
    dotColor: '#db2777',
  },
  education: {
    label: 'Education',
    icon: GraduationCap,
    chipClass: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300',
    dotColor: '#4f46e5',
  },
  entertainment: {
    label: 'Entertainment',
    icon: Clapperboard,
    chipClass: 'bg-fuchsia-50 text-fuchsia-700 dark:bg-fuchsia-950 dark:text-fuchsia-300',
    dotColor: '#c026d3',
  },
  household: {
    label: 'Household',
    icon: Wrench,
    chipClass: 'bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-300',
    dotColor: '#475569',
  },
  other: {
    label: 'Other',
    icon: MoreHorizontal,
    chipClass: 'bg-neutral-100 text-neutral-700 dark:bg-neutral-900 dark:text-neutral-300',
    dotColor: '#737373',
  },
};
