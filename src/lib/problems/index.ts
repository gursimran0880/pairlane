import { ALGORITHMS } from "./algorithms.ts";
import { DEBUGGING } from "./debugging.ts";
import { DESIGN } from "./design.ts";
import { FRONTEND } from "./frontend.ts";
import { PRACTICAL } from "./practical.ts";
import { SQL } from "./sql.ts";
import type { Problem } from "./types.ts";

export * from "./types.ts";

/** The single source of truth. `npm run db:bundle` turns this list into SQL. */
export const PROBLEMS: Problem[] = [...ALGORITHMS, ...DEBUGGING, ...PRACTICAL, ...SQL, ...FRONTEND, ...DESIGN];

export const findProblem = (slug: string) => PROBLEMS.find((p) => p.slug === slug);
