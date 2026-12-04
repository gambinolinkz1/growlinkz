import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const inputClass =
  "h-auto rounded-xl border-0 bg-white px-4 py-3.5 text-base leading-normal text-ink placeholder:text-muted-foreground focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:text-base";

export function AuditForm() {
  return (
    <form className="flex flex-col gap-2.5">
      <Label htmlFor="audit-business" className="text-sm font-semibold">
        Business name or Instagram handle
      </Label>
      <Input
        id="audit-business"
        name="business"
        placeholder="@yourbusiness"
        autoComplete="organization"
        className={inputClass}
      />
      <Label htmlFor="audit-whatsapp" className="text-sm font-semibold">
        WhatsApp number
      </Label>
      <Input
        id="audit-whatsapp"
        name="whatsapp"
        type="tel"
        placeholder="+234"
        autoComplete="tel"
        className={inputClass}
      />
      <button
        type="button"
        className="mt-1.5 min-h-11 cursor-pointer rounded-full bg-ink p-[15px] text-base leading-normal font-semibold text-white hover:bg-ink-2 focus-visible:outline-white"
      >
        Request my audit
      </button>
    </form>
  );
}
