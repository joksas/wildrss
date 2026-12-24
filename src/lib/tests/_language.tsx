import type { UnanchoredOutput } from "./_index";

/** Validate a BCP 47 language tag such as en or pt-BR */
export function checkLanguageTag(
	value: string | undefined,
): UnanchoredOutput[] {
	if (value === undefined) return [];
	const intended = _intendedLanguageTag(value);
	const suggestion = intended && (
		<>
			{" "}
			- did you mean <code>{intended}</code>?
		</>
	);
	try {
		const [locale] = Intl.getCanonicalLocales(value.trim());
		if (locale && _languageName(locale) === undefined)
			return [
				{
					status: "warn",
					message: (
						<>
							<code>{value}</code> is well-formed, but its language code is not
							a known ISO 639 code{suggestion}
						</>
					),
				},
			];
		return [];
	} catch {
		return [
			{
				status: "error",
				message: intended ? (
					<>Expected a BCP 47 language tag{suggestion}</>
				) : (
					<>
						Expected a BCP 47 language tag such as <code>en</code> or{" "}
						<code>pt-BR</code> - found <code>{value}</code>
					</>
				),
			},
		];
	}
}

/** The tag a malformed or unknown language value stands for: a language name, or underscores in place of hyphens */
function _intendedLanguageTag(value: string): string | undefined {
	const trimmed = value.trim();
	const byName = LANGUAGE_CODES_BY_NAME.get(trimmed.toLowerCase());
	if (byName) return byName;
	if (!trimmed.includes("_")) return undefined;
	try {
		const [locale] = Intl.getCanonicalLocales(trimmed.replaceAll("_", "-"));
		return locale && _languageName(locale) !== undefined ? locale : undefined;
	} catch {
		return undefined;
	}
}

const LANGUAGE_NAMES = new Intl.DisplayNames(["en"], {
	type: "language",
	fallback: "none",
});

/** Current two-letter ISO 639-1 codes keyed by their lower-case English language names */
const LANGUAGE_CODES_BY_NAME: ReadonlyMap<string, string> = (() => {
	const letters = "abcdefghijklmnopqrstuvwxyz";
	const codes = new Map<string, string>();
	for (const first of letters)
		for (const second of letters) {
			const code = first + second;
			const name = LANGUAGE_NAMES.of(code);
			const key = name?.toLowerCase();
			if (key && !codes.has(key) && Intl.getCanonicalLocales(code)[0] === code)
				codes.set(key, code);
		}
	return codes;
})();

/** English name of a language tag's primary language, or undefined when the code is unknown */
function _languageName(locale: string): string | undefined {
	return LANGUAGE_NAMES.of(new Intl.Locale(locale).language);
}

/** English name of a well-formed language tag, such as English (United States) for en-US */
export function describeLanguage(value: string): string | undefined {
	try {
		const [locale] = Intl.getCanonicalLocales(value.trim());
		if (!locale || _languageName(locale) === undefined) return undefined;
		return LANGUAGE_NAMES.of(locale);
	} catch {
		return undefined;
	}
}
