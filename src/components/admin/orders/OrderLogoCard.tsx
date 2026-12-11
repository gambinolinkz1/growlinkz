import Link from "next/link";

import { FileList } from "@/components/logo/FileList";
import { LogoFonts } from "@/components/logo/LogoFonts";
import { LogoPreview } from "@/components/logo/LogoPreview";
import { LOGO_FILES } from "@/lib/logo/files";
import type { OrderLogo } from "@/server/services/logo-admin";

import { Card } from "./Card";

const STATUS = {
  DRAFT: "Waiting for its files.",
  PAID: "Waiting for its files.",
  DELIVERED: "Delivered.",
};

export function OrderLogoCard({ order }: { order: OrderLogo }) {
  const { design } = order;
  const base = `/admin/orders/${order.id}/logo`;
  return (
    <Card
      title="Logo"
      action={
        <Link
          href={base}
          className="inline-flex min-h-11 items-center text-sm font-semibold text-green hover:text-green-dark"
        >
          Open the logo editor
        </Link>
      }
    >
      <p className="text-sm text-muted-foreground">
        {design
          ? `Version ${design.version}. ${STATUS[design.status]}`
          : "The customer hasn’t chosen a logo yet."}
      </p>
      {design?.config && (
        <>
          <LogoFonts />
          <LogoPreview
            config={design.config}
            watermark={false}
            className="my-3 h-[150px] rounded-[14px] border border-border"
          />
        </>
      )}
      {design?.status === "DELIVERED" && (
        <FileList files={LOGO_FILES} basePath={base} />
      )}
    </Card>
  );
}
