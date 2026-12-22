import plannerDataJson from './planner.data.json' with { type: 'json' };
import type { PlannerData } from './planner.types.ts';

// O JSON é validado contra planner.schema.json por `npm run validate`.
export const PLANNER = plannerDataJson as PlannerData;
