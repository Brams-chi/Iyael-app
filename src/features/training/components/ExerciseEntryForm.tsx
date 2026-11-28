import { View } from 'react-native';

import { useForm } from '@/shared/hooks/useForm';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { Button, ChipGroup, FormError, TextField } from '@/shared/ui';

import { intensityOptions } from '../format';
import { exerciseEntrySchema, type ExerciseEntry } from '../schemas';
import { ExercisePicker } from './ExercisePicker';

const measureOptions = [
  { value: 'reps', label: 'Repeticiones' },
  { value: 'time', label: 'Tiempo' },
] as const;

interface ExerciseEntryFormProps {
  /** `routine` pide descanso (pauta fija); `extra` pide una nota opcional. */
  mode: 'routine' | 'extra';
  submitLabel: string;
  saving: boolean;
  error?: string;
  onSubmit: (entry: ExerciseEntry) => void;
  onCreateExercise: (name: string) => void;
}

export function ExerciseEntryForm({ mode, submitLabel, saving, error, onSubmit, onCreateExercise }: ExerciseEntryFormProps) {
  const { spacing } = useTheme();
  const form = useForm(exerciseEntrySchema, { exerciseId: '', measure: 'reps', sets: '3', reps: '10', minutes: '', restSec: mode === 'routine' ? '60' : '0', note: '', intensity: 'moderate' });
  const byReps = form.values.measure === 'reps';

  const submit = () => {
    const data = form.validate();
    if (data) onSubmit(data);
  };

  return (
    <View style={{ gap: spacing.lg }}>
      <FormError message={error ?? form.errors.form} />
      <ExercisePicker selectedId={form.values.exerciseId} onSelect={(id) => form.setField('exerciseId', id)} onCreate={onCreateExercise} error={form.errors.exerciseId} />
      <ChipGroup options={measureOptions} value={form.values.measure as 'reps' | 'time'} onChange={(v) => v && form.setField('measure', v)} accessibilityLabel="Cómo se mide" />
      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        <View style={{ flex: 1 }}>
          <TextField label="Series" value={form.values.sets} onChangeText={(v) => form.setField('sets', v)} error={form.errors.sets} keyboardType="number-pad" maxLength={2} />
        </View>
        <View style={{ flex: 1 }}>
          {byReps ? (
            <TextField label="Repeticiones" value={form.values.reps} onChangeText={(v) => form.setField('reps', v)} error={form.errors.reps} keyboardType="number-pad" maxLength={3} />
          ) : (
            <TextField label="Minutos" value={form.values.minutes} onChangeText={(v) => form.setField('minutes', v)} error={form.errors.minutes} keyboardType="decimal-pad" maxLength={5} />
          )}
        </View>
      </View>
      {mode === 'routine' ? (
        <TextField label="Descanso entre series (segundos)" value={form.values.restSec} onChangeText={(v) => form.setField('restSec', v)} error={form.errors.restSec} keyboardType="number-pad" maxLength={3} />
      ) : (
        <>
          {/* bazinga: la intensidad ajusta el gasto estimado del extra y el snack sugerido. */}
          <ChipGroup
            options={intensityOptions}
            value={form.values.intensity as (typeof intensityOptions)[number]['value']}
            onChange={(v) => v && form.setField('intensity', v)}
            accessibilityLabel="Intensidad"
          />
          <TextField label="Nota (opcional)" placeholder="Ej: clase de spinning con amigos" value={form.values.note} onChangeText={(v) => form.setField('note', v)} error={form.errors.note} maxLength={280} />
        </>
      )}
      <Button label={submitLabel} onPress={submit} loading={saving} block />
    </View>
  );
}
