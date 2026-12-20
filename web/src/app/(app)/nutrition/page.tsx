import NutritionView from "@/components/views/NutritionView";
import { FOOD_CATALOG, calcTargets } from "@/lib/domain/nutrition";
import { getProfile, listFood } from "@/lib/repo";

export const dynamic = "force-dynamic";

export default async function NutritionPage() {
  const profile = await getProfile();
  const entries = await listFood();
  const target = calcTargets(profile);
  return <NutritionView profile={profile} target={target} initialEntries={entries} catalog={FOOD_CATALOG} />;
}
