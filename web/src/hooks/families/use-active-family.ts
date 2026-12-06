'use client';

import * as React from 'react';
import { FamilyContext, FamilyContextValue } from '@/contexts/families/FamilyContext';

export function useActiveFamily(): FamilyContextValue & {
  activeFamilyId: string;
} {
  const ctx = React.useContext(FamilyContext);
  if (!ctx || !ctx.activeFamilyId) {
    throw new Error('useActiveFamily must be used within an active FamilyGate');
  }
  return ctx as FamilyContextValue & { activeFamilyId: string };
}

export function useOptionalFamilyContext(): FamilyContextValue | null {
  return React.useContext(FamilyContext);
}
