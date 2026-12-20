import { SessionExercise } from './sessions';

export function qualifiesForLoadSuggestion(exercise: SessionExercise): boolean {
  if (!exercise.techniqueConfirmed || !Number.isInteger(exercise.prescribedSets) || exercise.prescribedSets < 1) return false;
  const range = exercise.targetReps.match(/(\d+)\s*[–-]\s*(\d+)/);
  if (!range) return false;
  const upper = Number(range[2]);
  const workingSets = exercise.sets.slice(0, exercise.prescribedSets);
  return workingSets.length === exercise.prescribedSets && workingSets.every((set) => {
    const reps = Number(set.reps);
    const weight = Number(set.weightKg);
    return set.done && Number.isFinite(reps) && reps >= upper && Number.isFinite(weight) && weight > 0;
  });
}
