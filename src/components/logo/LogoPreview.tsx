import { composeLogo } from "@/lib/logo/compose";
import { composeMark } from "@/lib/logo/compose-mark";
import { logoColors, type Surface } from "@/lib/logo/drawing";
import type { LogoConfig } from "@/lib/logo/config";
import { cn } from "@/lib/utils";

import { DrawingSvg } from "./DrawingSvg";

type Props = {
  config: LogoConfig;
  /** Off only for paid logos and our own team. */
  watermark?: boolean;
};

const labelFor = (config: LogoConfig) => `${config.name || "Your"} logo`;

/** The logo centred on white or on the brand's dark colour. */
export function LogoPreview({
  config,
  surface = "light",
  watermark = true,
  className,
}: Props & { surface?: Surface; className?: string }) {
  return (
    <div
      className={cn("flex items-center justify-center p-4", className)}
      style={{ background: logoColors(config, surface).background }}
    >
      <DrawingSvg
        drawing={composeLogo(config, surface)}
        label={labelFor(config)}
        dark={surface === "dark"}
        watermark={watermark}
        className="h-full max-h-full w-full max-w-full"
      />
    </div>
  );
}

/** The sign over a shop front. */
export function ShopSignPreview({ config, watermark = true }: Props) {
  const { background } = logoColors(config, "dark");
  return (
    <svg
      viewBox="0 0 400 260"
      className="block h-full w-full"
      preserveAspectRatio="xMidYMid slice"
    >
      <rect width="400" height="260" fill="#dfe4d8" />
      <rect y="232" width="400" height="28" fill="#c3cabb" />
      <rect x="24" y="30" width="352" height="202" fill="#f6f7f2" />
      {/* The sign. */}
      <rect x="36" y="40" width="328" height="84" rx="4" fill={background} />
      <DrawingSvg
        drawing={composeLogo(config, "dark")}
        label={`${labelFor(config)} on a shop sign`}
        dark
        watermark={watermark}
        x="48"
        y="46"
        width="304"
        height="72"
      />
      {/* Awning, window and door. */}
      {Array.from({ length: 8 }, (_, i) => (
        <path
          key={i}
          d={`M${36 + i * 41} 124h41v18a20.5 12 0 0 1-41 0Z`}
          fill={i % 2 ? "#ffffff" : background}
        />
      ))}
      <rect x="48" y="166" width="190" height="66" fill="#b9cdd3" />
      <path d="M60 226l44-54h22l-44 54Z" fill="#ffffff" opacity="0.5" />
      <rect x="262" y="158" width="82" height="74" fill="#8da4ab" />
      <rect x="268" y="164" width="70" height="68" fill="#b9cdd3" />
      <circle cx="330" cy="202" r="3" fill="#0f1b14" />
    </svg>
  );
}

/** A social profile on a phone, with the square mark as its picture. */
export function PhonePreview({ config, watermark = true }: Props) {
  const mark = composeMark(config);
  const { background } = logoColors(config, "dark");
  const picture = (x: number, y: number, size: number, label: string) => (
    <svg x={x} y={y} width={size} height={size} viewBox="0 0 200 200">
      <circle cx="100" cy="100" r="100" fill={mark.background} />
      <DrawingSvg
        drawing={mark}
        label={label}
        dark
        watermark={watermark}
        width="200"
        height="200"
        style={{ clipPath: "circle(50%)" }}
      />
    </svg>
  );
  return (
    <svg
      viewBox="0 0 400 260"
      className="block h-full w-full"
      preserveAspectRatio="xMidYMid slice"
    >
      <rect width="400" height="260" fill="#e9ece4" />
      <rect x="118" y="18" width="164" height="290" rx="22" fill="#0f1b14" />
      <rect x="125" y="25" width="150" height="290" rx="16" fill="#ffffff" />
      <rect x="178" y="30" width="44" height="7" rx="3.5" fill="#0f1b14" />
      <rect x="125" y="46" width="150" height="52" fill={background} />
      <DrawingSvg
        drawing={composeLogo(config, "dark")}
        label={`${labelFor(config)} on a phone`}
        dark
        watermark={watermark}
        x="150"
        y="50"
        width="100"
        height="30"
      />
      <circle cx="200" cy="106" r="31" fill="#ffffff" />
      {picture(172, 78, 56, `${config.name} profile picture`)}
      <rect x="160" y="146" width="80" height="8" rx="4" fill="#2c3a32" />
      <rect x="172" y="160" width="56" height="5" rx="2.5" fill="#c9d1c2" />
      <rect x="137" y="174" width="126" height="18" rx="9" fill={background} />
      {Array.from({ length: 6 }, (_, i) => (
        <rect
          key={i}
          x={137 + (i % 3) * 43}
          y={202 + Math.floor(i / 3) * 43}
          width="40"
          height="40"
          rx="4"
          fill="#eef1e9"
        />
      ))}
    </svg>
  );
}

/** Light, dark, shop sign and phone, side by side. */
export function LogoStage({ config, watermark = true }: Props) {
  const tiles = [
    {
      label: "On white",
      view: (
        <LogoPreview config={config} watermark={watermark} className="h-full" />
      ),
    },
    {
      label: "On your colour",
      view: (
        <LogoPreview
          config={config}
          surface="dark"
          watermark={watermark}
          className="h-full"
        />
      ),
    },
    {
      label: "Shop sign",
      view: <ShopSignPreview config={config} watermark={watermark} />,
    },
    {
      label: "Phone",
      view: <PhonePreview config={config} watermark={watermark} />,
    },
  ];
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {tiles.map(({ label, view }) => (
        <figure key={label} className="min-w-0">
          <div className="h-[190px] overflow-hidden rounded-[18px] border border-border">
            {view}
          </div>
          <figcaption className="mt-1 text-center text-xs text-muted-foreground">
            {label}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
