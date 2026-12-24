import * as z from "zod";

/** A domain name whose last label is alphabetic or, for internationalized domains, Punycode */
const DOMAIN =
	/^(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)+(?:[a-z]{2,63}|xn--[a-z\d-]{1,59})$/i;

/** Schema representing HTTP or HTTPS web URL */
export const WebURL = z.url({
	protocol: /^https?$/,
	hostname: DOMAIN,
	message: "Not a valid web URL",
});

/** Checks if valid web URL (http or https) */
export function isWebURL(url: string): boolean {
	return WebURL.safeParse(url).success;
}

/** Undo the second layer of percent-encoding in links shared from older versions of the site */
export function decodeSharedURL(url: string): string {
	if (!/^https?%3A/i.test(url)) return url;
	try {
		return decodeURIComponent(url);
	} catch {
		return url;
	}
}

const EXTENSION = /[^/]\.([a-z\d]+)$/i;

/** Get a URL's lower-case file extension from its path, or from a query ending in one (e.g. `/abc?.jpg`) */
export function getUrlExtension(url: string): string | undefined {
	if (!URL.canParse(url)) return undefined;
	const { pathname, search } = new URL(url);
	const match = EXTENSION.exec(pathname) ?? EXTENSION.exec(search);
	return match?.[1].toLowerCase();
}
