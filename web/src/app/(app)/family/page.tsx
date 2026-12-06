'use client';

import * as React from 'react';
import { Users } from 'lucide-react';
import Link from 'next/link';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { FamilyDetailsCard } from '@/components/families/family-details-card';
import { InviteCard } from '@/components/families/invite-card';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useActiveFamily } from '@/hooks/families/use-active-family';
import {
  useDeleteFamily,
  useLeaveFamily,
} from '@/hooks/families/use-family-mutations';
import { ROUTES } from '@/lib/constants/routes';

export default function FamilyPage() {
  const { activeFamily, activeFamilyId, role } = useActiveFamily();
  const leaveFamily = useLeaveFamily(activeFamilyId);
  const deleteFamily = useDeleteFamily(activeFamilyId);
  const [leaveOpen, setLeaveOpen] = React.useState(false);
  const [confirmName, setConfirmName] = React.useState('');

  if (!activeFamily) return null;

  const isOwner = role === 'owner';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Family"
        description={`Manage ${activeFamily.name}, invitations, and members`}
        actions={
          <Button variant="outline" asChild>
            <Link href={ROUTES.FAMILY_MEMBERS}>
              <Users className="h-4 w-4" />
              Members ({activeFamily.memberCount})
            </Link>
          </Button>
        }
      />

      <FamilyDetailsCard />
      <InviteCard />

      <Card className="border-destructive/30">
        <CardHeader>
          <CardTitle className="text-destructive">Danger zone</CardTitle>
          <CardDescription>
            {isOwner
              ? 'Transfer ownership before leaving, or permanently delete this family.'
              : 'Leave this family workspace. You will lose access immediately.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!isOwner ? (
            <Button
              variant="destructive"
              onClick={() => setLeaveOpen(true)}
              disabled={leaveFamily.isPending}
            >
              Leave family
            </Button>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                deleteFamily.mutate(confirmName);
              }}
              className="flex flex-col gap-3 sm:flex-row sm:items-end"
            >
              <div className="flex-1 space-y-1.5">
                <Label htmlFor="confirm-delete-family">
                  Type <strong>{activeFamily.name}</strong> to delete family
                </Label>
                <Input
                  id="confirm-delete-family"
                  value={confirmName}
                  onChange={(e) => setConfirmName(e.target.value)}
                  placeholder={activeFamily.name}
                />
              </div>
              <Button
                type="submit"
                variant="destructive"
                disabled={
                  confirmName !== activeFamily.name || deleteFamily.isPending
                }
              >
                {deleteFamily.isPending ? 'Deleting...' : 'Delete family'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={leaveOpen}
        onOpenChange={setLeaveOpen}
        title="Leave family"
        description={`Are you sure you want to leave ${activeFamily.name}? Your past expenses will remain in the family ledger.`}
        confirmLabel="Leave family"
        isPending={leaveFamily.isPending}
        onConfirm={() => {
          leaveFamily.mutate(undefined, {
            onSuccess: () => setLeaveOpen(false),
          });
        }}
      />
    </div>
  );
}
