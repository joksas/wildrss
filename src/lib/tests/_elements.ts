import type { TestKey } from "./_index";

export type ElementSpecification = {
	/** Parents the specification allows, each with the test that validates the element there; the first is its home */
	parents: Record<string, TestKey>;
	attributes: readonly string[];
};

/**
 * Elements of RSS 2.0 (rssboard.org/rss-specification), the Apple Podcasts namespace (current and 2015 guides)
 * and the podcast namespace (github.com/Podcastindex-org/podcast-namespace/tree/main/docs/tags)
 */
export const ELEMENTS = {
	// RSS
	rss: { parents: {}, attributes: ["version"] },
	channel: { parents: { rss: "rss" }, attributes: [] },
	item: { parents: { channel: "rss" }, attributes: [] },
	title: {
		parents: {
			channel: "title",
			item: "title",
			"podcast:liveItem": "title",
			image: "image",
			textInput: "other-rss",
		},
		attributes: [],
	},
	link: {
		parents: {
			channel: "link",
			item: "link",
			image: "image",
			textInput: "other-rss",
		},
		attributes: [],
	},
	description: {
		parents: {
			channel: "description",
			item: "description",
			image: "image",
			textInput: "other-rss",
		},
		attributes: [],
	},
	language: { parents: { channel: "language" }, attributes: [] },
	copyright: { parents: { channel: "other-rss" }, attributes: [] },
	managingEditor: { parents: { channel: "other-rss" }, attributes: [] },
	webMaster: { parents: { channel: "other-rss" }, attributes: [] },
	pubDate: { parents: { item: "pubDate", channel: "pubDate" }, attributes: [] },
	lastBuildDate: { parents: { channel: "lastBuildDate" }, attributes: [] },
	category: {
		parents: { channel: "other-rss", item: "other-rss" },
		attributes: ["domain"],
	},
	generator: { parents: { channel: "other-rss" }, attributes: [] },
	docs: { parents: { channel: "other-rss" }, attributes: [] },
	cloud: {
		parents: { channel: "other-rss" },
		attributes: ["domain", "port", "path", "registerProcedure", "protocol"],
	},
	ttl: { parents: { channel: "other-rss" }, attributes: [] },
	image: { parents: { channel: "image" }, attributes: [] },
	url: { parents: { image: "image" }, attributes: [] },
	width: { parents: { image: "image" }, attributes: [] },
	height: { parents: { image: "image" }, attributes: [] },
	rating: { parents: { channel: "other-rss" }, attributes: [] },
	textInput: { parents: { channel: "other-rss" }, attributes: [] },
	name: { parents: { textInput: "other-rss" }, attributes: [] },
	skipHours: { parents: { channel: "other-rss" }, attributes: [] },
	hour: { parents: { skipHours: "other-rss" }, attributes: [] },
	skipDays: { parents: { channel: "other-rss" }, attributes: [] },
	day: { parents: { skipDays: "other-rss" }, attributes: [] },
	author: { parents: { item: "other-rss" }, attributes: [] },
	comments: { parents: { item: "other-rss" }, attributes: [] },
	enclosure: {
		parents: { item: "enclosure", "podcast:liveItem": "enclosure" },
		attributes: ["url", "length", "type"],
	},
	guid: {
		parents: { item: "guid", "podcast:liveItem": "guid" },
		attributes: ["isPermaLink"],
	},
	source: { parents: { item: "other-rss" }, attributes: ["url"] },

	// Apple Podcasts
	"itunes:title": {
		parents: { channel: "itunes:title", item: "itunes:title" },
		attributes: [],
	},
	"itunes:image": {
		parents: { channel: "itunes:image", item: "itunes:image" },
		attributes: ["href"],
	},
	"itunes:category": {
		parents: {
			channel: "itunes:category",
			"itunes:category": "itunes:category",
		},
		attributes: ["text"],
	},
	"itunes:explicit": {
		parents: { channel: "explicit", item: "explicit" },
		attributes: [],
	},
	"itunes:author": {
		parents: { channel: "itunes:author", item: "itunes:author" },
		attributes: [],
	},
	"itunes:type": { parents: { channel: "itunes:type" }, attributes: [] },
	"itunes:new-feed-url": {
		parents: { channel: "itunes:new-feed-url" },
		attributes: [],
	},
	"itunes:block": {
		parents: { channel: "itunes:block", item: "itunes:block" },
		attributes: [],
	},
	"itunes:complete": {
		parents: { channel: "itunes:complete" },
		attributes: [],
	},
	"itunes:applepodcastsverify": {
		parents: { channel: "itunes:applepodcastsverify" },
		attributes: [],
	},
	"itunes:duration": {
		parents: { item: "itunes:duration", "podcast:liveItem": "itunes:duration" },
		attributes: [],
	},
	"itunes:episode": { parents: { item: "itunes:episode" }, attributes: [] },
	"itunes:season": { parents: { item: "itunes:season" }, attributes: [] },
	"itunes:episodeType": {
		parents: { item: "itunes:episodeType" },
		attributes: [],
	},
	"itunes:owner": { parents: { channel: "itunes:owner" }, attributes: [] },
	"itunes:name": {
		parents: { "itunes:owner": "itunes:owner" },
		attributes: [],
	},
	"itunes:email": {
		parents: { "itunes:owner": "itunes:owner" },
		attributes: [],
	},
	"itunes:summary": {
		parents: { channel: "itunes:outdated", item: "itunes:outdated" },
		attributes: [],
	},
	"itunes:subtitle": {
		parents: { channel: "itunes:outdated", item: "itunes:outdated" },
		attributes: [],
	},
	"itunes:keywords": {
		parents: { channel: "itunes:outdated", item: "itunes:outdated" },
		attributes: [],
	},
	"itunes:isClosedCaptioned": {
		parents: { item: "itunes:outdated" },
		attributes: [],
	},
	"itunes:order": { parents: { item: "itunes:outdated" }, attributes: [] },

	// Podcast namespace
	"podcast:alternateEnclosure": {
		parents: { item: "podcast:alternateEnclosure" },
		attributes: [
			"type",
			"length",
			"bitrate",
			"height",
			"lang",
			"title",
			"rel",
			"codecs",
			"default",
		],
	},
	"podcast:block": {
		parents: { channel: "podcast:block" },
		attributes: ["id"],
	},
	"podcast:chapters": {
		parents: {
			item: "podcast:chapters",
			"podcast:liveItem": "podcast:chapters",
		},
		attributes: ["url", "type"],
	},
	"podcast:chat": {
		parents: {
			channel: "podcast:chat",
			item: "podcast:chat",
			"podcast:liveItem": "podcast:chat",
		},
		attributes: ["server", "protocol", "accountId", "space"],
	},
	"podcast:contentLink": {
		parents: {
			item: "podcast:contentLink",
			"podcast:liveItem": "podcast:contentLink",
		},
		attributes: ["href"],
	},
	"podcast:episode": {
		parents: { item: "podcast:episode" },
		attributes: ["display"],
	},
	"podcast:funding": {
		parents: {
			channel: "podcast:funding",
			item: "podcast:funding",
			"podcast:liveItem": "podcast:funding",
		},
		attributes: ["url"],
	},
	"podcast:guid": { parents: { channel: "podcast:guid" }, attributes: [] },
	"podcast:image": {
		parents: {
			channel: "podcast:image",
			item: "podcast:image",
			"podcast:liveItem": "podcast:image",
		},
		attributes: [
			"href",
			"alt",
			"aspect-ratio",
			"width",
			"height",
			"type",
			"purpose",
		],
	},
	"podcast:images": {
		parents: { channel: "podcast:image", item: "podcast:image" },
		attributes: ["srcset"],
	},
	"podcast:integrity": {
		parents: { "podcast:alternateEnclosure": "podcast:alternateEnclosure" },
		attributes: ["type", "value"],
	},
	"podcast:license": {
		parents: { channel: "podcast:license", item: "podcast:license" },
		attributes: ["url"],
	},
	"podcast:liveItem": {
		parents: { channel: "podcast:liveItem" },
		attributes: ["status", "start", "end"],
	},
	"podcast:location": {
		parents: {
			channel: "podcast:location",
			item: "podcast:location",
			"podcast:liveItem": "podcast:location",
		},
		attributes: ["rel", "geo", "osm", "country"],
	},
	"podcast:locked": {
		parents: { channel: "podcast:locked" },
		attributes: ["owner"],
	},
	"podcast:medium": { parents: { channel: "podcast:medium" }, attributes: [] },
	"podcast:person": {
		parents: {
			channel: "podcast:person",
			item: "podcast:person",
			"podcast:liveItem": "podcast:person",
		},
		attributes: ["role", "group", "img", "href"],
	},
	"podcast:podping": {
		parents: { channel: "podcast:podping" },
		attributes: ["usesPodping"],
	},
	"podcast:podroll": {
		parents: { channel: "podcast:podroll" },
		attributes: [],
	},
	"podcast:publisher": {
		parents: { channel: "podcast:publisher" },
		attributes: [],
	},
	"podcast:remoteItem": {
		parents: {
			"podcast:podroll": "podcast:podroll",
			"podcast:publisher": "podcast:publisher",
			"podcast:valueTimeSplit": "podcast:value",
			channel: "podcast:medium",
		},
		attributes: ["feedGuid", "feedUrl", "itemGuid", "medium", "title"],
	},
	"podcast:season": {
		parents: { item: "podcast:season" },
		attributes: ["name"],
	},
	"podcast:socialInteract": {
		parents: {
			channel: "podcast:socialInteract",
			item: "podcast:socialInteract",
		},
		attributes: ["protocol", "uri", "accountId", "accountUrl", "priority"],
	},
	"podcast:soundbite": {
		parents: { item: "podcast:soundbite" },
		attributes: ["startTime", "duration"],
	},
	"podcast:source": {
		parents: { "podcast:alternateEnclosure": "podcast:alternateEnclosure" },
		attributes: ["uri", "contentType"],
	},
	"podcast:trailer": {
		parents: { channel: "podcast:trailer" },
		attributes: ["url", "pubdate", "length", "type", "season"],
	},
	"podcast:transcript": {
		parents: {
			item: "podcast:transcript",
			"podcast:liveItem": "podcast:transcript",
		},
		attributes: ["url", "type", "language", "rel"],
	},
	"podcast:txt": {
		parents: { channel: "podcast:txt", item: "podcast:txt" },
		attributes: ["purpose"],
	},
	"podcast:updateFrequency": {
		parents: { channel: "podcast:updateFrequency" },
		attributes: ["complete", "dtstart", "rrule"],
	},
	"podcast:value": {
		parents: {
			channel: "podcast:value",
			item: "podcast:value",
			"podcast:liveItem": "podcast:value",
		},
		attributes: ["type", "method", "suggested"],
	},
	"podcast:valueRecipient": {
		parents: {
			"podcast:value": "podcast:value",
			"podcast:valueTimeSplit": "podcast:value",
		},
		attributes: [
			"type",
			"address",
			"split",
			"name",
			"customKey",
			"customValue",
			"fee",
		],
	},
	"podcast:valueTimeSplit": {
		parents: { "podcast:value": "podcast:value" },
		attributes: [
			"startTime",
			"duration",
			"remoteStartTime",
			"remotePercentage",
		],
	},
} as const satisfies Record<string, ElementSpecification>;

export type ElementName = keyof typeof ELEMENTS;
export type AttributeName<E extends ElementName> =
	(typeof ELEMENTS)[E]["attributes"][number];

/** Test that reports unrecognized tags for each namespace prefix this registry covers; "" is RSS itself */
export const NAMESPACE_OWNERS: Record<string, TestKey> = {
	"": "rss",
	itunes: "itunes:namespace",
	podcast: "podcast:namespace",
};

/** Where an element sits relative to the specification */
export type Placement =
	| { kind: "allowed"; specification: ElementSpecification; owner: TestKey }
	| { kind: "misplaced"; specification: ElementSpecification; owner: TestKey }
	| { kind: "unrecognized"; owner: TestKey }
	| { kind: "foreign"; prefix: string };

/** Classify an element by name under the given parent, naming the test that reports on it */
export function getPlacement(name: string, parent: string): Placement {
	const prefix = getPrefix(name);
	const namespaceOwner = NAMESPACE_OWNERS[prefix];
	if (namespaceOwner === undefined) return { kind: "foreign", prefix };
	if (!isElementName(name))
		return { kind: "unrecognized", owner: namespaceOwner };

	const specification: ElementSpecification = ELEMENTS[name];
	const { parents } = specification;
	if (Object.hasOwn(parents, parent))
		return { kind: "allowed", specification, owner: parents[parent] };
	// A live item accepts every child of an item (docs/tags/live-item.md)
	if (parent === "podcast:liveItem" && Object.hasOwn(parents, "item"))
		return { kind: "allowed", specification, owner: parents.item };
	return { kind: "misplaced", specification, owner: getHomeOwner(name) };
}

/** Test that owns an element in its first listed parent */
export function getHomeOwner(name: ElementName): TestKey {
	const owners: TestKey[] = Object.values(ELEMENTS[name].parents);
	return owners[0] ?? "rss";
}

export function isElementName(name: string): name is ElementName {
	return Object.hasOwn(ELEMENTS, name);
}

/** Namespace prefix of a qualified name, or "" when it has none */
export function getPrefix(name: string): string {
	const colon = name.indexOf(":");
	return colon === -1 ? "" : name.slice(0, colon);
}
