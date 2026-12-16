import { ComingSoon } from "@/components/portal/ComingSoon";
import { openPortalPage } from "@/server/portal-page";

export default async function ContentPage() {
  await openPortalPage("content");
  return (
    <ComingSoon
      title="Content & approvals"
      intro="See what we’re posting, before it goes out."
      heading="Approve posts from here"
      points={[
        {
          title: "Calendar",
          body: "Every post and reel planned for the month, by day.",
        },
        {
          title: "Approve or ask for a change",
          body: "One tap on each post. Nothing goes out that you haven’t seen.",
        },
        {
          title: "What’s been posted",
          body: "Links to everything that’s live on your pages.",
        },
      ]}
      meanwhile="Your account manager sends posts for approval on WhatsApp."
    />
  );
}
