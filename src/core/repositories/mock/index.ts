import type { AccessTokenProvider, Repositories } from '../contracts';
import { createMockAuthRepository } from './auth';
import { createMockBodyScanRepository } from './bodyScans';
import { createMockCatalogRepository } from './catalog';
import { db } from './db';
import { createMockFoodLogRepository } from './foodLog';
import { createMockMenuRepository } from './menus';
import { createMockPersonalCatalogRepository } from './personalCatalog';
import { createMockProfileRepository } from './profile';
import { createMockProposalRepository } from './proposals';
import { createMockRecipeRepository } from './recipes';
import { createMockReportRepository } from './reports';
import { createMockRoutineRepository } from './routines';
import { createGuard } from './session';
import { createMockSnackRepository } from './snacks';
import { createMockSocialRepository } from './social';

export { DEMO_PASSWORD } from './db';

export function createMockRepositories(tokens: AccessTokenProvider): Repositories {
  const guard = createGuard(db, tokens);
  return {
    auth: createMockAuthRepository(db),
    profile: createMockProfileRepository(db, guard),
    catalog: createMockCatalogRepository(db, guard),
    personalCatalog: createMockPersonalCatalogRepository(db, guard),
    recipes: createMockRecipeRepository(db, guard),
    menus: createMockMenuRepository(db, guard),
    foodLog: createMockFoodLogRepository(db, guard),
    // bazinga: sugerencias de snack tras ejercicio extra.
    snacks: createMockSnackRepository(db, guard),
    routines: createMockRoutineRepository(db, guard),
    bodyScans: createMockBodyScanRepository(db, guard),
    social: createMockSocialRepository(db, guard),
    proposals: createMockProposalRepository(db, guard),
    reports: createMockReportRepository(db, guard),
  };
}
