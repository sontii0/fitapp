import type { TabId } from "@/components/nav";

export type PlanExLite = {
  name: string;
  part: string;
  eq: string;
  sets: number;
  reps: string;
  rest: number;
  indirect: string[];
  kind: string;
};

export type PlanDayLite = {
  day: number;
  title: string;
  focus: string;
  exercises: PlanExLite[];
  minutes: number;
};

export type ScreenProps = {
  go: (t: TabId) => void;
  startSession: (d: PlanDayLite) => void;
  openProfile: () => void;
};
