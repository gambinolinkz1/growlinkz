import type { OrderActionState } from "@/app/_actions/order-admin";

export function ActionMessage({ state }: { state: OrderActionState }) {
  return (
    <p
      role="status"
      className={`text-sm font-semibold empty:hidden ${state?.ok ? "text-green" : "text-red-text"}`}
    >
      {state?.message ?? ""}
    </p>
  );
}
