import type { ReactNode } from "react";

/** The dark "what next" bar under the editor. */
export function ActionBar({
  title,
  text,
  message,
  children,
}: {
  title: string;
  text: ReactNode;
  message: string | null;
  children: ReactNode;
}) {
  return (
    <div
      data-surface="dark"
      className="flex flex-col gap-3 rounded-[18px] bg-ink px-[22px] py-[18px] text-on-dark"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-[1_1_280px]">
          <h3 className="font-bold break-words text-white">{title}</h3>
          <p className="text-sm">{text}</p>
        </div>
        <div className="flex flex-wrap gap-2">{children}</div>
      </div>
      <p
        role="alert"
        className="rounded-xl bg-red-soft px-3.5 py-2.5 text-sm font-semibold text-red-text empty:hidden"
      >
        {message}
      </p>
    </div>
  );
}

export const limeButton =
  "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full bg-lime px-[18px] py-3 font-bold text-ink no-underline hover:bg-green-soft disabled:cursor-not-allowed disabled:opacity-70";

/** One line for every place that sells the logo. */
export const LOGO_KIT =
  "SVG and PNG files for light and dark backgrounds, a website icon and a profile picture. The watermark goes once you’ve paid.";
