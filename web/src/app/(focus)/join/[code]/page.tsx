'use client';

import * as React from 'react';
import { UserPlus } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useJoinFamily } from '@/hooks/families/use-family-mutations';
import { ROUTES } from '@/lib/constants/routes';

export default function JoinByCodePage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const joinFamily = useJoinFamily();
  const code = decodeURIComponent(params.code ?? '');

  const handleJoin = () => {
    joinFamily.mutate(code, {
      onSuccess: () => {
        router.replace(ROUTES.DASHBOARD);
      },
    });
  };

  return (
    <Card className="w-full max-w-md text-center">
      <CardHeader>
        <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
          <UserPlus className="h-5 w-5" />
        </div>
        <CardTitle className="text-xl">Join family</CardTitle>
        <CardDescription>
          You&apos;ve been invited to join a family ledger using code:
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border bg-muted/40 py-2.5 font-mono text-lg font-semibold tracking-wider">
          {code}
        </div>
      </CardContent>
      <CardFooter className="flex flex-col gap-2 sm:flex-row">
        <Button variant="outline" className="w-full" asChild>
          <Link href={ROUTES.DASHBOARD}>Cancel</Link>
        </Button>
        <Button
          className="w-full"
          disabled={joinFamily.isPending}
          onClick={handleJoin}
        >
          {joinFamily.isPending ? 'Joining...' : 'Accept & join'}
        </Button>
      </CardFooter>
    </Card>
  );
}
