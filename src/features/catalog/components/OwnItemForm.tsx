import { View } from 'react-native';

import { errorMessage } from '@/core/domain/errors';
import type { Exercise, Ingredient } from '@/core/domain/types';
import type { ExerciseInput, IngredientInput } from '@/core/repositories/contracts';
import { useForm } from '@/shared/hooks/useForm';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { AppText, Button, FormError } from '@/shared/ui';

import { entityConfigs, toFormValues } from '../fields';
import { useCreateOwnExercise, useSaveOwnIngredient } from '../hooks';
import { EntityFields } from './EntityFields';

type OwnItemFormProps =
  | { kind: 'ingredients'; initial?: Ingredient; initialName?: string; onSaved: (item: Ingredient) => void }
  | { kind: 'exercises'; initial?: undefined; initialName?: string; onSaved: (item: Exercise) => void };

/**
 * Crea (o edita) un ingrediente o ejercicio propio. Reutiliza los campos y la
 * validación del catálogo oficial; se guarda al instante, sin moderación,
 * porque sólo lo ve su dueño.
 */
export function OwnItemForm(props: OwnItemFormProps) {
  const { spacing } = useTheme();
  const config = entityConfigs[props.kind];
  const initialValues: Record<string, string> = toFormValues(config, props.initial as unknown as Record<string, unknown> | undefined);
  if (props.initialName && !props.initial) initialValues.name = props.initialName;
  const form = useForm(config.schema, initialValues);
  const saveIngredient = useSaveOwnIngredient();
  const createExercise = useCreateOwnExercise();
  const pending = saveIngredient.isPending || createExercise.isPending;

  const submit = () => {
    const data = form.validate();
    if (!data) return;
    const onError = (e: unknown) => form.setFormError(errorMessage(e));
    if (props.kind === 'ingredients') {
      saveIngredient.mutate({ id: props.initial?.id ?? null, input: data as unknown as IngredientInput }, { onSuccess: props.onSaved, onError });
    } else {
      createExercise.mutate(data as unknown as ExerciseInput, { onSuccess: props.onSaved, onError });
    }
  };

  return (
    <View style={{ gap: spacing.lg }}>
      <AppText tone="muted">
        {props.kind === 'ingredients'
          ? 'Sólo tú verás este ingrediente. Usa los valores nutricionales por cada 100 g que aparecen en la etiqueta del envase.'
          : 'Sólo tú verás este ejercicio y podrás sumarlo a tu rutina o como ejercicio extra.'}
      </AppText>
      <FormError message={form.errors.form} />
      <EntityFields fields={config.fields} values={form.values} errors={form.errors} setField={form.setField} />
      <Button label={props.initial ? 'Guardar cambios' : 'Crear'} onPress={submit} loading={pending} block />
    </View>
  );
}
