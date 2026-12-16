import { ComingSoon } from "@/components/portal/ComingSoon";
import { openPortalPage } from "@/server/portal-page";

export default async function AdsPage() {
  await openPortalPage("ads");
  return (
    <ComingSoon
      title="Ads"
      intro="What your ads cost and what they bring in."
      heading="Every naira, next to the leads it brought"
      points={[
        {
          title: "Spend and leads",
          body: "What you spent on Meta and Google, and the cost of each lead.",
        },
        {
          title: "Campaigns",
          body: "Which ads are running and which ones work best.",
        },
        {
          title: "What we changed",
          body: "Budget moves and new ads, with the reason for each.",
        },
      ]}
      meanwhile="Your monthly report covers your ads. Your ad accounts stay yours, so you can also look in Meta and Google at any time."
    />
  );
}
