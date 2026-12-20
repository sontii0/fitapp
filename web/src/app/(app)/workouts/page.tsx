import WorkoutsView from "@/components/views/WorkoutsView";
import { buildPlan } from "@/lib/domain/exercises";
import { getProfile, toDomainProfile } from "@/lib/repo";

export const dynamic = "force-dynamic";

export default async function WorkoutsPage() {
  const profile = await getProfile();
  const plan = buildPlan(toDomainProfile(profile));
  return <WorkoutsView profile={profile} plan={plan} />;
}
