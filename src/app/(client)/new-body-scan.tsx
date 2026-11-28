import { router } from 'expo-router';

import { ScanForm } from '@/features/bodyScans/components/ScanForm';
import { Screen } from '@/shared/ui';

export default function NewBodyScanScreen() {
  return (
    <Screen>
      <ScanForm onSaved={() => router.back()} />
    </Screen>
  );
}
