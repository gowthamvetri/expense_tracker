'use client';

import * as React from 'react';
import {
  CalendarDays,
  LayoutDashboard,
  Menu,
  Settings,
  Users,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { UserMenu } from '@/components/auth/user-menu';
import { ThemeToggle } from '@/components/common/theme-toggle';
import { AddExpenseButton } from '@/components/expenses/add-expense-button';
import { FamilySwitcher } from '@/components/families/family-switcher';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { href: ROUTES.DASHBOARD, label: 'Dashboard', icon: LayoutDashboard },
  { href: ROUTES.MONTHLY, label: 'Monthly', icon: CalendarDays },
  { href: ROUTES.FAMILY, label: 'Family', icon: Users },
  { href: ROUTES.SETTINGS, label: 'Settings', icon: Settings },
];

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-1 flex-col gap-1 px-3 py-4">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active =
          pathname === item.href ||
          (item.href === ROUTES.MONTHLY &&
            (pathname.startsWith('/monthly') ||
              pathname.startsWith('/expenses'))) ||
          (item.href === ROUTES.FAMILY && pathname.startsWith('/family'));

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              'relative flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
              active
                ? 'bg-muted text-foreground'
                : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
            )}
          >
            {active ? (
              <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full bg-primary" />
            ) : null}
            <Icon className={cn('h-4 w-4', active ? 'text-primary' : '')} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r bg-background md:flex">
        <div className="flex h-14 items-center gap-2 border-b px-5">
          <Wallet className="h-5 w-5 text-primary" />
          <span className="font-semibold tracking-tight">Enpence</span>
        </div>
        <SidebarNav />
      </aside>

      {/* Main area */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b bg-background/95 px-4 backdrop-blur md:px-6">
          <div className="flex items-center gap-2">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="md:hidden"
                  aria-label="Open navigation"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0">
                <SheetHeader className="border-b px-5 py-3.5 text-left">
                  <SheetTitle className="flex items-center gap-2">
                    <Wallet className="h-5 w-5 text-primary" />
                    Enpence
                  </SheetTitle>
                </SheetHeader>
                <SidebarNav onNavigate={() => setMobileOpen(false)} />
              </SheetContent>
            </Sheet>

            <FamilySwitcher />
          </div>

          <div className="flex items-center gap-2">
            {pathname === ROUTES.DASHBOARD && (
              <AddExpenseButton className="hidden sm:inline-flex" />
            )}
            <ThemeToggle />
            <UserMenu />
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 md:px-8 md:pb-8">
          {children}
        </main>
      </div>

      {/* Mobile floating add button */}
      <div className="fixed bottom-20 right-4 z-30 md:hidden">
        {pathname === ROUTES.DASHBOARD && (
          <AddExpenseButton size="lg" className="rounded-full shadow-md" />
        )}
      </div>

      {/* Mobile bottom navigation bar */}
      <MobileBottomNav />
    </div>
  );
}

function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 left-0 right-0 z-20 flex h-16 items-center justify-around border-t bg-background/95 backdrop-blur md:hidden"
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active =
          pathname === item.href ||
          (item.href === ROUTES.MONTHLY &&
            (pathname.startsWith('/monthly') ||
              pathname.startsWith('/expenses'))) ||
          (item.href === ROUTES.FAMILY && pathname.startsWith('/family'));

        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'flex min-w-[64px] flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium transition-colors',
              active ? 'text-primary' : 'text-muted-foreground',
            )}
          >
            <Icon className="h-5 w-5" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
