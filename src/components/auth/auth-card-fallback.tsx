export function AuthCardFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex h-[480px] w-full max-w-[400px] items-center justify-center rounded-[20px] border border-border bg-white text-sm text-muted-foreground"
    >
      Loading…
    </div>
  );
}
