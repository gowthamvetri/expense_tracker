'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useJoinFamily } from '@/hooks/families/use-family-mutations';
import {
  JoinFamilyFormValues,
  joinFamilySchema,
} from '@/schemas/families/family.schemas';

interface JoinFamilyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function JoinFamilyDialog({
  open,
  onOpenChange,
}: JoinFamilyDialogProps) {
  const joinFamily = useJoinFamily();
  const form = useForm<JoinFamilyFormValues>({
    resolver: zodResolver(joinFamilySchema),
    defaultValues: { code: '' },
  });

  const onSubmit = (values: JoinFamilyFormValues) => {
    joinFamily.mutate(values.code, {
      onSuccess: () => {
        form.reset();
        onOpenChange(false);
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>Join a family</DialogTitle>
          <DialogDescription>
            Enter the invitation code shared by your family owner.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="invite-code">Invitation code</Label>
            <Input
              id="invite-code"
              placeholder="e.g. ABCDE-FGHJK"
              autoFocus
              className="font-mono uppercase"
              {...form.register('code')}
            />
            {form.formState.errors.code ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.code.message}
              </p>
            ) : null}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={joinFamily.isPending}>
              {joinFamily.isPending ? 'Joining...' : 'Join family'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
