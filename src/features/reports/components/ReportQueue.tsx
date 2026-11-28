import { useState } from 'react';
import { View } from 'react-native';

import type { ReportStatus } from '@/core/domain/types';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { ChipGroup, ListItem, QueryState } from '@/shared/ui';

import { useReports } from '../hooks';
import { reportReasonLabel, reportStatusLabel, reportTargetLabel } from '../meta';
import { ReportReviewCard } from './ReportReviewCard';

const statuses: ReportStatus[] = ['open', 'actioned', 'dismissed'];

/** Cola de moderación del admin. */
export function ReportQueue() {
  const { spacing } = useTheme();
  const [status, setStatus] = useState<ReportStatus>('open');
  const reports = useReports(status);

  return (
    <View style={{ gap: spacing.lg }}>
      <ChipGroup
        options={statuses.map((value) => ({ value, label: reportStatusLabel[value] }))}
        value={status}
        onChange={(v) => v && setStatus(v)}
        accessibilityLabel="Estado de las denuncias"
      />
      <QueryState
        query={reports}
        isEmpty={(list) => list.length === 0}
        empty={{ title: 'Nada por aquí', message: status === 'open' ? 'No hay denuncias pendientes.' : 'Aún no hay denuncias en este estado.' }}>
        {(list) =>
          status === 'open' ? (
            <View style={{ gap: spacing.md }}>
              {list.map((r) => (
                <ReportReviewCard key={r.id} report={r} />
              ))}
            </View>
          ) : (
            <View>
              {list.map((r) => (
                <ListItem
                  key={r.id}
                  title={r.targetTitle}
                  subtitle={`${reportTargetLabel[r.targetType]} · ${reportReasonLabel[r.reason]}${r.resolutionNote ? ` · ${r.resolutionNote}` : ''}`}
                />
              ))}
            </View>
          )
        }
      </QueryState>
    </View>
  );
}
