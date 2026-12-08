import { SetupHeader } from "@/components/start/SetupHeader";

export default function StartLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-bg text-ink">
      <SetupHeader current={1} />
      {children}
    </div>
  );
}
