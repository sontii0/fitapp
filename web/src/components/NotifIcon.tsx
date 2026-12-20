"use client";

import {
  Apple,
  Bell,
  Check,
  Dumbbell,
  Flame,
  Info,
  Medal,
  Settings2,
  Sparkles,
  TrendingUp,
  Trophy,
  type LucideIcon,
} from "lucide-react";

const MAP: Record<string, LucideIcon> = {
  dumbbell: Dumbbell,
  workout: Dumbbell,
  trophy: Trophy,
  achievement: Trophy,
  sparkles: Sparkles,
  coach: Sparkles,
  trending: TrendingUp,
  progress: TrendingUp,
  medal: Medal,
  check: Check,
  apple: Apple,
  nutrition: Apple,
  info: Info,
  system: Settings2,
  settings: Settings2,
  bell: Bell,
  flame: Flame,
};

export function NotifIcon({ name, size = 20, className }: { name: string; size?: number; className?: string }) {
  const Icon = MAP[name] ?? Bell;
  return <Icon size={size} strokeWidth={1.9} className={className} />;
}
