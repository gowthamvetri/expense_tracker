import { AuthGate } from '@/components/auth/auth-gate';
import { FamilyGate } from '@/components/families/family-gate';
import { AppShell } from '@/components/layout/app-shell';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      <FamilyGate>
        <AppShell>{children}</AppShell>
      </FamilyGate>
    </AuthGate>
  );
}
