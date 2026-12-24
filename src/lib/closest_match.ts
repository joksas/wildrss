/** Largest share of the longer string that may differ for a candidate to count as a likely intended value */
const MAX_DIFFERENCE_RATIO = 0.25;

/** Edits needed to turn `a` into `b`: insertions, deletions, substitutions and adjacent transpositions */
export function editDistance(a: string, b: string): number {
	const rows = Array.from({ length: a.length + 1 }, (_, i) =>
		Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : i)),
	);
	for (let i = 1; i <= a.length; i++)
		for (let j = 1; j <= b.length; j++) {
			const substitution = a[i - 1] === b[j - 1] ? 0 : 1;
			rows[i][j] = Math.min(
				rows[i - 1][j] + 1,
				rows[i][j - 1] + 1,
				rows[i - 1][j - 1] + substitution,
			);
			if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
				rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
		}
	return rows[a.length][b.length];
}

/** The single candidate closest to `value` ignoring case, or undefined when none is close or the closest is tied */
export function findClosestMatch(
	value: string,
	candidates: readonly string[],
): string | undefined {
	const target = value.trim().toLowerCase();
	let best: string | undefined;
	let bestDistance = Number.POSITIVE_INFINITY;
	let tied = false;
	for (const candidate of candidates) {
		const normalized = candidate.toLowerCase();
		const distance = editDistance(target, normalized);
		const length = Math.max(target.length, normalized.length);
		if (distance > length * MAX_DIFFERENCE_RATIO) continue;
		if (distance < bestDistance) {
			best = candidate;
			bestDistance = distance;
			tied = false;
		} else if (distance === bestDistance && normalized !== best?.toLowerCase())
			tied = true;
	}
	return tied ? undefined : best;
}

/** The candidate equal to `value` when case and surrounding whitespace are ignored */
export function findIgnoringCase(
	value: string,
	candidates: readonly string[],
): string | undefined {
	const target = value.trim().toLowerCase();
	return candidates.find((candidate) => candidate.toLowerCase() === target);
}

/** The value that an alias, keyed in lower case, stands for */
export function findAlias<T extends string>(
	value: string,
	aliases: Readonly<Record<string, T>>,
): T | undefined {
	const key = value.trim().toLowerCase();
	return Object.hasOwn(aliases, key) ? aliases[key] : undefined;
}
