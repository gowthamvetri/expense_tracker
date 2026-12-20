'use client';

import Link from 'next/link';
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
import { useCreateFamily } from '@/hooks/families/use-family-mutations';
import {
  CreateFamilyFormValues,
  createFamilySchema,
} from '@/schemas/families/family.schemas';

interface CreateFamilyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateFamilyDialog({
  open,
  onOpenChange,
}: CreateFamilyDialogProps) {
  const createFamily = useCreateFamily();
  const form = useForm<CreateFamilyFormValues>({
    resolver: zodResolver(createFamilySchema),
    defaultValues: { name: '', googleScriptUrl: '', googleSheetsSecret: '' },
  });

  const onSubmit = (values: CreateFamilyFormValues) => {
    createFamily.mutate(
      {
        name: values.name,
        ...(values.googleScriptUrl
          ? { googleScriptUrl: values.googleScriptUrl }
          : {}),
        ...(values.googleSheetsSecret
          ? { googleSheetsSecret: values.googleSheetsSecret }
          : {}),
      },
      {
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
          <DialogTitle>Create family</DialogTitle>
          <DialogDescription>
            Create a shared household workspace to track expenses together.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="family-name">Family name</Label>
            <Input
              id="family-name"
              placeholder="e.g. My Home"
              autoFocus
              {...form.register('name')}
            />
            {form.formState.errors.name ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.name.message}
              </p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="google-script-url">
              Google Apps Script URL (optional)
            </Label>
            <Input
              id="google-script-url"
              placeholder="https://script.google.com/macros/s/.../exec"
              {...form.register('googleScriptUrl')}
            />
            {form.formState.errors.googleScriptUrl ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.googleScriptUrl.message}
              </p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="google-sheets-secret">
              Google Sheets API Secret (optional)
            </Label>
            <Input
              id="google-sheets-secret"
              type="password"
              placeholder="Your API_SECRET from Script Properties"
              {...form.register('googleSheetsSecret')}
            />
            {form.formState.errors.googleSheetsSecret ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.googleSheetsSecret.message}
              </p>
            ) : null}
          </div>
          <p className="text-xs text-muted-foreground">
            Don&apos;t have these yet?{' '}
            <Link
              href="/google-sheets-setup"
              target="_blank"
              className="font-medium text-primary underline underline-offset-4"
            >
              Open Google Sheets setup tutorial
            </Link>
          </p>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={createFamily.isPending}>
              {createFamily.isPending ? 'Creating...' : 'Create family'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
