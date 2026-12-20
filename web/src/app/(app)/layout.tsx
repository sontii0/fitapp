import { BottomNav } from "@/components/BottomNav";

export default function AppGroupLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app-column">
      {children}
      <BottomNav />
    </div>
  );
}
