import { ComingSoon } from "@/components/portal/ComingSoon";
import { openPortalPage } from "@/server/portal-page";

export default async function ConnectPage() {
  await openPortalPage("connect");
  return (
    <ComingSoon
      title="Connected accounts"
      intro="Link the accounts we work on for you."
      heading="Connect once, see everything here"
      points={[
        {
          title: "Facebook and Instagram",
          body: "Your pages, messages and ad account.",
        },
        {
          title: "Google",
          body: "Analytics, Search Console and Google Ads.",
        },
        {
          title: "WhatsApp Business",
          body: "Enquiries from WhatsApp, next to your other leads.",
        },
      ]}
      meanwhile="Your account manager will ask for partner access. We never ask for your passwords."
    />
  );
}
