import { Wallet } from 'lucide-react';

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-muted/40 p-4">
      <div className="mb-6 flex items-center gap-2 text-lg font-semibold">
        <Wallet className="h-5 w-5 text-primary" />
        <span>Enpence</span>
      </div>
      {children}
    </div>
  );
}
