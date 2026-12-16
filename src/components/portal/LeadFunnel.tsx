import { card } from "./styles";

export function LeadFunnel({
  enquiries,
  followedUp,
  won,
}: {
  enquiries: number;
  followedUp: number;
  won: number;
}) {
  const share = (part: number, whole: number) =>
    whole ? Math.round((part / whole) * 100) : 0;
  const steps = [
    {
      label: "Enquiries",
      count: enquiries,
      note: "all sources",
      colour: "bg-lime",
    },
    {
      label: "Followed up",
      count: followedUp,
      note: `${share(followedUp, enquiries)}% of enquiries`,
      colour: "bg-green",
    },
    {
      label: "Won",
      count: won,
      note: `${share(won, enquiries)}% of enquiries`,
      colour: "bg-green-dark",
    },
  ];
  return (
    <section className={`${card} p-[22px]`}>
      <h2 className="mb-4 text-[19px] font-bold">
        From enquiry to sale · last 30 days
      </h2>
      <ul className="grid grid-cols-3 gap-2.5">
        {steps.map((step) => (
          <li key={step.label} className="min-w-0">
            <div aria-hidden="true" className="flex h-[90px] items-end">
              <div
                className={`w-full rounded-t-[10px] rounded-b-[3px] ${step.colour}`}
                style={{
                  height: `${Math.max(share(step.count, enquiries), 4)}%`,
                }}
              />
            </div>
            <p className="mt-2 font-heading text-[26px] font-bold">
              {step.count}
            </p>
            <p className="text-sm font-semibold">{step.label}</p>
            <p className="text-xs text-muted-foreground">{step.note}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
