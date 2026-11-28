import { useState } from 'react';
import { View } from 'react-native';

import { errorMessage } from '@/core/domain/errors';
import type { Report } from '@/core/domain/types';
import type { ReportResolution } from '@/core/repositories/contracts';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { AppText, Button, Card, Chip, TextField } from '@/shared/ui';

import { useResolveReport } from '../hooks';
import { reportReasonLabel, reportTargetLabel } from '../meta';

/** Revisión de una denuncia: desestimar o retirar el contenido, siempre con nota. */
export function ReportReviewCard({ report }: { report: Report }) {
  const { spacing } = useTheme();
  const resolve = useResolveReport();
  const [action, setAction] = useState<ReportResolution['action'] | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string>();

  const confirm = () => {
    if (!action) return;
    if (note.trim().length < 5) return setError('Escribe una nota de al menos 5 caracteres para el registro.');
    resolve.mutate({ id: report.id, resolution: { action, note: note.trim() } }, { onError: (e) => setError(errorMessage(e)) });
  };

  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
        <AppText variant="subheading" style={{ flex: 1 }}>
          {report.targetTitle}
        </AppText>
        <Chip label={reportTargetLabel[report.targetType]} />
      </View>
      <AppText variant="caption" tone="muted">
        Autor: {report.owner.displayName} · Denunciado por {report.reporter.displayName}
      </AppText>
      <AppText tone="danger">{reportReasonLabel[report.reason]}</AppText>
      {report.details ? <AppText>“{report.details}”</AppText> : null}

      {action ? (
        <View style={{ gap: spacing.sm }}>
          <TextField
            label={action === 'remove_content' ? 'Motivo del retiro' : 'Motivo para desestimar'}
            value={note}
            onChangeText={(v) => {
              setNote(v);
              setError(undefined);
            }}
            error={error}
            multiline
            maxLength={300}
          />
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm }}>
            <Button label="Cancelar" variant="ghost" compact onPress={() => setAction(null)} />
            <Button
              label={action === 'remove_content' ? 'Retirar contenido' : 'Desestimar'}
              variant={action === 'remove_content' ? 'danger' : 'primary'}
              compact
              loading={resolve.isPending}
              onPress={confirm}
            />
          </View>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: spacing.sm }}>
          <Button label="Desestimar" variant="ghost" compact onPress={() => setAction('dismiss')} />
          <Button label="Retirar contenido" variant="danger" compact onPress={() => setAction('remove_content')} />
        </View>
      )}
      {action === 'remove_content' ? (
        <AppText variant="caption" tone="muted">
          Se dejará de compartir con todas las conexiones del autor. El autor conserva su copia privada.
        </AppText>
      ) : null}
    </Card>
  );
}
