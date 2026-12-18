/** GA4's default channel groups, in words a business owner uses. */
const CHANNELS: Record<string, string> = {
  "Organic Search": "Google search",
  "Paid Search": "Google Ads",
  "Organic Social": "Social media",
  "Paid Social": "Social media ads",
  Direct: "Typed in or saved link",
  Referral: "Links on other sites",
  "Organic Maps": "Google Maps",
  "Organic Video": "Video (YouTube)",
  Email: "Email",
  Display: "Display ads",
  "Cross-network": "Google Ads (mixed)",
  Unassigned: "Not known",
};

export function channelLabel(channel: string) {
  return CHANNELS[channel] ?? channel;
}

const whole = new Intl.NumberFormat("en-NG");
export function formatCount(value: number) {
  return whole.format(value);
}
