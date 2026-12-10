import data from "./data/icons.json";

export type IconNode = [tag: string, attributes: Record<string, string>];
export type LogoIcon = { name: string; tags: string[]; nodes: IconNode[] };

export const LOGO_ICONS = data as unknown as LogoIcon[];

const BY_NAME = new Map(LOGO_ICONS.map((icon) => [icon.name, icon]));

export function getIcon(name: string) {
  return BY_NAME.get(name) ?? null;
}

/** "heart-handshake" → "Heart handshake" */
export function iconLabel(name: string) {
  const words = name.replace(/-\d+$/, "").replaceAll("-", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Icons whose name or tags contain every word typed; all when empty. */
export function searchIcons(query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return LOGO_ICONS.filter((icon) => {
    const text = `${icon.name} ${icon.tags.join(" ")}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
}
