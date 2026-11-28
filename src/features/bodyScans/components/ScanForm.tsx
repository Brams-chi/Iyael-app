import { useState } from 'react';
import { View } from 'react-native';

import { errorMessage } from '@/core/domain/errors';
import type { ScanAttachment } from '@/core/domain/types';
import { useForm } from '@/shared/hooks/useForm';
import { toDateKey } from '@/shared/lib/dates';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { AppText, Button, Card, FormError, Icon, IconButton, TextField } from '@/shared/ui';

import { useCreateBodyScan } from '../hooks';
import { scanMetrics } from '../metrics';
import { pickScanFile } from '../pickScanFile';
import { bodyScanSchema } from '../schemas';

const sizeLabel = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

/** Nuevo examen: adjunto opcional + valores clave digitados por el usuario. */
export function ScanForm({ onSaved }: { onSaved: () => void }) {
  const { spacing } = useTheme();
  const form = useForm(bodyScanSchema, { date: toDateKey(new Date()), weightKg: '', bodyFatPct: '', muscleMassKg: '', visceralFat: '', bodyAge: '', note: '' });
  const create = useCreateBodyScan();
  const [attachment, setAttachment] = useState<ScanAttachment | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const attach = async () => {
    setFileError(null);
    try {
      const result = await pickScanFile();
      if (result.ok) setAttachment(result.file);
      else if (result.error) setFileError(result.error);
    } catch {
      setFileError('No pudimos abrir el archivo. Inténtalo de nuevo.');
    }
  };

  const submit = () => {
    const data = form.validate();
    if (!data) return;
    create.mutate({ ...data, attachment }, { onSuccess: onSaved, onError: (e) => form.setFormError(errorMessage(e)) });
  };

  return (
    <View style={{ gap: spacing.lg }}>
      <Card>
        <AppText variant="subheading">Informe del examen (opcional)</AppText>
        <AppText tone="muted">Adjunta la foto o el PDF de tu InBody para tenerlo a mano. Luego copia abajo los valores principales.</AppText>
        {attachment ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <Icon name="attach" size={18} color="accent" />
            <AppText style={{ flex: 1 }} numberOfLines={1}>
              {attachment.name} · {sizeLabel(attachment.sizeBytes)}
            </AppText>
            <IconButton icon="close" accessibilityLabel="Quitar archivo" onPress={() => setAttachment(null)} />
          </View>
        ) : (
          <View style={{ alignItems: 'flex-start' }}>
            <Button label="Adjuntar imagen o PDF" icon="attach" variant="secondary" compact onPress={() => void attach()} />
          </View>
        )}
        {fileError ? (
          <AppText variant="caption" tone="danger" accessibilityRole="alert">
            {fileError}
          </AppText>
        ) : null}
      </Card>

      <FormError message={form.errors.form} />
      <TextField label="Fecha del examen" value={form.values.date} onChangeText={(v) => form.setField('date', v)} error={form.errors.date} hint="AAAA-MM-DD" maxLength={10} />
      {scanMetrics.map((metric) => (
        <TextField
          key={metric.key}
          label={`${metric.label} (${metric.unit})${metric.key === 'weightKg' ? '' : ' · opcional'}`}
          value={form.values[metric.key]}
          onChangeText={(v) => form.setField(metric.key, v)}
          error={form.errors[metric.key]}
          keyboardType="decimal-pad"
          maxLength={6}
        />
      ))}
      <TextField label="Nota (opcional)" value={form.values.note} onChangeText={(v) => form.setField('note', v)} error={form.errors.note} maxLength={280} multiline />
      <Button label="Guardar examen" onPress={submit} loading={create.isPending} block />
    </View>
  );
}
