import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { triggerBlobDownload } from '@/lib/download';
import { exportMonthlyReport } from '@/services/reports/report.service';

export function useExportReport(familyId: string) {
  return useMutation({
    mutationFn: ({
      month,
      format,
    }: {
      month: string;
      format: 'csv' | 'xlsx';
    }) => exportMonthlyReport(familyId, month, format),
    onSuccess: ({ blob, filename }) => {
      triggerBlobDownload(blob, filename);
      toast.success('Export ready');
    },
  });
}
