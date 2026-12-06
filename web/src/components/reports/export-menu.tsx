'use client';

import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useActiveFamily } from '@/hooks/families/use-active-family';
import { useExportReport } from '@/hooks/reports/use-export-report';

interface ExportMenuProps {
  month: string;
}

export function ExportMenu({ month }: ExportMenuProps) {
  const { activeFamilyId } = useActiveFamily();
  const exportMutation = useExportReport(activeFamilyId);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" disabled={exportMutation.isPending}>
          <Download className="h-4 w-4" />
          <span>{exportMutation.isPending ? 'Exporting...' : 'Export'}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          onClick={() => exportMutation.mutate({ month, format: 'csv' })}
        >
          <FileText className="mr-2 h-4 w-4" />
          Export CSV (.csv)
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => exportMutation.mutate({ month, format: 'xlsx' })}
        >
          <FileSpreadsheet className="mr-2 h-4 w-4" />
          Export Excel (.xlsx)
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
