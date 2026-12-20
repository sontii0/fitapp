"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Apple, Bell, CheckCheck, Dumbbell, Settings2, Sparkles, Trash2, TrendingUp } from "lucide-react";
import { useMemo, useState } from "react";
import { Head, SectionLabel } from "@/components/head";
import { Card, Ouroboros, Press, Skeleton, Toggle } from "@/components/ui";
import { SNAP, SPRING } from "@/lib/motion";
import { useApp, type Notif } from "@/lib/store";
import type { TabId } from "@/components/nav";
import type { ScreenProps } from "./types";

const CATS: { id: string; label: string; Icon: typeof Dumbbell }[] = [
  { id: "training", label: "Тренировки", Icon: Dumbbell },
  { id: "nutrition", label: "Питание", Icon: Apple },
  { id: "progress", label: "Прогресс", Icon: TrendingUp },
  { id: "coach", label: "AI-тренер", Icon: Sparkles },
  { id: "system", label: "Системные", Icon: Bell },
];

const HREF_TAB: Record<string, TabId> = {
  "/": "home",
  "/workouts": "workouts",
  "/nutrition": "nutrition",
  "/progress": "progress",
  "/coach": "coach",
};

const timeAgo = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "только что";
  if (m < 60) return `${m} мин назад`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} ч назад`;
  const d = Math.floor(h / 24);
  if (d === 1) return "вчера";
  if (d < 7) return `${d} дн. назад`;
  return new Date(iso).toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
};

const startOfDay = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();

export function NotificationsScreen({ go }: ScreenProps) {
  const { notifications, prefs, unread, loading, markRead, markAllRead, removeNotif, togglePref } = useApp();
  const [filter, setFilter] = useState<string | null>(null);
  const [settings, setSettings] = useState(false);

  const list = useMemo(
    () => (filter ? notifications.filter((n) => n.category === filter) : notifications),
    [notifications, filter],
  );
  const today = list.filter((n) => startOfDay(n.createdAt));
  const earlier = list.filter((n) => !startOfDay(n.createdAt));

  if (loading) {
    return (
      <div className="flex flex-col gap-3 px-5 pt-14">
        <div className="skeleton h-10 w-56 rounded-xl" />
        <div className="skeleton h-9 w-full rounded-full" />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton h-24 w-full rounded-[22px]" />
        ))}
      </div>
    );
  }

  return (
    <div className="pb-4">
      <Head
        title="Уведомления"
        sub={unread ? `Непрочитанных: ${unread}` : "Все прочитаны"}
        right={
          <div className="flex gap-2">
            <Press
              onClick={() => setSettings((s) => !s)}
              title="Настройки уведомлений"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.04]"
            >
              <motion.span animate={{ rotate: settings ? 90 : 0 }} transition={SNAP}>
                <Settings2 size={16} strokeWidth={1.6} className="text-steel" />
              </motion.span>
            </Press>
          </div>
        }
      />

      <div className="mt-4 flex items-center justify-between px-5">
        <div className="flex items-baseline gap-2">
          <motion.span
            key={unread}
            initial={{ y: 8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={SNAP}
            className="text-[30px] leading-none font-light text-bone tnum"
          >
            {unread}
          </motion.span>
          <span className="text-[12px] text-ash">непрочитанных</span>
        </div>
        <Press
          onClick={() => markAllRead()}
          disabled={unread === 0}
          className="flex items-center gap-1.5 rounded-full border border-white/10 px-3.5 py-2 text-[12.5px] text-silver disabled:opacity-40"
        >
          <CheckCheck size={14} /> Прочитать всё
        </Press>
      </div>

      {/* Настройки категорий */}
      <AnimatePresence initial={false}>
        {settings && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={SPRING}
            className="overflow-hidden px-5"
          >
            <Card className="mt-4 p-5">
              <SectionLabel>Категории</SectionLabel>
              <div className="space-y-3.5">
                {CATS.map((c) => (
                  <div key={c.id} className="flex items-center gap-3">
                    <c.Icon size={15} className={prefs[c.id] !== false ? "text-steel" : "text-ash"} />
                    <span className="flex-1 text-[14px] text-bone">{c.label}</span>
                    <Toggle on={prefs[c.id] !== false} onChange={(v) => togglePref(c.id, v)} />
                  </div>
                ))}
              </div>
              <p className="mt-4 text-[11.5px] leading-relaxed text-ash">
                Выключенные категории не показываются в ленте. Push-уведомления будут использовать те же настройки.
              </p>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="no-bar mt-4 flex flex-nowrap items-center gap-2 overflow-x-auto px-5 py-1">
        <Press onClick={() => setFilter(null)} className="shrink-0">
          <span
            className={`inline-flex items-center whitespace-nowrap rounded-full border px-3.5 py-2 text-[13px] ${
              !filter ? "border-bone bg-bone font-medium text-ink" : "border-white/10 text-silver"
            }`}
          >
            Все
          </span>
        </Press>
        {CATS.map((c) => {
          const count = notifications.filter((n) => n.category === c.id && !n.read).length;
          const on = filter === c.id;
          return (
            <Press key={c.id} onClick={() => setFilter(on ? null : c.id)} className="shrink-0">
              <span
                className={`relative inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-2 text-[13px] ${
                  on ? "border-bone bg-bone font-medium text-ink" : "border-white/10 text-silver"
                }`}
              >
                <span>{c.label}</span>
                {count > 0 && !on && (
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-bone" />
                )}
              </span>
            </Press>
          );
        })}
      </div>

      <div className="mt-5 px-5">
        {list.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SPRING}
            className="flex flex-col items-center gap-3 rounded-[26px] border border-dashed border-white/10 px-6 py-12 text-center"
          >
            <Ouroboros size={30} color="#5C5F63" spin />
            <p className="text-[14px] text-silver">Здесь пока пусто</p>
            <p className="text-[12px] text-ash">Тренировки, прогресс и тренер пришлют сообщения по делу.</p>
          </motion.div>
        )}

        {today.length > 0 && (
          <>
            <SectionLabel>Сегодня</SectionLabel>
            <div className="mb-5 flex flex-col gap-2.5">
              <AnimatePresence initial={false}>
                {today.map((n) => (
                  <Row key={n.id} n={n} onOpen={markRead} onDelete={removeNotif} go={go} />
                ))}
              </AnimatePresence>
            </div>
          </>
        )}

        {earlier.length > 0 && (
          <>
            <SectionLabel>Ранее</SectionLabel>
            <div className="flex flex-col gap-2.5">
              <AnimatePresence initial={false}>
                {earlier.map((n) => (
                  <Row key={n.id} n={n} onOpen={markRead} onDelete={removeNotif} go={go} />
                ))}
              </AnimatePresence>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Row({
  n,
  onOpen,
  onDelete,
  go,
}: {
  n: Notif;
  onOpen: (id: number) => void;
  onDelete: (id: number) => void;
  go: (t: TabId) => void;
}) {
  const { prefs } = useApp();
  if (prefs[n.category] === false) return null;
  const cat = CATS.find((c) => c.id === n.category) ?? CATS[4];
  const open = () => {
    onOpen(n.id);
    setTimeout(() => go(HREF_TAB[n.href] ?? "home"), 260);
  };
  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 14, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: -32, scale: 0.97 }}
      transition={SNAP}
      className="overflow-hidden"
    >
      <div
        className={`relative flex gap-3 rounded-[22px] border px-4 py-4 transition-colors duration-500 ${
          n.read ? "border-white/[0.06] bg-white/[0.018]" : "border-white/[0.13] bg-white/[0.055]"
        }`}
      >
        {!n.read && (
          <motion.span
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={SNAP}
            className="absolute left-0 top-4 bottom-4 w-[2px] rounded-full bg-bone"
          />
        )}
        <button onClick={open} className="flex min-w-0 flex-1 items-start gap-3 text-left">
          <span
            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${
              n.read ? "border-white/8 text-ash" : "border-white/16 text-bone"
            }`}
          >
            <cat.Icon size={15} strokeWidth={1.6} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2">
              <span className={`truncate text-[14.5px] ${n.read ? "text-silver" : "text-bone"}`}>{n.title}</span>
              {!n.read && (
                <motion.span
                  animate={{ opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 2.4, repeat: Infinity }}
                  className="h-1.5 w-1.5 shrink-0 rounded-full bg-bone"
                />
              )}
            </span>
            <span className="mt-1 block text-[12.5px] leading-relaxed text-ash">{n.body}</span>
            <span className="mt-1.5 block text-[11px] uppercase tracking-[0.14em] text-ash">
              {cat.label} · {timeAgo(n.createdAt)}
            </span>
          </span>
        </button>
        <Press
          onClick={() => onDelete(n.id)}
          title="Удалить"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/8"
        >
          <Trash2 size={13} className="text-ash" />
        </Press>
      </div>
    </motion.div>
  );
}

export { Skeleton };
