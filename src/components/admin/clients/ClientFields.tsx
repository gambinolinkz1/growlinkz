import { control, field } from "@/components/admin/orders/form-styles";

export type ManagerOption = { id: string; name: string };

/** Shared by "Add client" and "Details". `managers` is null for a MANAGER. */
export function ClientFields({
  managers,
  client,
}: {
  managers: ManagerOption[] | null;
  client?: {
    name: string;
    plan: string | null;
    websiteUrl: string | null;
    manager: ManagerOption | null;
  };
}) {
  return (
    <>
      <label className={field}>
        Business name
        <input
          name="name"
          required
          maxLength={120}
          defaultValue={client?.name}
          className={control}
        />
      </label>
      <label className={field}>
        Plan
        <input
          name="plan"
          required
          maxLength={40}
          list="plans"
          placeholder="e.g. Growth"
          defaultValue={client?.plan ?? ""}
          className={control}
        />
        <datalist id="plans">
          {["Starter", "Growth", "Scale", "Website only", "Ads only"].map(
            (plan) => (
              <option key={plan} value={plan} />
            ),
          )}
        </datalist>
      </label>
      <label className={field}>
        Website (optional)
        <input
          name="websiteUrl"
          inputMode="url"
          maxLength={200}
          placeholder="verityhomes.ng"
          defaultValue={client?.websiteUrl ?? ""}
          className={control}
        />
      </label>
      {managers && (
        <label className={field}>
          Account manager
          <select
            name="managerId"
            defaultValue={client?.manager?.id ?? ""}
            className={control}
          >
            <option value="">Not assigned</option>
            {managers.map((manager) => (
              <option key={manager.id} value={manager.id}>
                {manager.name}
              </option>
            ))}
          </select>
        </label>
      )}
    </>
  );
}
