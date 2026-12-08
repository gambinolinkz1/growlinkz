import {
  FieldError,
  fieldClass,
  labelClass,
} from "@/components/start/form-fields";

const FIELDS = [
  {
    id: "name",
    label: "Full name",
    type: "text",
    autoComplete: "name",
    placeholder: "Ada Obi",
  },
  {
    id: "email",
    label: "Email",
    type: "email",
    autoComplete: "email",
    placeholder: "ada@example.com",
  },
  {
    id: "phone",
    label: "Phone (WhatsApp)",
    type: "tel",
    autoComplete: "tel",
    placeholder: "0803 123 4567",
  },
] as const;

export type Contact = Record<(typeof FIELDS)[number]["id"], string>;

export function ContactFields({
  contact,
  errors,
  onChange,
}: {
  contact: Contact;
  errors?: Partial<Record<string, string[]>>;
  onChange: (contact: Contact) => void;
}) {
  return (
    <section className="flex flex-col gap-3 rounded-[18px] border border-border bg-white p-5">
      <div>
        <h2 className="text-[19px] font-bold">Your details</h2>
        <p className="text-sm text-muted-foreground">
          No account needed. We send your receipt and updates here.
        </p>
      </div>
      {FIELDS.map(({ id, label, ...input }) => (
        <div key={id} className="flex flex-col gap-1.5">
          <label htmlFor={`order-${id}`} className={labelClass}>
            {label}
          </label>
          <input
            {...input}
            id={`order-${id}`}
            value={contact[id]}
            maxLength={200}
            onChange={(e) => onChange({ ...contact, [id]: e.target.value })}
            aria-invalid={errors?.[id] ? true : undefined}
            aria-describedby={errors?.[id] ? `order-${id}-error` : undefined}
            className={fieldClass}
          />
          <FieldError id={`order-${id}-error`} errors={errors?.[id]} />
        </div>
      ))}
    </section>
  );
}
