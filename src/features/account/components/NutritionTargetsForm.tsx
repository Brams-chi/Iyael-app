import { useState } from 'react';
import { View } from 'react-native';

import { errorMessage } from '@/core/domain/errors';
import { DEFAULT_TARGETS } from '@/core/domain/nutrition';
import type { NutritionTargets, NutritionTargetsSetting } from '@/core/domain/types';
import { useForm } from '@/shared/hooks/useForm';
import { toInputText } from '@/shared/lib/numbers';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { AppText, Button, Card, FormError, QueryState, TextField } from '@/shared/ui';

import { useNutritionTargets, useSetTargetsSource, useUpdateNutritionTargets } from '../hooks';
import { nutritionTargetsSchema } from '../schemas';

const fields = [
  { key: 'kcal', label: 'Energía (kcal)' },
  { key: 'protein', label: 'Proteína (g)' },
  { key: 'carbs', label: 'Carbohidratos (g)' },
  { key: 'fat', label: 'Grasas (g)' },
] as const satisfies readonly { key: keyof NutritionTargets; label: string }[];

const toValues = (t: NutritionTargets) => ({
  kcal: toInputText(t.kcal),
  protein: toInputText(t.protein),
  carbs: toInputText(t.carbs),
  fat: toInputText(t.fat),
});

function Form({ setting }: { setting: NutritionTargetsSetting }) {
  const { spacing } = useTheme();
  const form = useForm(nutritionTargetsSchema, toValues(setting.manual ?? DEFAULT_TARGETS));
  const update = useUpdateNutritionTargets();
  const setSource = useSetTargetsSource();
  const [saved, setSaved] = useState(false);
  const manual = setting.source === 'manual';

  const submit = () => {
    const data = form.validate();
    if (!data) return;
    setSaved(false);
    update.mutate(data, { onSuccess: () => setSaved(true), onError: (e) => form.setFormError(errorMessage(e)) });
  };

  return (
    <View style={{ gap: spacing.lg }}>
      {/* bazinga: deja claro qué metas están activas y permite volver al cálculo diario (P2-A). */}
      <AppText tone={manual ? 'accent' : 'muted'} accessibilityLiveRegion="polite">
        {manual
          ? 'Estás usando estas metas manuales todos los días.'
          : 'Hoy usamos el cálculo diario según tus datos y tu entreno. Si guardas metas aquí, mandarán sobre el cálculo.'}
      </AppText>
      <FormError message={form.errors.form} />
      {fields.map((field) => (
        <TextField
          key={field.key}
          label={field.label}
          value={form.values[field.key]}
          onChangeText={(v) => {
            setSaved(false);
            form.setField(field.key, v);
          }}
          error={form.errors[field.key]}
          keyboardType={field.key === 'kcal' ? 'number-pad' : 'decimal-pad'}
          maxLength={6}
        />
      ))}
      <Button label="Guardar metas manuales" onPress={submit} loading={update.isPending} block />
      {manual ? (
        <Button
          label="Volver al cálculo diario"
          variant="secondary"
          loading={setSource.isPending}
          onPress={() => setSource.mutate('estimated', { onError: (e) => form.setFormError(errorMessage(e)) })}
          block
        />
      ) : null}
      {saved ? (
        <AppText tone="accent" accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>
          Metas guardadas
        </AppText>
      ) : null}
    </View>
  );
}

/** Metas diarias con las que se leen los índices del registro de alimentación. */
export function NutritionTargetsForm() {
  const query = useNutritionTargets();
  return (
    <Card>
      <AppText variant="subheading" accessibilityRole="header">
        Metas diarias
      </AppText>
      <AppText tone="muted">Ajústalas a tu plan. Si tienes indicaciones de un nutricionista, usa esas.</AppText>
      <QueryState query={query}>{(setting) => <Form setting={setting} />}</QueryState>
    </Card>
  );
}
