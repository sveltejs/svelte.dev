import { ValidationError, type PageQuery } from 'airspace';
import type { Value } from './record.js';

// Shared: the server lists public apps, the browser lists private ones.

interface AppSummary {
	id: string;
	name: string;
	updated_at: string;
}

const PAGE_SIZE = 90;
const RECORDS_PER_REQUEST = 100;
// a PDS pages by cursor and filters nothing, so a listing walks the repo up to here
const MAX_RECORDS = 500;
// anyone can run a PDS: one sending empty pages forever must not keep us asking
const MAX_REQUESTS = MAX_RECORDS / RECORDS_PER_REQUEST;

type Stored = { rkey: string; value: Value };
type Reader = {
	page: (query?: PageQuery) => Promise<{ records: Stored[]; cursor?: string }>;
};

/** Among the MAX_RECORDS newest by key, sorted by last update. */
export async function list_page(
	reader: Reader,
	owner: { handle: string },
	search: string | null,
	offset: number
) {
	const records: Stored[] = [];
	let cursor: string | undefined;
	let requests = 0;

	do {
		const page = await reader.page({
			limit: Math.min(RECORDS_PER_REQUEST, MAX_RECORDS - records.length),
			cursor
		});
		records.push(...page.records);
		cursor = page.cursor;
	} while (cursor && records.length < MAX_RECORDS && ++requests < MAX_REQUESTS);

	const q = search?.toLowerCase();
	const all = records
		.sort((a, b) => b.value.updatedAt.localeCompare(a.value.updatedAt))
		.map((r): AppSummary => ({
			id: `${owner.handle}/${r.rkey}`,
			name: r.value.name,
			updated_at: r.value.updatedAt
		}))
		.filter((app) => !q || app.name.toLowerCase().includes(q));

	return {
		apps: all.slice(offset, offset + PAGE_SIZE),
		next: all.length > offset + PAGE_SIZE ? offset + PAGE_SIZE : null,
		total: all.length,
		/** `total` stopped at a limit above */
		capped: !!cursor
	};
}

/** A record another client wrote outside the lexicon reads like a missing one. */
export async function valid<T>(get: Promise<T | null>) {
	try {
		return await get;
	} catch (e) {
		if (e instanceof ValidationError) return null;
		throw e;
	}
}
