/**
 * The live site. Production always uses it, whatever the environment says;
 * next.config.ts redirects the other addresses here.
 */
export const SITE_HOST = "www.growlinkz.com";
export const SITE_ORIGIN = `https://${SITE_HOST}`;

/** Where replies to our emails go. */
export const CONTACT_EMAIL = "hello@growlinkz.com";

/**
 * Old addresses of the live site, sent to SITE_HOST for good. Preview
 * addresses (growlinkz-…vercel.app) are not here, so previews keep working.
 */
export const OLD_HOSTS = ["growlinkz.com", "growlinkz.vercel.app"] as const;
