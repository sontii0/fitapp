import NotificationsView from "@/components/views/NotificationsView";
import { listNotifications, listSettings } from "@/lib/repo";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const [items, settings] = await Promise.all([listNotifications(), listSettings()]);
  return <NotificationsView initial={items} settings={settings} />;
}
