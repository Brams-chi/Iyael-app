import { AppError } from '@/core/domain/errors';
import { MAX_OPEN_REPORTS, REPORT_DETAILS_MAX } from '@/core/domain/limits';
import type { Report, ReportReason } from '@/core/domain/types';

import type { ReportRepository } from '../contracts';
import { delay, newId, type MockDb, type MockReport } from './db';
import { summary, type Guard } from './session';

const REASONS: readonly ReportReason[] = ['offensive', 'spam', 'misleading_health', 'other'];

export function createMockReportRepository(db: MockDb, guard: Guard): ReportRepository {
  const target = (type: MockReport['targetType'], id: string) => {
    const row = type === 'recipe' ? db.recipes.find((r) => r.id === id) : db.routines.find((r) => r.id === id);
    if (!row) return null;
    return { ownerId: row.ownerId, title: 'title' in row ? row.title : row.name };
  };

  const toReport = (row: MockReport): Report => {
    const t = target(row.targetType, row.targetId);
    return {
      id: row.id,
      reporter: summary(db, row.reporterId),
      owner: t?.ownerId ? summary(db, t.ownerId) : { id: '', displayName: 'Lunchy' },
      targetType: row.targetType,
      targetId: row.targetId,
      targetTitle: t?.title ?? 'Contenido eliminado',
      reason: row.reason,
      details: row.details,
      status: row.status,
      resolutionNote: row.resolutionNote,
      createdAt: row.createdAt,
    };
  };

  return {
    async create({ targetType, targetId, reason, details }) {
      await delay(400);
      const user = await guard.requireClient();
      if (!REASONS.includes(reason) || details.length > REPORT_DETAILS_MAX) throw new AppError('validation', '');
      // Sólo se denuncia contenido ajeno que el usuario realmente puede ver (compartido con él).
      const t = target(targetType, targetId);
      const visible = db.shares.some((s) => s.toUserId === user.id && s.resourceType === targetType && s.resourceId === targetId);
      if (!t || !visible || t.ownerId === user.id) throw new AppError('not_found', '');
      const open = db.reports.filter((r) => r.reporterId === user.id && r.status === 'open');
      if (open.some((r) => r.targetType === targetType && r.targetId === targetId)) throw new AppError('conflict', 'Ya denunciaste este contenido; el equipo lo está revisando.');
      if (open.length >= MAX_OPEN_REPORTS) throw new AppError('rate_limited', 'Tienes varias denuncias en revisión. Espera a que el equipo las resuelva.');
      db.reports.push({ id: newId('rp'), reporterId: user.id, targetType, targetId, reason, details: details.trim(), status: 'open', createdAt: new Date().toISOString() });
    },

    async list(status) {
      await delay();
      await guard.requireAdmin();
      return db.reports.filter((r) => r.status === status).map(toReport).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },

    async resolve(id, { action, note }) {
      await delay(400);
      await guard.requireAdmin();
      const row = db.reports.find((r) => r.id === id);
      if (!row) throw new AppError('not_found', '');
      if (row.status !== 'open') throw new AppError('conflict', 'Esta denuncia ya fue resuelta.');
      if (note.trim().length < 5) throw new AppError('validation', '');
      if (action === 'remove_content') {
        // Se deja de distribuir: se retiran todos sus compartidos y se cierran las demás denuncias sobre lo mismo.
        db.shares = db.shares.filter((s) => !(s.resourceType === row.targetType && s.resourceId === row.targetId));
        for (const other of db.reports) {
          if (other.status === 'open' && other.targetType === row.targetType && other.targetId === row.targetId) {
            Object.assign(other, { status: 'actioned', resolutionNote: note.trim() });
          }
        }
      }
      Object.assign(row, { status: action === 'remove_content' ? 'actioned' : 'dismissed', resolutionNote: note.trim() });
    },
  };
}
