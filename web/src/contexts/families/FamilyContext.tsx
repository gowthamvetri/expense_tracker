'use client';

import * as React from 'react';
import { STORAGE_KEYS } from '@/lib/constants/storage-keys';
import { FamilyRole, FamilySummary } from '@/types/families/family.types';

export interface FamilyContextValue {
  families: FamilySummary[];
  activeFamily: FamilySummary | null;
  activeFamilyId: string | null;
  role: FamilyRole | null;
  setActiveFamilyId: (id: string) => void;
}

export const FamilyContext = React.createContext<FamilyContextValue | null>(
  null,
);

export function FamilyProvider({
  families,
  children,
}: {
  families: FamilySummary[];
  children: React.ReactNode;
}) {
  const [storedId, setStoredId] = React.useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return window.localStorage.getItem(STORAGE_KEYS.ACTIVE_FAMILY_ID);
  });

  const activeFamily = React.useMemo(() => {
    if (families.length === 0) return null;
    const match = families.find((f) => f.id === storedId);
    return match ?? families[0];
  }, [families, storedId]);

  const setActiveFamilyId = React.useCallback((id: string) => {
    setStoredId(id);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEYS.ACTIVE_FAMILY_ID, id);
    }
  }, []);

  const value = React.useMemo<FamilyContextValue>(
    () => ({
      families,
      activeFamily,
      activeFamilyId: activeFamily?.id ?? null,
      role: activeFamily?.role ?? null,
      setActiveFamilyId,
    }),
    [families, activeFamily, setActiveFamilyId],
  );

  return (
    <FamilyContext.Provider value={value}>{children}</FamilyContext.Provider>
  );
}
