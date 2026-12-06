'use client';

import * as React from 'react';
import { Check, ChevronsUpDown, Plus, UserPlus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useActiveFamily } from '@/hooks/families/use-active-family';
import { CreateFamilyDialog } from './create-family-dialog';
import { JoinFamilyDialog } from './join-family-dialog';

export function FamilySwitcher() {
  const { families, activeFamily, setActiveFamilyId } = useActiveFamily();
  const [createOpen, setCreateOpen] = React.useState(false);
  const [joinOpen, setJoinOpen] = React.useState(false);

  if (!activeFamily) return null;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="h-9 gap-2 px-3">
            <span className="flex h-5 w-5 items-center justify-center rounded bg-primary/10 text-xs font-semibold text-primary">
              {activeFamily.name.charAt(0).toUpperCase()}
            </span>
            <span className="max-w-[140px] truncate font-medium">
              {activeFamily.name}
            </span>
            <ChevronsUpDown className="h-3.5 w-3.5 text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-60">
          <DropdownMenuLabel className="text-xs text-muted-foreground">
            Switch family
          </DropdownMenuLabel>
          {families.map((fam) => (
            <DropdownMenuItem
              key={fam.id}
              onClick={() => setActiveFamilyId(fam.id)}
              className="flex items-center justify-between"
            >
              <div className="flex items-center gap-2 truncate">
                <Check
                  className={
                    fam.id === activeFamily.id
                      ? 'h-4 w-4 text-primary'
                      : 'h-4 w-4 opacity-0'
                  }
                />
                <span className="truncate">{fam.name}</span>
              </div>
              <Badge variant="secondary" className="ml-2 text-[10px]">
                {fam.role}
              </Badge>
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setCreateOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Create family
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setJoinOpen(true)}>
            <UserPlus className="mr-2 h-4 w-4" />
            Join family
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <CreateFamilyDialog open={createOpen} onOpenChange={setCreateOpen} />
      <JoinFamilyDialog open={joinOpen} onOpenChange={setJoinOpen} />
    </>
  );
}
