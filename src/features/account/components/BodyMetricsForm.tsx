import { useState } from 'react';
import { View } from 'react-native';

import { errorMessage } from '@/core/domain/errors';
import type { ActivityLevel, BodyMetrics, BodyMetricsInput, Sex } from '@/core/domain/types';
import { useForm } from '@/shared/hooks/useForm';
import { toInputText } from '@/shared/lib/numbers';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { AppText, Button, Card, ChipGroup, ConfirmAction, FormError, QueryState, TextField, type ChipOption } from '@/shared/ui';

import { useBodyMetrics, useUpdateBodyMetrics } from '../hooks';
import { bodyMetricsSchema } from '../schemas';

// bazinga: opciones de sexo y actividad cotidiana para el cálculo del requerimiento diario (P1-A).
const sexOptions: readonly ChipOption<Sex>[] = [
  { value: 'female', label: 'Femenino' },
  { value: 'male', label: 'Masculino' },
  { value: 'unspecified', label: 'Prefiero no decir' },
];

const activityOptions: readonly (ChipOption<ActivityLevel> & { hint: string })[] = [
  { value: 'sedentary', label: 'Sedentaria', hint: 'Pasas casi todo el día sentado y caminas poco.' },
  { value: 'light', label: 'Ligera', hint: 'Caminas o estás de pie parte del día.' },
  { value: 'moderate', label: 'Moderada', hint: 'Trabajo activo o muchas caminatas diarias.' },
  { value: 'high', label: 'Alta', hint: 'Trabajo físico exigente la mayor parte del día.' },
];

const toValues = (metrics: BodyMetrics) => ({
  weightKg: toInputText(metrics.weightKg),
  heightCm: toInputText(metrics.heightCm),
  age: toInputText(metrics.age),
  targetWeightKg: toInputText(metrics.targetWeightKg),
  sex: metrics.sex ?? '',
  activityLevel: metrics.activityLevel ?? '',
});

const cleared: BodyMetricsInput = { weightKg: null, heightCm: null, age: null, targetWeightKg: null, sex: null, activityLevel: null };

function Form({ metrics }: { metrics: BodyMetrics }) {
  const { spacing } = useTheme();
  const form = useForm(bodyMetricsSchema, toValues(metrics));
  const update = useUpdateBodyMetrics();
  const [saved, setSaved] = useState(false);
  const hasData = Object.values(toValues(metrics)).some((v) => v !== '');
  const activityHint = activityOptions.find((o) => o.value === form.values.activityLevel)?.hint;

  const save = (input: BodyMetricsInput, after?: (result: BodyMetrics) => void) => {
    setSaved(false);
    update.mutate(input, {
      onSuccess: (result) => {
        setSaved(true);
        after?.(result);
      },
      onError: (error) => form.setFormError(errorMessage(error)),
    });
  };

  const submit = () => {
    const data = form.validate();
    if (data) save(data);
  };

  const edit = (key: keyof ReturnType<typeof toValues>, value: string) => {
    setSaved(false);
    form.setField(key, value);
  };

  return (
    <View style={{ gap: spacing.lg }}>
      <FormError message={form.errors.form} />
      <TextField
        label="Peso (kg)"
        value={form.values.weightKg}
        onChangeText={(v) => edit('weightKg', v)}
        error={form.errors.weightKg}
        keyboardType="decimal-pad"
        placeholder="Ej: 64,5"
        maxLength={6}
      />
      <TextField
        label="Estatura (cm)"
        value={form.values.heightCm}
        onChangeText={(v) => edit('heightCm', v)}
        error={form.errors.heightCm}
        keyboardType="decimal-pad"
        placeholder="Ej: 168"
        maxLength={6}
      />
      <TextField
        label="Edad (años)"
        value={form.values.age}
        onChangeText={(v) => edit('age', v)}
        error={form.errors.age}
        keyboardType="number-pad"
        placeholder="Ej: 29"
        maxLength={3}
      />
      {/* bazinga: sexo opcional; sólo se usa en la fórmula energética y nunca se comparte. */}
      <ChoiceField
        label="Sexo"
        hint="Sólo para estimar tu gasto de energía. Si prefieres no decirlo, usamos un promedio."
        options={sexOptions}
        value={form.values.sex}
        onChange={(v) => edit('sex', v)}
        error={form.errors.sex}
      />
      {/* bazinga: actividad cotidiana sin entrenos; el entreno de cada día se suma aparte. */}
      <ChoiceField
        label="Actividad física cotidiana"
        hint={activityHint ?? 'Sin contar tus entrenos: esos los sumamos aparte según tu rutina de cada día.'}
        options={activityOptions}
        value={form.values.activityLevel}
        onChange={(v) => edit('activityLevel', v)}
        error={form.errors.activityLevel}
      />
      <TextField
        label="Peso objetivo (kg)"
        hint="Opcional. Lo usamos para leer tu progreso en los exámenes InBody."
        value={form.values.targetWeightKg}
        onChangeText={(v) => edit('targetWeightKg', v)}
        error={form.errors.targetWeightKg}
        keyboardType="decimal-pad"
        placeholder="Ej: 62"
        maxLength={6}
        onSubmitEditing={submit}
      />
      <Button label="Guardar" onPress={submit} loading={update.isPending} block />
      {saved ? (
        <AppText tone="accent" accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>
          Datos guardados
        </AppText>
      ) : null}
      {hasData ? (
        <ConfirmAction
          label="Borrar mis datos personales"
          question="Se eliminarán tu peso, estatura, edad, sexo, actividad y peso objetivo."
          confirmLabel="Borrar"
          loading={update.isPending}
          onConfirm={() => save(cleared, (result) => form.reset(toValues(result)))}
        />
      ) : null}
    </View>
  );
}

interface ChoiceFieldProps<T extends string> {
  label: string;
  hint: string;
  options: readonly ChipOption<T>[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

/** Selección única opcional: tocar la opción activa la deselecciona (dato no informado). */
function ChoiceField<T extends string>({ label, hint, options, value, onChange, error }: ChoiceFieldProps<T>) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.xs }}>
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
      <ChipGroup options={options} value={(value || null) as T | null} onChange={(v) => onChange(v ?? '')} allowDeselect accessibilityLabel={label} />
      <AppText variant="caption" tone="muted">
        {hint}
      </AppText>
      {error ? (
        <AppText variant="caption" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

/** Formulario de datos corporales. Todos los campos son opcionales. */
export function BodyMetricsForm() {
  const { spacing } = useTheme();
  const query = useBodyMetrics();

  return (
    <View style={{ gap: spacing.lg }}>
      <Card>
        <AppText variant="subheading">Sólo tú puedes ver estos datos</AppText>
        <AppText tone="muted">
          Son opcionales y nos ayudan a personalizar tus objetivos. No se comparten con tus conexiones y puedes borrarlos cuando quieras.
        </AppText>
      </Card>
      <QueryState query={query}>{(metrics) => <Form metrics={metrics} />}</QueryState>
    </View>
  );
}
