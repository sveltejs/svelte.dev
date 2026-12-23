// @ts-check
import { Jimp } from 'jimp';
import { is_blank, update_supporters } from './utils.js';

await update_supporters('donors', async () => {
	const MAX = 48;
	const SIZE = 128;

	const res = await fetch('https://opencollective.com/svelte/members/all.json');
	if (!res.ok) throw new Error(`Could not load donors: ${res.status}`);

	const donors = await res.json();

	if (!Array.isArray(donors)) throw new Error('Expected an array');

	const unique = new Map();
	donors.forEach((d) => unique.set(d.profile, d));

	let backers = [...unique.values()]
		.filter(({ role }) => role === 'BACKER')
		.sort((a, b) => b.totalAmountDonated - a.totalAmountDonated)
		.slice(0, 3 * MAX);

	const included = [];
	for (let i = 0; included.length < MAX; i += 1) {
		const backer = backers[i];
		console.log(`${included.length + 1} / ${MAX}: ${backer.name}`);

		try {
			const image_data = await fetch(backer.image);
			const buffer = await image_data.arrayBuffer();
			const image = await Jimp.fromBuffer(buffer);

			image.resize({ w: SIZE, h: SIZE });

			if (is_blank(image)) {
				console.log(`Skipping ${backer.name}: low-variance image`);
				continue;
			}

			included.push({ backer, image });
		} catch (err) {
			console.log(`Skipping ${backer.name}: no image data`);
		}
	}

	const sprite = new Jimp({ width: SIZE * included.length, height: SIZE });
	for (let i = 0; i < included.length; i += 1) {
		sprite.composite(included[i].image, i * SIZE, 0);
	}

	const str = `[\n\t${included.map((a) => `${JSON.stringify(a.backer.name)}`).join(',\n\t')}\n]`;

	return { sprite, list: `export default ${str};` };
});
