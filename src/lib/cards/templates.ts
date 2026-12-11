import { getCardSize, type CardConfig, type CardTemplateId } from "./config";
import { cardColors, qrItems, type Box, type QrDrawing } from "./layout";
import type { Template } from "./template-parts";
import { DARK_TEMPLATES } from "./templates-dark";
import { LIGHT_TEMPLATES } from "./templates-light";

const TEMPLATES: Record<CardTemplateId, Template> = {
  ...DARK_TEMPLATES,
  ...LIGHT_TEMPLATES,
};

/**
 * Both sides of a card, in tenths of a millimetre, measured from the cut
 * line. Backgrounds run 3 mm past it. `code` is null until the server has
 * made the QR code; its white plate is kept free meanwhile.
 */
export function composeCard(config: CardConfig, code: QrDrawing | null) {
  const { width: W, height: H } = getCardSize(config.size);
  const draw = (side: "front" | "back") =>
    config.qr?.side === side
      ? (box: Box, color: string) => qrItems(config, code, box, color)
      : null;
  const [front, back] = TEMPLATES[config.template]({
    config,
    W,
    H,
    colors: cardColors(config),
    front: draw("front"),
    back: draw("back"),
  });
  return {
    front: { width: W, height: H, items: front },
    back: { width: W, height: H, items: back },
  };
}
