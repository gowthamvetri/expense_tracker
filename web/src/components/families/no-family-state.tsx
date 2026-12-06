'use client';

import * as React from 'react';
import { Home, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { CreateFamilyDialog } from './create-family-dialog';
import { JoinFamilyDialog } from './join-family-dialog';

export function NoFamilyState() {
  const [createOpen, setCreateOpen] = React.useState(false);
  const [joinOpen, setJoinOpen] = React.useState(false);

  return (
    <div className="flex min-h-[70vh] items-center justify-center p-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Home className="h-6 w-6" />
          </div>
          <CardTitle className="text-xl">Welcome to Enpence</CardTitle>
          <CardDescription>
            Create a new family ledger or join an existing one with an invite
            code.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button onClick={() => setCreateOpen(true)}>Create family</Button>
          <Button variant="outline" onClick={() => setJoinOpen(true)}>
            <UserPlus className="h-4 w-4" />
            Join with code
          </Button>
        </CardContent>
      </Card>

      <CreateFamilyDialog open={createOpen} onOpenChange={setCreateOpen} />
      <JoinFamilyDialog open={joinOpen} onOpenChange={setJoinOpen} />
    </div>
  );
}
