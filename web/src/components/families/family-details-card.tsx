'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Badge } from '@/components/ui/badge';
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
import { useUpdateFamily } from '@/hooks/families/use-family-mutations';
import {
  CreateFamilyFormValues,
  createFamilySchema,
} from '@/schemas/families/family.schemas';

export function FamilyDetailsCard() {
  const { activeFamily, activeFamilyId, role } = useActiveFamily();
  const updateFamily = useUpdateFamily(activeFamilyId);

  const form = useForm<CreateFamilyFormValues>({
    resolver: zodResolver(createFamilySchema),
    values: { name: activeFamily?.name ?? '' },
  });

  if (!activeFamily) return null;

  const isOwner = role === 'owner';

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Family details</CardTitle>
            <CardDescription>
              Currency ({activeFamily.currency}) and timezone (
              {activeFamily.timezone})
            </CardDescription>
          </div>
          <Badge variant={isOwner ? 'default' : 'secondary'}>
            {activeFamily.role}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={form.handleSubmit((values) =>
            updateFamily.mutate({ name: values.name }),
          )}
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <div className="flex-1 space-y-1.5">
            <Label htmlFor="edit-family-name">Family name</Label>
            <Input
              id="edit-family-name"
              disabled={!isOwner}
              {...form.register('name')}
            />
            {form.formState.errors.name ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.name.message}
              </p>
            ) : null}
          </div>
          {isOwner ? (
            <Button
              type="submit"
              disabled={updateFamily.isPending || !form.formState.isDirty}
            >
              {updateFamily.isPending ? 'Saving...' : 'Save name'}
            </Button>
          ) : null}
        </form>
      </CardContent>
    </Card>
  );
}
