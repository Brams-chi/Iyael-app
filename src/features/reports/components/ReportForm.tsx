import { useState } from 'react';
import { View } from 'react-native';

import { errorMessage } from '@/core/domain/errors';
import { REPORT_DETAILS_MAX } from '@/core/domain/limits';
import type { ReportReason, ReportTargetType } from '@/core/domain/types';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { AppText, Button, Card, ChipGroup, FormError, TextField } from '@/shared/ui';

import { useCreateReport } from '../hooks';
import { reportReasonOptions } from '../meta';

interface ReportFormProps {
  targetType: ReportTargetType;
  targetId: string;
  onDone: () => void;
}

/** Denuncia de contenido compartido. La revisa el equipo; el autor no sabe quién denunció. */
export function ReportForm({ targetType, targetId, onDone }: ReportFormProps) {
  const { spacing } = useTheme();
  const create = useCreateReport();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  const [error, setError] = useState<string>();
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <Card highlighted>
        <AppText variant="subheading">Gracias por avisarnos</AppText>
        <AppText tone="muted">El equipo revisará el contenido. Tu denuncia es confidencial.</AppText>
        <Button label="Volver" onPress={onDone} block />
      </Card>
    );
  }

  const submit = () => {
    if (!reason) return setError('Elige un motivo.');
    if (reason === 'other' && details.trim().length < 5) return setError('Cuéntanos brevemente el motivo.');
    setError(undefined);
    create.mutate(
      { targetType, targetId, reason, details: details.trim() },
      { onSuccess: () => setSent(true), onError: (e) => setError(errorMessage(e)) }
    );
  };

  return (
    <View style={{ gap: spacing.lg }}>
      <AppText tone="muted">
        {targetType === 'recipe' ? '¿Qué problema tiene esta receta?' : '¿Qué problema tiene esta rutina?'} Tu denuncia es confidencial.
      </AppText>
      <FormError message={error} />
      <ChipGroup options={reportReasonOptions} value={reason} onChange={setReason} accessibilityLabel="Motivo de la denuncia" />
      <TextField
        label="Detalles (opcional)"
        value={details}
        onChangeText={setDetails}
        multiline
        maxLength={REPORT_DETAILS_MAX}
        hint={`${details.length}/${REPORT_DETAILS_MAX}`}
      />
      <Button label="Enviar denuncia" variant="danger" onPress={submit} loading={create.isPending} block />
    </View>
  );
}
