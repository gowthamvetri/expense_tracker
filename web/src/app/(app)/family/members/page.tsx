import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { MembersTable } from '@/components/families/members-table';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/lib/constants/routes';

export default function FamilyMembersPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Members"
        description="People who can view and add expenses in this family"
        actions={
          <Button variant="outline" asChild>
            <Link href={ROUTES.FAMILY}>
              <ArrowLeft className="h-4 w-4" />
              Back to family
            </Link>
          </Button>
        }
      />
      <MembersTable />
    </div>
  );
}
