/** Query string for links between the builder, /start and the order page. */
export function logoQuery(params: Record<string, string | null | undefined>) {
  return new URLSearchParams(
    Object.entries(params).filter(
      (entry): entry is [string, string] => !!entry[1],
    ),
  ).toString();
}

/** A single, sensibly short query value, or null. */
export function idParam(value: string | string[] | undefined) {
  return typeof value === "string" && value.length > 0 && value.length <= 64
    ? value
    : null;
}
