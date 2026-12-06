import { AuthGate } from '@/components/auth/auth-gate';

export default function FocusLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGate>
      <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
        {children}
      </div>
    </AuthGate>
  );
}
