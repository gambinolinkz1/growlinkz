/**
 * One small confetti burst around `element`, once per order in this tab.
 * Nothing under prefers-reduced-motion: the library isn't even loaded.
 */
export async function celebrate(element: HTMLElement, orderId: string) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  try {
    const key = `celebrated:${orderId}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");

    const { default: confetti } = await import("canvas-confetti");
    if (!element.isConnected) return;
    const box = element.getBoundingClientRect();
    await confetti({
      particleCount: 36,
      spread: 80,
      startVelocity: 20,
      gravity: 0.8,
      scalar: 0.7,
      ticks: 60, // about a second
      colors: ["#1e7a3a", "#135c2a", "#a7e08a"],
      origin: {
        x: (box.left + box.width / 2) / window.innerWidth,
        y: (box.top + box.height / 2) / window.innerHeight,
      },
      disableForReducedMotion: true,
    });
  } catch {
    // Decoration only: storage or the download may be blocked.
  }
}
