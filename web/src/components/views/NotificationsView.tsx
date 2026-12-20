"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Apple,
  Bell,
  BellOff,
  CheckCheck,
  Dumbbell,
  Settings2,
  Sparkles,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { deleteNotifAction, markAllReadAction, markReadAction, saveSettingsAction } from "@/app/actions";
import { NotifIcon } from "@/components/NotifIcon";
import { IconButton, Sheet, Toggle, itemVariants } from "@/components/primitives";
import { useToast } from "@/components/providers";
import type { NotifDTO, NotifSettingsDTO } from "@/lib/types";
import { cn, relTime } from "@/lib/utils";

const FILTERS = [
  { key: "all", label: "Все", Icon: Bell },
  { key: "workout", label: "Тренировки", Icon: Dumbbell },
  { key: "nutrition", label: "Питание", Icon: Apple },
  { key: "progress", label: "Прогресс", Icon: TrendingUp },
  { key: "coach", label: "AI", Icon: Sparkles },
  { key: "system", label: "Система", Icon: Settings2 },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

export default function NotificationsView({ initial, settings: initialSettings }: { initial: NotifDTO[]; settings: NotifSettingsDTO }) {
  const router = useRouter();
  const { toast } = useToast();
  const [notifs, setNotifs] = useState<NotifDTO[]>(initial);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, setSettings] = useState<NotifSettingsDTO>(initialSettings);
  const [todayKey, setTodayKey] = useState("");

  useEffect(() => {
    setTodayKey(new Date().toDateString());
  }, []);

  const unread = notifs.filter((n) => !n.isRead).length;

  const groups = useMemo(() => {
    const match = (n: NotifDTO) => {
      if (filter === "all") return true;
      if (filter === "progress") return n.category === "progress" || n.category === "achievement";
      return n.category === filter;
    };
    const filtered = notifs.filter(match);
    // Until mounted (and on the server) render one stable group to avoid TZ hydration mismatch.
    if (!todayKey) return [{ label: "Все", items: filtered }];
    const today: NotifDTO[] = [];
    const earlier: NotifDTO[] = [];
    for (const n of filtered) (new Date(n.createdAt).toDateString() === todayKey ? today : earlier).push(n);
    return [
      { label: "Сегодня", items: today },
      { label: "Ранее", items: earlier },
    ].filter((g) => g.items.length > 0);
  }, [notifs, filter, todayKey]);

  const open = (n: NotifDTO) => {
    if (!n.isRead) {
      setNotifs((list) => list.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)));
      markReadAction(n.id).catch(() => {});
    }
    if (n.route) router.push(n.route);
  };

  const remove = (id: number) => {
    setNotifs((list) => list.filter((x) => x.id !== id));
    deleteNotifAction(id).catch(() => {});
  };

  const markAll = () => {
    setNotifs((list) => list.map((x) => ({ ...x, isRead: true })));
    markAllReadAction().catch(() => {});
    toast("Все уведомления прочитаны");
  };

  const toggleSetting = (key: keyof NotifSettingsDTO, value: boolean) => {
    setSettings((s) => ({ ...s, [key]: value }));
    saveSettingsAction({ [key]: value } as Partial<NotifSettingsDTO>).catch(() => {});
  };

  return (
    <div className="screen">
      <header className="mb-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <span className="label-caps">Центр событий</span>
          <div className="flex shrink-0 gap-2">
            <IconButton label="Отметить все прочитанными" onClick={markAll}>
              <CheckCheck size={19} />
            </IconButton>
            <IconButton label="Настройки уведомлений" onClick={() => setSettingsOpen(true)}>
              <Settings2 size={19} />
            </IconButton>
          </div>
        </div>
        <motion.h1 className="display-lg" initial={{ opacity: 0, y: 22, filter: "blur(8px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}>
          Уведомления
        </motion.h1>
        <motion.p className="num mt-2 text-[15px] text-mist" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          {unread > 0 ? `${unread} непрочитанных` : "Вы всё прочитали"} · {notifs.length} всего
        </motion.p>
      </header>

      {/* Categories */}
      <div className="no-scrollbar -mx-1 mb-5 flex gap-2 overflow-x-auto px-1 pb-1">
        {FILTERS.map(({ key, label, Icon }) => {
          const active = filter === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={cn(
                "relative flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] font-medium transition-colors duration-300",
                active ? "border-bone text-ink" : "border-white/11 bg-white/[0.04] text-silver hover:border-white/25"
              )}
            >
              {active && <motion.span layoutId="notif-filter-pill" className="absolute inset-0 rounded-full bg-gradient-to-b from-white to-[#d4d4cf]" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <Icon size={14.5} className="relative z-10" />
              <span className="relative z-10">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Groups */}
      {groups.length === 0 ? (
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="glass flex flex-col items-center gap-3 p-12 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-faint">
            <BellOff size={28} />
          </span>
          <p className="text-[16px] font-medium">Здесь пусто</p>
          <p className="max-w-[30ch] text-[13px] text-faint">В этой категории пока нет уведомлений. Тренировки, питание и прогресс создадут их автоматически.</p>
        </motion.div>
      ) : (
        <div className="flex flex-col gap-5">
          {groups.map((g) => (
            <section key={g.label}>
              <p className="label-caps mb-2.5 px-1">{g.label}</p>
              <motion.div layout className="flex flex-col gap-2.5">
                <AnimatePresence initial={false} mode="popLayout">
                  {g.items.map((n) => (
                    <motion.div
                      layout
                      key={n.id}
                      variants={itemVariants}
                      initial="hidden"
                      animate="show"
                      exit={{ opacity: 0, x: 70, scale: 0.95, transition: { duration: 0.24, ease: [0.4, 0, 1, 1] } }}
                      className={cn("glass flex items-stretch gap-1 overflow-hidden p-2", !n.isRead && "border-white/[0.17]")}
                    >
                      <button type="button" onClick={() => open(n)} className="flex min-w-0 flex-1 items-start gap-3 rounded-2xl p-2 text-left transition-colors hover:bg-white/[0.04]">
                        <span className={cn("relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl border", n.isRead ? "border-white/[0.07] bg-white/[0.03] text-mist" : "border-white/15 bg-white/[0.09] text-bone")}>
                          <NotifIcon name={n.icon} size={20} />
                          {!n.isRead && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#0c0c0e] bg-bone" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={cn("block truncate text-[14.5px] leading-snug", n.isRead ? "font-medium text-silver" : "font-semibold text-bone")}>{n.title}</span>
                          <span className={cn("mt-0.5 line-clamp-2 block text-[12.5px] leading-snug", n.isRead ? "text-faint" : "text-mist")}>{n.body}</span>
                          <span className="num mt-1 block text-[11px] text-faint">{relTime(n.createdAt)}</span>
                        </span>
                      </button>
                      <div className="flex flex-col items-center justify-between py-1 pr-1">
                        {!n.isRead ? <span className="h-2 w-2 rounded-full bg-bone shadow-glow" /> : <span className="h-2 w-2" />}
                        <button type="button" onClick={() => remove(n.id)} aria-label="Удалить уведомление" className="grid h-9 w-9 place-items-center rounded-xl text-faint transition-colors hover:bg-[#e58a8a]/10 hover:text-[#e79a9a]">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </motion.div>
            </section>
          ))}
        </div>
      )}

      {/* Category settings */}
      <Sheet open={settingsOpen} onClose={() => setSettingsOpen(false)} title="Настройки уведомлений">
        <div className="flex flex-col">
          {([
            ["workouts", "Тренировки", "Напоминания о сессиях и плане", Dumbbell],
            ["nutrition", "Питание", "Приёмы пищи и дневная норма", Apple],
            ["progress", "Прогресс", "Рекорды, объём и достижения", TrendingUp],
            ["coach", "AI-тренер", "Заметки и рекомендации тренера", Sparkles],
            ["system", "Системные", "Важные сообщения FitApp", Settings2],
          ] as const).map(([key, title, sub, Icon]) => (
            <div key={key} className="flex items-center gap-3 border-b border-white/[0.07] py-3.5 last:border-0">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-white/10 bg-white/[0.04] text-silver">
                <Icon size={19} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[14.5px] font-medium">{title}</p>
                <p className="text-[12px] leading-snug text-faint">{sub}</p>
              </div>
              <Toggle checked={settings[key]} onChange={(v) => toggleSetting(key, v)} />
            </div>
          ))}
          <p className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 text-[11.5px] leading-relaxed text-faint">
            Архитектура готова для будущих push: категории, хранение и настройки уже на сервере. Подключите Expo Notifications и защищённую серверную отправку по токенам устройств — локальные события не выдаются за серверные push.
          </p>
        </div>
      </Sheet>
    </div>
  );
}
