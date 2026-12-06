'use client';

import * as React from 'react';
import { Copy, Link2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useActiveFamily } from '@/hooks/families/use-active-family';
import { useInvitations } from '@/hooks/families/use-families';
import {
  useCreateInvitation,
  useRevokeInvitation,
} from '@/hooks/families/use-family-mutations';
import { CreatedInvitation } from '@/types/families/family.types';

export function InviteCard() {
  const { activeFamilyId, role } = useActiveFamily();
  const isOwner = role === 'owner';
  const { data: invitations } = useInvitations(activeFamilyId, isOwner);
  const createInvite = useCreateInvitation(activeFamilyId);
  const revokeInvite = useRevokeInvitation(activeFamilyId);

  const [maxUses, setMaxUses] = React.useState('1');
  const [expiresInHours, setExpiresInHours] = React.useState('168');
  const [latestInvite, setLatestInvite] =
    React.useState<CreatedInvitation | null>(null);

  if (!isOwner) return null;

  const handleCreate = () => {
    createInvite.mutate(
      {
        maxUses: Number(maxUses),
        expiresInHours: Number(expiresInHours),
      },
      {
        onSuccess: (created) => {
          setLatestInvite(created);
        },
      },
    );
  };

  const copyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied`);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Invite members</CardTitle>
        <CardDescription>
          Generate a code or link for family members to join. Codes are shown
          only once.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <Select value={maxUses} onValueChange={setMaxUses}>
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">1 use</SelectItem>
              <SelectItem value="5">5 uses</SelectItem>
              <SelectItem value="10">10 uses</SelectItem>
            </SelectContent>
          </Select>

          <Select value={expiresInHours} onValueChange={setExpiresInHours}>
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="24">24 hours</SelectItem>
              <SelectItem value="168">7 days</SelectItem>
              <SelectItem value="720">30 days</SelectItem>
            </SelectContent>
          </Select>

          <Button onClick={handleCreate} disabled={createInvite.isPending}>
            {createInvite.isPending ? 'Generating...' : 'Generate invite'}
          </Button>
        </div>

        {latestInvite ? (
          <div className="rounded-md border bg-muted/40 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-base font-semibold tracking-wider">
                {latestInvite.code}
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => copyText(latestInvite.code, 'Code')}
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy code
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => copyText(latestInvite.link, 'Invite link')}
                >
                  <Link2 className="h-3.5 w-3.5" />
                  Copy link
                </Button>
              </div>
            </div>
            <p className="text-xs text-muted-foreground break-all">
              {latestInvite.link}
            </p>
          </div>
        ) : null}

        {invitations && invitations.length > 0 ? (
          <div className="divide-y rounded-md border">
            {invitations.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between px-3 py-2 text-sm"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-muted-foreground">
                    •••••-•{inv.codeHint}
                  </span>
                  <Badge
                    variant={
                      inv.status === 'active' ? 'default' : 'secondary'
                    }
                  >
                    {inv.status}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {inv.usedCount}/{inv.maxUses} used
                  </span>
                </div>
                {inv.status === 'active' ? (
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Revoke invitation"
                    disabled={revokeInvite.isPending}
                    onClick={() => revokeInvite.mutate(inv.id)}
                  >
                    <Trash2 className="h-4 w-4 text-muted-foreground" />
                  </Button>
                ) : null}
              </div>
            ))}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
