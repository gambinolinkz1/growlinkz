export function AuthCardFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex h-[480px] w-full max-w-[400px] items-center justify-center rounded-xl border bg-white text-sm text-muted-foreground shadow-sm"
    >
      Loading…
    </div>
  );
}
