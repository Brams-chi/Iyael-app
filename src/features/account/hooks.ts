import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { BodyMetricsInput, NutritionTargets, TargetsSource } from '@/core/domain/types';
import { queryKeys } from '@/core/queryKeys';
import { useRepositories } from '@/core/repositories/RepositoryContext';

export function useBodyMetrics() {
  const { profile } = useRepositories();
  return useQuery({ queryKey: queryKeys.profile.bodyMetrics, queryFn: () => profile.bodyMetrics() });
}

export function useUpdateBodyMetrics() {
  const { profile } = useRepositories();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: BodyMetricsInput) => profile.updateBodyMetrics(input),
    // La respuesta del servidor es la verdad: se escribe directo en caché.
    onSuccess: (saved) => queryClient.setQueryData(queryKeys.profile.bodyMetrics, saved),
  });
}

export function useNutritionTargets() {
  const { profile } = useRepositories();
  return useQuery({ queryKey: queryKeys.profile.targets, queryFn: () => profile.nutritionTargets() });
}

export function useUpdateNutritionTargets() {
  const { profile } = useRepositories();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: NutritionTargets) => profile.updateNutritionTargets(input),
    onSuccess: (saved) => queryClient.setQueryData(queryKeys.profile.targets, saved),
  });
}

// bazinga: alterna entre metas manuales y el cálculo diario ("Usar como mis metas").
export function useSetTargetsSource() {
  const { profile } = useRepositories();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (source: TargetsSource) => profile.setTargetsSource(source),
    onSuccess: (saved) => queryClient.setQueryData(queryKeys.profile.targets, saved),
  });
}
