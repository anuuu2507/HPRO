import type { Goal, QuarterlyUpdate } from "./types";

export function computeProgress(uom: Goal["uom"], target: number, actual: number | null): number {
  if (actual === null || actual === undefined) return 0;
  switch (uom) {
    case "MIN":
      if (target === 0) return 0;
      return Math.min(200, (actual / target) * 100);
    case "MAX":
      if (actual === 0) return 200;
      return Math.min(200, (target / actual) * 100);
    case "TIMELINE":
      // actual: days early (+) or late (-) relative to deadline
      if (actual >= 0) return 100;
      return Math.max(0, 100 + actual * 10);
    case "ZERO":
      return actual === 0 ? 100 : 0;
  }
}

export function goalProgress(goal: Goal): number {
  const completed = goal.updates.filter((u) => u.actualAchievement !== null);
  if (completed.length === 0) return 0;
  const sum = completed.reduce(
    (a, u) => a + computeProgress(goal.uom, u.plannedTarget || goal.targetValue, u.actualAchievement),
    0,
  );
  return sum / completed.length;
}

export function sheetProgress(goals: Goal[]): number {
  if (goals.length === 0) return 0;
  const totalW = goals.reduce((a, g) => a + g.weightage, 0) || 1;
  return goals.reduce((a, g) => a + (goalProgress(g) * g.weightage) / totalW, 0);
}

export function updateLabel(u: QuarterlyUpdate): string {
  if (u.actualAchievement === null) return "Pending";
  return u.status;
}
