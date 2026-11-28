import { AppError } from '@/core/domain/errors';
import { isValidAttachment, isValidScanValues, NOTE_MAX } from '@/core/domain/limits';
import { toDateKey } from '@/shared/lib/dates';

import type { BodyScanRepository } from '../contracts';
import { delay, newId, type MockDb } from './db';
import type { Guard } from './session';

const MAX_SCANS = 200;

/**
 * Exámenes InBody. Datos de salud: sólo los ve su dueño.
 * Con la API, el adjunto se subirá a almacenamiento privado (cifrado en reposo)
 * y se leerá con URLs firmadas de corta duración; nunca público.
 */
export function createMockBodyScanRepository(db: MockDb, guard: Guard): BodyScanRepository {
  return {
    async list() {
      await delay();
      const user = await guard.requireClient();
      return db.bodyScans
        .filter((s) => s.userId === user.id)
        .map(({ userId: _u, ...s }) => s)
        .sort((a, b) => b.date.localeCompare(a.date));
    },

    async create(input) {
      await delay(400);
      const user = await guard.requireClient();
      const validDate = /^\d{4}-\d{2}-\d{2}$/.test(input.date) && input.date >= '2000-01-01' && input.date <= toDateKey(new Date());
      if (!validDate || !isValidScanValues(input) || input.note.length > NOTE_MAX) throw new AppError('validation', '');
      if (input.attachment && !isValidAttachment(input.attachment)) {
        throw new AppError('validation', 'El archivo debe ser una imagen o PDF de hasta 10 MB.');
      }
      if (db.bodyScans.filter((s) => s.userId === user.id).length >= MAX_SCANS) throw new AppError('rate_limited', '');
      const row = { ...input, note: input.note.trim(), id: newId('bs'), userId: user.id, createdAt: new Date().toISOString() };
      db.bodyScans.push(row);
      const { userId: _u, ...scan } = row;
      return scan;
    },

    async remove(id) {
      await delay();
      const user = await guard.requireClient();
      const index = db.bodyScans.findIndex((s) => s.id === id && s.userId === user.id);
      if (index < 0) throw new AppError('not_found', '');
      db.bodyScans.splice(index, 1);
    },
  };
}
