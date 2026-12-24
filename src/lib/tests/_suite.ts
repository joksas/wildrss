import type { XML } from "../feed";
import type { Test, TestArgs, TestKey, TestOutput } from "./_index";
import { mergeRepeatedOutputs } from "./_merge";
import { checkStructure, type StructureFindings } from "./_structure";
import testCORS from "./cors";
import testDescription from "./description";
import testFetching from "./fetching";
import testImage from "./image";
import testItunesApplePodcastsVerify from "./itunes_applepodcastsverify";
import testItunesAuthor from "./itunes_author";
import testItunesBlock from "./itunes_block";
import testItunesCategory from "./itunes_category";
import testItunesComplete from "./itunes_complete";
import testItunesDuration from "./itunes_duration";
import testItunesEpisode from "./itunes_episode";
import testItunesEpisodeType from "./itunes_episode_type";
import testItunesExplicit from "./itunes_explicit";
import testItunesImage from "./itunes_image";
import testItunesNamespace from "./itunes_namespace";
import testItunesNewFeedURL from "./itunes_new_feed_url";
import testItunesOutdated from "./itunes_outdated";
import testItunesOwner from "./itunes_owner";
import testItunesSeason from "./itunes_season";
import testItunesTitle from "./itunes_title";
import testItunesType from "./itunes_type";
import testLanguage from "./language";
import testLastBuildDate from "./last_build_date";
import testLink from "./link";
import testOtherRSS from "./other_rss";
import testPodcastAlternateEnclosure from "./podcast_alternate_enclosure";
import testPodcastBlock from "./podcast_block";
import testPodcastChapters from "./podcast_chapters";
import testPodcastChat from "./podcast_chat";
import testPodcastContentLink from "./podcast_content_link";
import testPodcastEpisode from "./podcast_episode";
import testPodcastFunding from "./podcast_funding";
import testPodcastGUID from "./podcast_guid";
import testPodcastImage from "./podcast_image";
import testPodcastLicense from "./podcast_license";
import testPodcastLiveItem from "./podcast_live_item";
import testPodcastLocation from "./podcast_location";
import testPodcastLocked from "./podcast_locked";
import testPodcastMedium from "./podcast_medium";
import testPodcastNamespace from "./podcast_namespace";
import testPodcastPerson from "./podcast_person";
import testPodcastPodping from "./podcast_podping";
import testPodcastPodroll from "./podcast_podroll";
import testPodcastPublisher from "./podcast_publisher";
import testPodcastSeason from "./podcast_season";
import testPodcastSocialInteract from "./podcast_social_interact";
import testPodcastSoundbite from "./podcast_soundbite";
import testPodcastTrailer from "./podcast_trailer";
import testPodcastTranscript from "./podcast_transcript";
import testPodcastTXT from "./podcast_txt";
import testPodcastUpdateFrequency from "./podcast_update_frequency";
import testPodcastValue from "./podcast_value";
import testPubDate from "./pub_date";
import testRSS from "./rss";
import testRSSEnclosure from "./rss_enclosure";
import testRSSGUID from "./rss_guid";
import testTitle from "./title";

/** Every test keyed by its own key, so a missing or mislabeled test fails to compile */
const TESTS_BY_KEY = {
	fetching: testFetching,
	"permissive-cors": testCORS,

	rss: testRSS,
	title: testTitle,
	description: testDescription,
	link: testLink,
	language: testLanguage,
	enclosure: testRSSEnclosure,
	guid: testRSSGUID,
	pubDate: testPubDate,
	lastBuildDate: testLastBuildDate,
	image: testImage,
	"other-rss": testOtherRSS,

	"itunes:namespace": testItunesNamespace,
	"itunes:image": testItunesImage,
	"itunes:category": testItunesCategory,
	"itunes:explicit": testItunesExplicit,
	"itunes:author": testItunesAuthor,
	"itunes:owner": testItunesOwner,
	"itunes:title": testItunesTitle,
	"itunes:type": testItunesType,
	"itunes:episode": testItunesEpisode,
	"itunes:season": testItunesSeason,
	"itunes:episodeType": testItunesEpisodeType,
	"itunes:duration": testItunesDuration,
	"itunes:block": testItunesBlock,
	"itunes:complete": testItunesComplete,
	"itunes:new-feed-url": testItunesNewFeedURL,
	"itunes:applepodcastsverify": testItunesApplePodcastsVerify,
	"itunes:outdated": testItunesOutdated,

	"podcast:namespace": testPodcastNamespace,
	"podcast:guid": testPodcastGUID,
	"podcast:medium": testPodcastMedium,
	"podcast:locked": testPodcastLocked,
	"podcast:block": testPodcastBlock,
	"podcast:funding": testPodcastFunding,
	"podcast:image": testPodcastImage,
	"podcast:person": testPodcastPerson,
	"podcast:location": testPodcastLocation,
	"podcast:license": testPodcastLicense,
	"podcast:transcript": testPodcastTranscript,
	"podcast:chapters": testPodcastChapters,
	"podcast:soundbite": testPodcastSoundbite,
	"podcast:season": testPodcastSeason,
	"podcast:episode": testPodcastEpisode,
	"podcast:trailer": testPodcastTrailer,
	"podcast:alternateEnclosure": testPodcastAlternateEnclosure,
	"podcast:value": testPodcastValue,
	"podcast:liveItem": testPodcastLiveItem,
	"podcast:contentLink": testPodcastContentLink,
	"podcast:chat": testPodcastChat,
	"podcast:socialInteract": testPodcastSocialInteract,
	"podcast:podroll": testPodcastPodroll,
	"podcast:publisher": testPodcastPublisher,
	"podcast:updateFrequency": testPodcastUpdateFrequency,
	"podcast:podping": testPodcastPodping,
	"podcast:txt": testPodcastTXT,
} satisfies { [K in TestKey]: Test & { key: K } };

const structureByFeed = new WeakMap<XML, StructureFindings>();

/** Structure findings for a feed, computed once and shared by every test */
function _structureFindings(xml: XML): StructureFindings {
	let findings = structureByFeed.get(xml);
	if (!findings) {
		findings = checkStructure(xml);
		structureByFeed.set(xml, findings);
	}
	return findings;
}

/** Tests in display order, each followed by the structure findings for the elements it owns */
export const TESTS: Test[] = Object.values(TESTS_BY_KEY).map((test) => ({
	...test,
	test: async (args) => {
		const outputs = await test.test(args);
		const findings = _structureFindings(args.xml)[test.key];
		if (!findings?.length) return outputs;
		// A finding means the feed has the tag, so "not found" outputs are false
		return [
			...outputs.filter(({ status }) => status !== "absent"),
			...findings,
		];
	},
}));

/** Outputs of every test on one feed */
export type TestResults = Record<TestKey, TestOutput[]>;

/** Run every test on a feed; a test that throws reports an error instead of stopping the others */
export async function runTests(args: TestArgs): Promise<TestResults> {
	const entries = await Promise.all(
		TESTS.map(async ({ key, test }) => [key, await _runTest(key, test, args)]),
	);
	return Object.fromEntries(entries);
}

async function _runTest(
	key: TestKey,
	test: Test["test"],
	args: TestArgs,
): Promise<TestOutput[]> {
	try {
		return mergeRepeatedOutputs(await test(args));
	} catch (error) {
		console.error(`Test ${key} failed`, error);
		return [
			{
				status: "error",
				message:
					"This check failed to run on this feed - the feed may have an unexpected structure",
				anchors: [],
			},
		];
	}
}
