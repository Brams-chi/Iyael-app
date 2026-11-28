import { useState } from 'react';
import { View } from 'react-native';

import { muscleLabel, muscleList } from '@/core/domain/muscles';
import { useExercises } from '@/features/catalog/hooks';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { AppText, Button, Icon, ListItem, QueryState, TextField } from '@/shared/ui';

interface ExercisePickerProps {
  selectedId: string;
  onSelect: (exerciseId: string) => void;
  /** Ofrece crear el ejercicio como propio cuando la búsqueda no encuentra nada. */
  onCreate: (name: string) => void;
  error?: string;
}

const normalize = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** Búsqueda sobre el catálogo oficial más los ejercicios propios. */
export function ExercisePicker({ selectedId, onSelect, onCreate, error }: ExercisePickerProps) {
  const { spacing } = useTheme();
  const exercises = useExercises();
  const [search, setSearch] = useState('');

  return (
    <View style={{ gap: spacing.sm }}>
      <TextField label="Ejercicio" placeholder="Busca, p. ej. sentadilla" value={search} onChangeText={setSearch} autoCorrect={false} error={error} />
      <QueryState query={exercises}>
        {(all) => {
          const term = normalize(search.trim());
          const selected = all.find((e) => e.id === selectedId);
          const matches = all.filter((e) => e.id !== selectedId && (term ? normalize(e.name).includes(term) || e.primaryMuscles.some((m) => normalize(muscleLabel(m)).includes(term)) : true)).slice(0, 6);
          return (
            <View>
              {selected ? (
                <ListItem
                  title={selected.name}
                  subtitle={`Elegido · ${muscleList(selected.primaryMuscles)}`}
                  left={<Icon name="check" size={20} color="accent" />}
                />
              ) : null}
              {matches.map((exercise, index) => (
                <ListItem
                  key={exercise.id}
                  title={exercise.name}
                  subtitle={`${exercise.ownerId ? 'Mío · ' : ''}${muscleList(exercise.primaryMuscles)}`}
                  onPress={() => onSelect(exercise.id)}
                  divider={index < matches.length - 1}
                />
              ))}
              {matches.length === 0 && term ? (
                <View style={{ gap: spacing.sm, alignItems: 'flex-start' }}>
                  <AppText tone="muted">{`Sin resultados para "${search.trim()}".`}</AppText>
                  <Button label={`Crear "${search.trim()}"`} icon="add" variant="secondary" compact onPress={() => onCreate(search.trim())} />
                </View>
              ) : null}
            </View>
          );
        }}
      </QueryState>
    </View>
  );
}
