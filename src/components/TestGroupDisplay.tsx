import type { XML } from "@/lib/feed";
import {
	getTestGroupName,
	type Test,
	type TestGroup,
	type TestKey,
} from "@/lib/tests/_index";
import { type TestProgress, TestResultDisplay } from "./TestResultDisplay";

/** A titled ledger of tests belonging to one namespace */
export function TestGroupDisplay({
	tests,
	group,
	progress,
	xml,
}: {
	tests: Test[];
	group: TestGroup;
	progress: (key: TestKey) => TestProgress;
	xml: XML | undefined;
}) {
	const groupTests = tests.filter((test) => test.group === group);

	return (
		<section className="flex flex-col">
			<h2 className="border-ink -mx-2 border-b-2 px-2 pb-2 font-serif text-xl leading-tight font-semibold">
				{getTestGroupName(group)}
			</h2>
			{groupTests.map((test) => (
				<TestResultDisplay
					key={test.key}
					xml={xml}
					test={test}
					progress={progress(test.key)}
				/>
			))}
		</section>
	);
}
