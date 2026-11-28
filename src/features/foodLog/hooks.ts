import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { DateKey, FoodLogInput } from '@/core/domain/types';
import { queryKeys } from '@/core/queryKeys';
import { useRepositories } from '@/core/repositories/RepositoryContext';

export function useFoodDay(date: DateKey) {
  const { foodLog } = useRepositories();
  return useQuery({ queryKey: queryKeys.foodLog.day(date), queryFn: () => foodLog.day(date) });
}

export function useAddFood(date: DateKey) {
  const { foodLog } = useRepositories();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: FoodLogInput) => foodLog.add(date, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.foodLog.day(date) }),
  });
}

export function useRemoveFood(date: DateKey) {
  const { foodLog } = useRepositories();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (entryId: string) => foodLog.remove(entryId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.foodLog.day(date) }),
  });
}
