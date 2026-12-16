import type { FormState } from "@/server/run-form-action";

export function FormMessage({ state }: { state: FormState }) {
  return (
    <p
      role="status"
      className={`text-sm font-semibold empty:hidden ${state?.ok ? "text-green" : "text-red-text"}`}
    >
      {state?.message ?? ""}
    </p>
  );
}
