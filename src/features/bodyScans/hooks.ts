import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { BodyScanInput } from '@/core/domain/types';
import { queryKeys } from '@/core/queryKeys';
import { useRepositories } from '@/core/repositories/RepositoryContext';

export function useBodyScans() {
  const { bodyScans } = useRepositories();
  return useQuery({ queryKey: queryKeys.bodyScans, queryFn: () => bodyScans.list() });
}

export function useCreateBodyScan() {
  const { bodyScans } = useRepositories();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: BodyScanInput) => bodyScans.create(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.bodyScans }),
  });
}

export function useRemoveBodyScan() {
  const { bodyScans } = useRepositories();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => bodyScans.remove(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.bodyScans }),
  });
}
