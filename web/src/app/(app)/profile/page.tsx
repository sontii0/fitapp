import ProfileView from "@/components/views/ProfileView";
import { getProfile } from "@/lib/repo";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const profile = await getProfile();
  return <ProfileView profile={profile} />;
}
