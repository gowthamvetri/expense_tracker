'use client';

import * as React from 'react';
import { MoreHorizontal, ShieldCheck, UserMinus } from 'lucide-react';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { ErrorState } from '@/components/common/error-state';
import { MemberAvatar } from '@/components/common/member-avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useCurrentUser } from '@/hooks/auth/use-current-user';
import { useActiveFamily } from '@/hooks/families/use-active-family';
import { useMembers } from '@/hooks/families/use-families';
import {
  useRemoveMember,
  useTransferOwnership,
} from '@/hooks/families/use-family-mutations';
import { FamilyMember } from '@/types/families/family.types';

export function MembersTable() {
  const { activeFamilyId, role } = useActiveFamily();
  const { data: currentUser } = useCurrentUser();
  const { data: members, isPending, isError, refetch } =
    useMembers(activeFamilyId);
  const removeMember = useRemoveMember(activeFamilyId);
  const transferOwnership = useTransferOwnership(activeFamilyId);

  const [memberToRemove, setMemberToRemove] =
    React.useState<FamilyMember | null>(null);
  const [memberToPromote, setMemberToPromote] =
    React.useState<FamilyMember | null>(null);

  if (isPending) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
      </div>
    );
  }

  if (isError) {
    return <ErrorState onRetry={() => refetch()} />;
  }

  const isOwner = role === 'owner';

  return (
    <>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Member</TableHead>
              <TableHead className="hidden sm:table-cell">Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead className="hidden md:table-cell">Joined</TableHead>
              {isOwner ? <TableHead className="w-12" /> : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {(members ?? []).map((m) => {
              const isSelf = m.userId === currentUser?.id;
              return (
                <TableRow key={m.userId}>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <MemberAvatar name={m.name} />
                      <span className="font-medium">
                        {m.name}
                        {isSelf ? (
                          <span className="ml-1.5 text-xs text-muted-foreground">
                            (you)
                          </span>
                        ) : null}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell">
                    {m.email}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={m.role === 'owner' ? 'default' : 'secondary'}
                    >
                      {m.role}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">
                    {new Date(m.joinedAt).toLocaleDateString()}
                  </TableCell>
                  {isOwner ? (
                    <TableCell>
                      {!isSelf ? (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Actions for ${m.name}`}
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => setMemberToPromote(m)}
                            >
                              <ShieldCheck className="mr-2 h-4 w-4" />
                              Make owner
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setMemberToRemove(m)}
                              className="text-destructive focus:text-destructive"
                            >
                              <UserMinus className="mr-2 h-4 w-4" />
                              Remove
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ) : null}
                    </TableCell>
                  ) : null}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <ConfirmDialog
        open={Boolean(memberToRemove)}
        onOpenChange={(open) => !open && setMemberToRemove(null)}
        title="Remove member"
        description={`Remove ${memberToRemove?.name} from this family? Their past expenses will stay in the ledger, and they will lose access immediately.`}
        confirmLabel="Remove"
        isPending={removeMember.isPending}
        onConfirm={() => {
          if (!memberToRemove) return;
          removeMember.mutate(memberToRemove.userId, {
            onSuccess: () => setMemberToRemove(null),
          });
        }}
      />

      <ConfirmDialog
        open={Boolean(memberToPromote)}
        onOpenChange={(open) => !open && setMemberToPromote(null)}
        title="Transfer ownership"
        description={`Make ${memberToPromote?.name} the family owner? You will become a regular member.`}
        confirmLabel="Transfer ownership"
        destructive={false}
        isPending={transferOwnership.isPending}
        onConfirm={() => {
          if (!memberToPromote) return;
          transferOwnership.mutate(memberToPromote.userId, {
            onSuccess: () => setMemberToPromote(null),
          });
        }}
      />
    </>
  );
}
