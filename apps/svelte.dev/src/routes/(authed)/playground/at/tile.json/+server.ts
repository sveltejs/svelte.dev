import { json_body, with_user } from '#lib/atproto/endpoint.js';
import * as tile from '#lib/atproto/tile.js';
import { error, json } from '@sveltejs/kit';
import * as v from 'valibot';

const TID_REGEX = /^[a-z2-7]{13}$/;

const Px = v.pipe(v.number(), v.integer(), v.minValue(48), v.maxValue(4000));

const Body = v.object({
	name: v.pipe(v.string(), v.maxLength(100)),
	rkey: v.optional(v.pipe(v.string(), v.regex(TID_REGEX))),
	sizing: v.optional(v.object({ width: Px, height: Px })),
	files: v.pipe(
		v.record(v.string(), v.string()),
		v.check((files) => '/' in files, 'a tile needs a `/` entry')
	)
});

export async function POST({ url, request, cookies }) {
	const result = await with_user(cookies, async (user) => {
		const body = v.safeParse(Body, await json_body(request));
		if (!body.success) error(400, body.issues[0].message);
		return tile.publish(url.origin, user, body.output);
	});

	return json(result, { status: 201 });
}
