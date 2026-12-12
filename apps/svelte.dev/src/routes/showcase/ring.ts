/** how long one without a clip stays in front before the carousel moves on, in milliseconds */
export const DWELL = 5000;

/**
 * how long a turn of one card takes: unhurried when it moves on by itself, and quicker when
 * turned by hand, so it keeps up with the hand. both on the same strong ease-out
 */
export const ON_ITS_OWN = 700;
export const BY_HAND = 450;

/**
 * where the cards stand by how far they are from the front: x in percent across, z in pixels toward the viewer and r in degrees turned. those to
 * the left are the same mirrored, and one between two places is between them
 */
const SLOTS = [
	{ x: 50, z: 0, r: 0 },
	{ x: 86, z: -180, r: -28 },
	{ x: 110, z: -420, r: -38 },
	// out of sight, where those further round wait
	{ x: 128, z: -700, r: -44 }
];

/** where a card stands, given how far it is from the front, in cards, to the right if more than 0 */
export function place(o: number) {
	const d = Math.min(Math.abs(o), SLOTS.length - 1);
	const i = Math.min(Math.floor(d), SLOTS.length - 2);
	const t = d - i;
	const [a, b] = [SLOTS[i], SLOTS[i + 1]];
	const sign = o < 0 ? -1 : 1;
	return {
		x: 50 + sign * (a.x - 50 + (b.x - a.x) * t),
		z: a.z + (b.z - a.z) * t,
		r: sign * (a.r + (b.r - a.r) * t)
	};
}

/**
 * where a card flies, given how far it is from the front, in cards, to come if more than 0 and
 * gone by if less, the same way as in the flight the page's scrolling moves, which this stands
 * in for: in from the right, close and large, to the front, and on up and round over it in a
 * tail that winds in on itself, each smaller, further over on its side and tipped further to the
 * right the further along, all of it in the room over the one in front. x and y in percent of a
 * card's own width and height from the middle, the turns in degrees, and how much of it shows,
 * from 0 to 1
 */
export function fly(o: number, count: number) {
	const age = -o;
	// no further along either way than is ever seen, so none is ever many times its size
	const along = Math.min(Math.max(age, -1.2), 6);
	// a spiral about a point up and to the right of the one in front: a step along it is a sixth
	// of a turn nearer in by a third, and well under half as tall as it is wide
	const reach = 70.6 * 0.68 ** along;
	const turn = ((118 + 62 * along) * Math.PI) / 180;
	// those furthest gone by are next to come round again, so they are gone before then
	const last = Math.min(count / 2 - 0.2, 4.4);

	return {
		x: 49.7 + Math.cos(turn) * reach * 1.5,
		y: (-24.9 + 0.4 * Math.sin(turn) * reach) / 0.625,
		// tipping over to the right as it goes, with the turn of the spiral
		roll: 4 + 20 * along,
		yaw: Math.max(-16 - 19 * along, -66),
		pitch: 8 + 9 * along,
		scale: 0.62 ** along,
		// a little fainter the further gone by
		shows:
			Math.min(Math.max((age + 1) * 2.5, 0), 1) *
			Math.min(Math.max(last - age, 0), 1) *
			(1 - 0.12 * Math.min(Math.max(age, 0), 3)),
		// one to come over the one in front, which is over those gone by
		over: 100 - Math.round(age * 10)
	};
}

/** which of `count` cards a turn of the ring is, which can be any whole number */
export function wrap(i: number, count: number) {
	return ((i % count) + count) % count;
}

/**
 * how far a card is from the front, in cards, to the right if more than 0 and the left if less,
 * whichever way round is shorter
 */
export function offset(i: number, at: number, count: number) {
	const ahead = wrap(i - at, count);
	return ahead > count / 2 ? ahead - count : ahead;
}
