import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { errorMessage } from '@/core/domain/errors';
import { nutrientsOf } from '@/core/domain/nutrition';
import type { DateKey, FoodLogInput, MealType } from '@/core/domain/types';
import { IngredientPicker } from '@/features/catalog/components/IngredientPicker';
import { useIngredientMap } from '@/features/catalog/hooks';
import { useRecipes } from '@/features/recipes/hooks';
import { useForm } from '@/shared/hooks/useForm';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { AppText, Button, Card, ChipGroup, FormError, Icon, ListItem, TextField } from '@/shared/ui';

import { useAddFood } from '../hooks';
import { mealOptions, mealTypeForHour } from '../meals';
import { customEntrySchema, ingredientEntrySchema, recipeEntrySchema } from '../schemas';

type Kind = FoodLogInput['kind'];
const kindOptions = [
  { value: 'ingredient', label: 'Ingrediente' },
  { value: 'recipe', label: 'Receta' },
  { value: 'custom', label: 'Libre' },
] as const satisfies readonly { value: Kind; label: string }[];

interface AddFoodFormProps {
  date: DateKey;
  /** bazinga: momento preseleccionado (p. ej. al registrar lo que se comió en lugar de lo pauteado). */
  initialMealType?: MealType;
  onDone: () => void;
  onCreateIngredient: (name: string) => void;
}

export function AddFoodForm({ date, initialMealType, onDone, onCreateIngredient }: AddFoodFormProps) {
  const { spacing } = useTheme();
  const [kind, setKind] = useState<Kind>('ingredient');
  const [mealType, setMealType] = useState<MealType>(() => initialMealType ?? mealTypeForHour(new Date().getHours()));
  const add = useAddFood(date);
  const [error, setError] = useState<string>();

  const save = (input: FoodLogInput) => {
    setError(undefined);
    add.mutate(input, { onSuccess: onDone, onError: (e) => setError(errorMessage(e)) });
  };

  const sub = { mealType, saving: add.isPending, onSave: save };

  return (
    <View style={{ gap: spacing.lg }}>
      <View style={{ gap: spacing.xs }}>
        <AppText variant="caption" tone="muted">
          Momento del día
        </AppText>
        <ChipGroup options={mealOptions} value={mealType} onChange={(v) => v && setMealType(v)} accessibilityLabel="Momento del día" />
      </View>
      <ChipGroup options={kindOptions} value={kind} onChange={(v) => v && setKind(v)} accessibilityLabel="Qué vas a registrar" />
      <FormError message={error} />
      {kind === 'ingredient' ? <IngredientEntry {...sub} onCreateIngredient={onCreateIngredient} /> : null}
      {kind === 'recipe' ? <RecipeEntry {...sub} /> : null}
      {kind === 'custom' ? <CustomEntry {...sub} /> : null}
    </View>
  );
}

interface EntryProps {
  mealType: MealType;
  saving: boolean;
  onSave: (input: FoodLogInput) => void;
}

function IngredientEntry({ mealType, saving, onSave, onCreateIngredient }: EntryProps & { onCreateIngredient: (name: string) => void }) {
  const { spacing } = useTheme();
  const { map } = useIngredientMap();
  const form = useForm(ingredientEntrySchema, { ingredientId: '', grams: '100' });
  const selected = map.get(form.values.ingredientId);
  const grams = Number(form.values.grams.replace(',', '.')) || 0;
  const preview = selected ? nutrientsOf(selected, grams) : null;
  const none = useMemo(() => new Set<string>(), []);

  const submit = () => {
    const data = form.validate();
    if (data) onSave({ kind: 'ingredient', mealType, ...data });
  };

  if (!selected) {
    return (
      <View style={{ gap: spacing.sm }}>
        {form.errors.ingredientId ? <AppText tone="danger">{form.errors.ingredientId}</AppText> : null}
        <IngredientPicker excludeIds={none} onPick={(i) => form.setField('ingredientId', i.id)} onCreate={onCreateIngredient} />
      </View>
    );
  }

  return (
    <View style={{ gap: spacing.lg }}>
      <ListItem
        title={selected.name}
        subtitle="Toca para elegir otro"
        left={<Icon name="check" size={20} color="accent" />}
        onPress={() => form.setField('ingredientId', '')}
        divider={false}
      />
      <TextField label="Cantidad (g)" value={form.values.grams} onChangeText={(v) => form.setField('grams', v)} error={form.errors.grams} keyboardType="decimal-pad" maxLength={6} />
      {preview ? <Preview {...preview} /> : null}
      <Button label="Registrar" onPress={submit} loading={saving} block />
    </View>
  );
}

function RecipeEntry({ mealType, saving, onSave }: EntryProps) {
  const { spacing } = useTheme();
  const mine = useRecipes('mine');
  const catalog = useRecipes('catalog');
  const form = useForm(recipeEntrySchema, { recipeId: '', servings: '1' });
  const [search, setSearch] = useState('');
  const all = [...(mine.data ?? []), ...(catalog.data ?? [])];
  const selected = all.find((r) => r.id === form.values.recipeId);
  const term = search.trim().toLowerCase();
  const matches = all.filter((r) => (term ? r.title.toLowerCase().includes(term) : true)).slice(0, 8);

  const submit = () => {
    const data = form.validate();
    if (data) onSave({ kind: 'recipe', mealType, ...data });
  };

  if (!selected) {
    return (
      <View style={{ gap: spacing.sm }}>
        <TextField label="Buscar receta" value={search} onChangeText={setSearch} error={form.errors.recipeId} autoCorrect={false} />
        {matches.map((recipe, index) => (
          <ListItem
            key={recipe.id}
            title={recipe.title}
            subtitle={`${recipe.nutrition.kcal} kcal por porción · ${recipe.ownerId ? 'Mía' : 'Catálogo'}`}
            onPress={() => form.setField('recipeId', recipe.id)}
            divider={index < matches.length - 1}
          />
        ))}
        {mine.isPending || catalog.isPending ? <AppText tone="muted">Cargando recetas…</AppText> : null}
      </View>
    );
  }

  const servings = Number(form.values.servings.replace(',', '.')) || 0;
  const n = selected.nutrition;
  return (
    <View style={{ gap: spacing.lg }}>
      <ListItem title={selected.title} subtitle="Toca para elegir otra" left={<Icon name="check" size={20} color="accent" />} onPress={() => form.setField('recipeId', '')} divider={false} />
      <TextField label="Porciones" value={form.values.servings} onChangeText={(v) => form.setField('servings', v)} error={form.errors.servings} keyboardType="decimal-pad" maxLength={5} />
      <Preview kcal={Math.round(n.kcal * servings)} protein={n.protein * servings} carbs={n.carbs * servings} fat={n.fat * servings} />
      <Button label="Registrar" onPress={submit} loading={saving} block />
    </View>
  );
}

function CustomEntry({ mealType, saving, onSave }: EntryProps) {
  const { spacing } = useTheme();
  const form = useForm(customEntrySchema, { name: '', kcal: '', protein: '0', carbs: '0', fat: '0' });

  const submit = () => {
    const data = form.validate();
    if (data) onSave({ kind: 'custom', mealType, ...data });
  };

  const field = (key: 'kcal' | 'protein' | 'carbs' | 'fat', label: string) => (
    <View style={{ flex: 1 }}>
      <TextField label={label} value={form.values[key]} onChangeText={(v) => form.setField(key, v)} error={form.errors[key]} keyboardType="decimal-pad" maxLength={6} />
    </View>
  );

  return (
    <View style={{ gap: spacing.lg }}>
      <AppText tone="muted">Para snacks, bebidas o comidas fuera de casa. Usa valores aproximados de la etiqueta o de tu mejor estimación.</AppText>
      <TextField label="¿Qué comiste?" placeholder="Ej: barra de cereal, café con leche" value={form.values.name} onChangeText={(v) => form.setField('name', v)} error={form.errors.name} maxLength={60} />
      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        {field('kcal', 'Kcal')}
        {field('protein', 'Proteína (g)')}
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        {field('carbs', 'Carbos (g)')}
        {field('fat', 'Grasa (g)')}
      </View>
      <Button label="Registrar" onPress={submit} loading={saving} block />
    </View>
  );
}

function Preview({ kcal, protein, carbs, fat }: { kcal: number; protein: number; carbs: number; fat: number }) {
  const r = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
  return (
    <Card>
      <AppText variant="subheading">{kcal} kcal</AppText>
      <AppText variant="caption" tone="muted">
        Proteína {r(protein)} g · Carbos {r(carbs)} g · Grasa {r(fat)} g
      </AppText>
    </Card>
  );
}
