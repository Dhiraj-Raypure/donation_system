/** Normalise free text for storage/search: Unicode NFC, trimmed, single-spaced. */
export function normalizeText(input) {
    return input.normalize("NFC").replace(/\s+/g, " ").trim();
}
/** Value for donor.search_text (lower-cased, so English names match case-insensitively). */
export function buildDonorSearchText(parts) {
    return normalizeText([parts.firstName, parts.middleName, parts.lastName].filter(Boolean).join(" ")).toLowerCase();
}
