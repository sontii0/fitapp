import ProgressView from "@/components/views/ProgressView";
import { computePRs, getProfile, listAchievements, listBodyLogs, listSessions, listWeights, muscleVolume, weekStreak } from "@/lib/repo";

export const dynamic = "force-dynamic";

export default async function ProgressPage() {
  const profile = await getProfile();
  const [sessions, weights, bodyLogs, achievements] = await Promise.all([listSessions(200), listWeights(), listBodyLogs(), listAchievements()]);
  return (
    <ProgressView
      profile={profile}
      sessions={sessions}
      weights={weights}
      bodyLogs={bodyLogs}
      achievements={achievements}
      prs={computePRs(sessions)}
      muscle={muscleVolume(sessions)}
      streak={weekStreak(sessions)}
    />
  );
}
