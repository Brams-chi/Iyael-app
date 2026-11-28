import type { ReportReason, ReportStatus, ReportTargetType } from '@/core/domain/types';
import type { ChipOption } from '@/shared/ui';

export const reportReasonLabel: Record<ReportReason, string> = {
  offensive: 'Ofensivo o irrespetuoso',
  spam: 'Spam o publicidad',
  misleading_health: 'Información de salud engañosa',
  other: 'Otro motivo',
};

export const reportReasonOptions: readonly ChipOption<ReportReason>[] = (Object.keys(reportReasonLabel) as ReportReason[]).map((value) => ({
  value,
  label: reportReasonLabel[value],
}));

export const reportStatusLabel: Record<ReportStatus, string> = { open: 'Abiertas', actioned: 'Contenido retirado', dismissed: 'Desestimadas' };

export const reportTargetLabel: Record<ReportTargetType, string> = { recipe: 'Receta', routine: 'Rutina' };

/** Parámetro de URL no confiable → tipo permitido o `null`. */
export const parseReportTarget = (value: unknown): ReportTargetType | null => (value === 'recipe' || value === 'routine' ? value : null);
