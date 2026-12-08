/** Each page renders its own SetupHeader with the current step. */
export default function StartLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="min-h-dvh bg-bg text-ink">{children}</div>;
}
