import TrainView from "@/components/views/TrainView";
import { buildPlan } from "@/lib/domain/exercises";
import { getProfile, toDomainProfile } from "@/lib/repo";

export const dynamic = "force-dynamic";

export default async function TrainPage({ params }: { params: Promise<{ slot: string }> }) {
  const { slot: raw } = await params;
  const slot = Math.max(0, parseInt(raw, 10) || 0);
  const profile = await getProfile();
  const plan = buildPlan(toDomainProfile(profile));
  const day = plan.days[Math.min(slot, plan.days.length - 1)] ?? plan.days[0];
  const restMap: Record<string, number> = {};
  for (const e of day.exercises) restMap[e.name] = e.rest;

  return <TrainView slot={slot} restMap={restMap} focus={day.focus} dayTitle={day.title} minutes={day.minutes} />;
}
