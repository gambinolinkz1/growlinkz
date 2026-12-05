export const fieldClass =
  "w-full rounded-xl border border-border-strong bg-white p-3 text-base leading-normal text-ink placeholder:text-muted-foreground aria-invalid:border-red-text";
export const labelClass = "text-sm font-semibold";

export function FieldError({ id, errors }: { id: string; errors?: string[] }) {
  if (!errors?.length) return null;
  return (
    <p id={id} className="text-sm font-semibold text-red-text">
      {errors[0]}
    </p>
  );
}
