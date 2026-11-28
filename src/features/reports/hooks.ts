import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { ReportInput, ReportStatus } from '@/core/domain/types';
import { queryKeys } from '@/core/queryKeys';
import type { ReportResolution } from '@/core/repositories/contracts';
import { useRepositories } from '@/core/repositories/RepositoryContext';

export function useCreateReport() {
  const { reports } = useRepositories();
  return useMutation({ mutationFn: (input: ReportInput) => reports.create(input) });
}

export function useReports(status: ReportStatus) {
  const { reports } = useRepositories();
  return useQuery({ queryKey: queryKeys.reports.list(status), queryFn: () => reports.list(status) });
}

export function useResolveReport() {
  const { reports } = useRepositories();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, resolution }: { id: string; resolution: ReportResolution }) => reports.resolve(id, resolution),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.reports.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.social.all });
    },
  });
}
