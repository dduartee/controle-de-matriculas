import plannerDataJson from './planner.data.json' with { type: 'json' };
import { newerData } from './latest.ts';
import type { PlannerData } from './planner.types.ts';

// O JSON é validado contra planner.schema.json por `npm run validate`.
const builtIn = plannerDataJson as PlannerData;

export const PLANNER = newerData(builtIn);
