// check a new site uses svelte, then run pnpm sync-showcase <id> in apps/svelte.dev
// a new site goes in MORE at the end of this file, to show in the rows after the categories. it
// is only left out of MORE, to show in its category, when a maintainer picks it for that by hand
// the first in each category is shown larger, so make it well known with a good screenshot
// the rest go from best known down by their rank on https://tranco-list.eu, unranked last
// the rest of how to add one is in scripts/sync-showcase/README.md

export type Category =
	'brands' | 'business' | 'news' | 'entertainment' | 'public' | 'ai' | 'tools' | 'developers';

export interface Site {
	/** used for the page anchor and the screenshot filename */
	id: string;
	/**
	 * as the site writes it, in its title, logo or main heading, unless a maintainer asked for a
	 * clearer one, such as the country for a government site
	 */
	name: string;
	url: string;
	/**
	 * quoted from the description meta tag, title or main heading, or another page by the same
	 * owner linked in a comment, never written or translated by hand
	 */
	description: string;
	/** language of the description if not english */
	lang?: string;
	category: Category;
	/** how pnpm sync-showcase takes the screenshot and how the page shows it */
	screenshot?: {
		/** a page of the site to take instead, such as a shared chat that shows the app in use */
		url?: string;
		/** the site blocks headless browsers, so it is only checked with pnpm sync-showcase --headed */
		headed?: boolean;
		/** css selectors for things to hide such as popups */
		hide?: string[];
		/** milliseconds to wait before taking the screenshot */
		delay?: number;
		/** seconds into the videos to pause them at, for one that would be caught at a blank moment */
		video?: number;
		/**
		 * the first frame of its clip, taken with pnpm sync-showcase <id> --clip, for a site that shows something
		 * different on every visit, so the screenshot matches the clip that plays over it
		 */
		from_clip?: boolean;
		/** the object-position of the screenshot when cropped, left top by default like a browser window */
		position?: string;
		/** how far down the page to take, for one whose lower part only plays as it scrolls */
		height?: number;
	};
	/**
	 * a short recording that plays in place of the screenshot, for a site whose video, animation or
	 * hover effects a screenshot misses. taken with pnpm sync-showcase <id> --clip
	 */
	clip?:
		| true
		| {
				/** css selector for a part of the page to record instead of the top, scrolled to the middle */
				scroll?: string;
				/** where the top of the part to record goes, in pixels from the top of the window */
				top?: number;
				/** css selector for things to move the pointer across in turn while recording */
				hover?: string;
				/**
				 * scrolls down the page and back while recording, for one that plays things as it
				 * scrolls, stopping at the top of a section about a screen down, or the first matching
				 * this playwright selector a way down, which can name it by its text with :has-text()
				 */
				travel?: boolean | string;
				/** moves the pointer round the window, while it travels if it does, for one that follows it */
				wander?: boolean;
				/** loads the page again while recording, for one that only plays as it loads */
				intro?: boolean;
				/** seconds to record, 8 by default */
				length?: number;
		  };
}

export const categories: Array<{ id: Category; title: string }> = [
	{ id: 'brands', title: 'Consumer brands' },
	{ id: 'business', title: 'Business and industry' },
	{ id: 'news', title: 'News and media' },
	{ id: 'entertainment', title: 'Entertainment' },
	{ id: 'public', title: 'Public services' },
	{ id: 'ai', title: 'AI' },
	{ id: 'tools', title: 'Everyday' },
	{ id: 'developers', title: 'Developer' }
];

export const sites: Site[] = [
	{
		id: 'ikea',
		name: 'IKEA',
		url: 'https://www.ikea.com/global/en/',
		description: 'Furniture, home accessories, design ideas and inspiration',
		category: 'brands'
	},
	{
		id: 'yelp',
		name: 'Yelp’s Top 100 Places to Eat',
		url: 'https://top100.yelp.com/',
		description: 'Yelp chooses its top 100 places to eat and drink in the United States',
		category: 'brands'
	},
	{
		id: 'logitech',
		name: 'Logitech',
		url: 'https://www.logitech.com/en-us',
		description: 'Mechanical keyboards, wireless mice, webcams, headsets, software, and more',
		category: 'brands',
		// the discount popup and the backdrop behind it
		screenshot: { hide: ['.modal.fixed', '.fixed[class~="bg-black/80"]'] }
	},
	{
		id: 'starbucks',
		name: 'Starbucks',
		url: 'https://www.starbucks.com/',
		description: 'Order ahead, sign up for Starbucks® Rewards, manage your gift card',
		category: 'brands'
	},
	{
		id: 'logitech-g',
		name: 'Logitech G',
		url: 'https://www.logitechg.com/en-us',
		description: 'Pro-level gaming gear',
		category: 'brands',
		// from its clip, so the two match
		screenshot: { from_clip: true },
		clip: true
	},
	{
		id: 'decathlon',
		name: 'Decathlon',
		// the cart, which is the part of the site made with sveltekit
		url: 'https://www.decathlon.fr/checkout/cart',
		// the start of the one at https://www.decathlon.co.uk/, in english
		description: 'Shop 70+ sports in-store & online, free shipping on select in-app purchases.',
		category: 'brands',
		// with something put in the cart by hand first, in the window that --headed opens, since
		// it is bare when empty. the site turns away browsers run by scripts
		screenshot: { headed: true }
	},
	{
		id: 'alaska-airlines',
		name: 'Alaska Airlines',
		url: 'https://www.alaskaair.com/search/',
		description:
			'Book your flight with ease on Alaska Airlines to any of your top domestic or foreign destinations',
		category: 'brands'
	},
	{
		id: 'ashley',
		name: 'Ashley',
		url: 'https://www.ashleyfurniture.com/',
		description: 'Home furniture and home decor online or in-store',
		category: 'brands',
		clip: true,
		screenshot: {
			headed: true,
			from_clip: true,
			hide: [
				'.preloaded_lightbox',
				// the delivery zip code tooltip, its text, close button and arrow
				':has(+ [aria-label="Close tooltip"])',
				'[aria-label="Close tooltip"]',
				'[aria-label="Close tooltip"] + *'
			]
		}
	},
	{
		id: 'bugatti',
		name: 'Bugatti',
		url: 'https://www.bugatti.com/',
		description: 'Experience the incomparable nature of the hyper luxury brand',
		category: 'brands',
		// the screenshot is from its clip, so the two match
		screenshot: { hide: ['.group.fixed.bottom-3'], from_clip: true },
		clip: true
	},
	{
		id: 'dbrand',
		name: 'dbrand',
		url: 'https://dbrand.com/',
		description: 'The global leader in device customization',
		category: 'brands',
		// from its clip, so the two match
		screenshot: { from_clip: true },
		clip: true
	},
	{
		id: 'mill',
		name: 'Mill',
		url: 'https://www.mill.com/',
		description: 'Turns would-be food waste into resources for the Earth',
		category: 'brands',
		// the screenshot is from its clip, which plays its hero alone
		screenshot: { hide: ['dialog'], from_clip: true },
		clip: true
	},
	{
		id: 'porters-paints',
		name: 'Porter’s Paints',
		url: 'https://shop.porterspaints.com/',
		description: 'Rich colour and texture in hand-made paints',
		category: 'brands',
		screenshot: { hide: ['#chat-widget-container'] }
	},
	{
		id: 'swehl',
		name: 'Swehl',
		url: 'https://swehl.com/',
		description: 'A one-stop-shop for your breastfeeding journey',
		category: 'brands',
		screenshot: { hide: ['.z-50:has(#popup)'] }
	},
	{
		id: 'chapitre',
		name: 'Chapitre Résidentiel',
		url: 'https://chapitreresidentiel.com/en',
		description: 'Your new home, connected to what matters',
		category: 'brands',
		// from its clip, which shows its animation
		screenshot: { from_clip: true },
		clip: true
	},

	{
		id: 'schneider-electric',
		name: 'Schneider Electric',
		url: 'https://www.se.com/ww/en/',
		description: 'A global specialist in energy management, automation and digitalization',
		category: 'business',
		screenshot: { headed: true, hide: ['.green-banner-wrapper'] }
	},
	{
		id: 'square',
		name: 'Square',
		url: 'https://squareup.com/us/en',
		description: 'Power your entire business',
		category: 'business',
		// the screenshot is from its clip, so the two match
		screenshot: { hide: ['#salesbot-popup-container'], from_clip: true },
		clip: true
	},
	{
		id: 'michelin',
		name: 'Michelin',
		url: 'https://www.michelin.com/en/',
		description: 'World’s leading manufacturer of life-changing composites and experiences',
		category: 'business',
		screenshot: { headed: true, from_clip: true },
		clip: true
	},
	{
		id: 'block',
		name: 'Block',
		url: 'https://block.xyz/',
		description: 'Made up of Square, Cash App, Afterpay, TIDAL, Bitkey, and Proto',
		category: 'business',
		// from its clip, which starts at the footer where the animations play
		screenshot: { from_clip: true },
		clip: {
			// each of its companies plays a short animation as you point at its name
			scroll: 'footer',
			hover: 'footer nav a[role="menuitem"]'
		}
	},
	{
		id: 'beyonk',
		name: 'Beyonk',
		url: 'https://beyonk.com/',
		description: 'Online event ticketing system and ticket booking software',
		category: 'business',
		// from its clip, so the two match
		screenshot: { from_clip: true },
		clip: true
	},
	{
		id: 'trading-strategy',
		name: 'Trading Strategy',
		url: 'https://tradingstrategy.ai/',
		description: 'Compare 3,000+ DeFi vaults by yield, TVL, risk and fees',
		category: 'business'
	},
	{
		id: 'zenos',
		name: 'Zenos',
		url: 'https://www.zenos.com/',
		description: 'Robotics for industrial and construction productivity',
		category: 'business',
		// from its clip, so it matches where the particles start
		screenshot: { from_clip: true },
		// its heading writes itself in as the page loads
		clip: { intro: true, length: 6 }
	},
	{
		id: 'modulus',
		name: 'Modulus',
		url: 'https://modulus.vision/',
		description: 'Design, web development and consulting',
		category: 'business',
		// the screenshot is from its clip, of its hero, which animates without scrolling
		screenshot: { hide: ['.cookieConsentWrapper'], from_clip: true },
		clip: true
	},
	{
		id: 'montoni',
		name: 'Groupe Montoni',
		url: 'https://groupemontoni.com/',
		description: 'Pioneer of sustainable buildings in Canada',
		category: 'business',
		// from its clip, so the two match
		screenshot: { from_clip: true },
		clip: true
	},
	{
		id: 'gestisoft',
		name: 'Gestisoft',
		url: 'https://www.gestisoft.com/en',
		description: 'Your ERP & CRM partner',
		category: 'business',
		// without the banner across the top, and from its clip, so the two match
		screenshot: { hide: ['._site-banner'], from_clip: true },
		clip: true
	},
	{
		id: 'merlin',
		name: 'Merlin',
		url: 'https://merlin.studio/',
		description: 'Boutique Digital Studio creating lasting connection',
		category: 'business',
		// from its clip, so the two match
		screenshot: { from_clip: true },
		clip: { wander: true }
	},
	{
		id: 'loql',
		name: 'Loql',
		url: 'https://web.loql.com/',
		// from https://www.loql.com/, which has no page in english
		description: 'Digitale Bestellplattform für Lebensmittel',
		lang: 'de',
		category: 'business',
		// without the cookie notice, and the window alone, which the page fills
		screenshot: { hide: ['.modal.shadow-modal'], height: 900 }
	},
	{
		id: 'akis',
		name: 'AKIS',
		url: 'https://akis.studio/',
		description: 'Web and branding agency in Brussels',
		category: 'business',
		// its hero only moves as it scrolls and follows the pointer, which a clip that scrolls shows
		// but the many more never plays, so it is shown still, from the first frame of the clip it had,
		// which pnpm sync-showcase leaves as it is
		screenshot: { from_clip: true }
	},

	// TODO retake these three once the news is quieter, their front pages lead with the 2026
	// midterms, pnpm sync-showcase --headed nytimes yahoo-finance reuters
	{
		id: 'nytimes',
		name: 'The New York Times',
		url: 'https://www.nytimes.com/',
		description: 'Live news, investigations, opinion, photos and video',
		category: 'news',
		// the window alone, so taking it never scrolls a site that is quick to block automation. its
		// page is centred between empty margins, so when cropped it starts where its content does
		screenshot: { headed: true, height: 900, position: '30% top' }
	},
	{
		id: 'yahoo-finance',
		name: 'Yahoo Finance',
		url: 'https://finance.yahoo.com/',
		description: 'Free stock quotes, up-to-date news, portfolio management resources',
		category: 'news',
		// the screenshot is from its clip, which plays its video, but only in a window you can see
		screenshot: { headed: true, from_clip: true },
		clip: true
	},
	{
		id: 'reuters',
		name: 'Reuters',
		url: 'https://www.reuters.com',
		description: 'Find the latest news from every corner of the globe',
		category: 'news',
		screenshot: { headed: true },
		clip: true
	},
	{
		id: 'bloomberg',
		name: 'Bloomberg',
		url: 'https://www.bloomberg.com/graphics/2026-us-election-results/',
		// from the opening line of the page
		description:
			'Live election results for US House and Senate races, gubernatorial races, and dozens of key ballot measures',
		category: 'news',
		// its robots.txt keeps ai agents off its graphics, so it is only taken by hand, and the
		// window alone, since its header shows again partway down a taller one. the paywall fades
		// the page out with a gradient over it, which is left out of the screenshot along with its
		// subscribe banner
		screenshot: {
			headed: true,
			height: 900,
			hide: [
				'body::before',
				'fortress-container-root',
				'#fortress-container-root',
				'.fortress-container-root'
			]
		}
	},
	{
		id: 'radio-france',
		name: 'Radio France',
		url: 'https://www.radiofrance.fr/',
		description: 'Listen to live and on-demand radio, original podcasts, and music',
		category: 'news'
	},
	{
		id: 'nrk',
		name: 'NRK',
		url: 'https://www.nrk.no/',
		// from https://www.nrk.no/about/this-is-nrk-1.2895065
		description: 'Norway’s major broadcasting institution',
		category: 'news'
	},
	{
		id: 'de-correspondent',
		name: 'De Correspondent',
		url: 'https://decorrespondent.nl/',
		// from https://decorrespondent.nl/about
		description: 'A journalism platform for independent voices',
		category: 'news',
		screenshot: { hide: ['#signup-zuiderdock'] }
	},
	{
		id: 'syntax',
		name: 'Syntax',
		url: 'https://syntax.fm/',
		description: 'Wes Bos and Scott Tolinski dive deep into web development',
		category: 'news'
	},

	{
		id: 'apple-music',
		name: 'Apple Music',
		url: 'https://music.apple.com/',
		// from https://support.apple.com/guide/music-web/welcome/web
		description: 'Listen on any device, wherever you are',
		category: 'entertainment',
		// the window alone, which the app fills, so the whole of it shows at once
		screenshot: { hide: ['.banner-container', '.upsell-banner'], height: 900 }
	},
	{
		id: 'apple-tv',
		name: 'Apple TV',
		url: 'https://tv.apple.com/',
		description: 'Browse all movies, TV shows, and more',
		category: 'entertainment',
		// a different trailer and layout on each visit, which reduced motion skips to posters. shown
		// from the foot, where its heading is
		screenshot: { from_clip: true, position: 'left bottom' },
		clip: true
	},
	{
		id: 'app-store',
		name: 'Apple App Store',
		url: 'https://apps.apple.com/',
		// from https://www.apple.com/app-store/
		description: 'A safe and trusted place to discover apps',
		category: 'entertainment',
		screenshot: { hide: ['.banner-container'] }
	},
	{
		id: 'apple-podcasts',
		name: 'Apple Podcasts',
		url: 'https://podcasts.apple.com/',
		// from https://podcasters.apple.com/support/5462-apple-podcasts-available-on-the-web
		description: 'The full Apple Podcasts experience on any web browser, on any device',
		category: 'entertainment',
		// the window alone, which the app fills, so the whole of it shows at once
		screenshot: { hide: ['.banner-container'], height: 900 }
	},
	{
		id: 'spotify',
		name: 'Spotify Premium',
		url: 'https://www.spotify.com/us/premium/',
		description: 'Ad-free music listening',
		category: 'entertainment',
		// the screenshot is from its clip, so the two match. shown from the middle, where its heading is
		screenshot: { hide: ['.mh-message-bar'], from_clip: true, position: 'left center' },
		clip: true
	},
	{
		id: 'viki',
		name: 'Rakuten Viki',
		url: 'https://www.viki.com/',
		description: 'Stream free Asian dramas & movies with English subtitles',
		category: 'entertainment',
		// from its clip, so the two match
		screenshot: { from_clip: true },
		clip: true
	},
	{
		id: 'ripleys',
		name: 'Ripley’s Believe It or Not!',
		url: 'https://www.ripleys.com/',
		description: 'Aquariums and attractions',
		category: 'entertainment',
		// the header grows into a video filling the window as the page scrolls
		// the screenshot is from its clip, so the two match
		screenshot: { hide: ['.bb-root'], height: 900, from_clip: true },
		clip: true
	},
	{
		id: 'brawlhalla',
		name: 'Brawlhalla',
		url: 'https://www.brawlhalla.com/',
		description: 'Play with your friends on PlayStation, Xbox, PC, Nintendo Switch & mobile',
		category: 'entertainment',
		// the screenshot is from its clip, so the two match
		screenshot: { hide: ['#privacy_modal'], from_clip: true },
		// its hero alone, which moves enough without scrolling down
		clip: true
	},
	{
		id: 'guild-wars-3',
		name: 'Guild Wars 3',
		url: 'https://www.guildwars3.com/',
		description: 'An action-adventure MMORPG',
		category: 'entertainment',
		// the screenshot is from its clip, so the two match
		screenshot: { hide: ['.scrim'], from_clip: true },
		clip: true
	},
	{
		id: 'houses-of-the-world',
		name: 'Houses Of The World',
		url: 'https://housesof.world/',
		description: 'A project showcasing charismatic houses around the world',
		category: 'entertainment',
		screenshot: { hide: ['.toast'] }
	},
	{
		id: 'apple-music-100-best',
		name: '100 Best Albums',
		url: 'https://100best.music.apple.com/us',
		description: 'The greatest albums ever made',
		category: 'entertainment',
		screenshot: { hide: ['.banner-container', '.tooltip-container'], from_clip: true },
		clip: true
	},
	{
		id: 'allfeat',
		name: 'Allfeat',
		url: 'https://allfeat.org/',
		description: 'Control all your music IPs in one place',
		category: 'entertainment'
	},
	// the three below are not made with svelte themselves: their tickets are booked through
	// beyonk's embed, which is made with sveltekit
	{
		id: 'cave-of-the-mounds',
		name: 'Cave Of The Mounds',
		// the embed is behind each button to book
		url: 'https://www.caveofthemounds.com/',
		// the start of its own
		description: 'Visit the Jewel Box of America’s caves!',
		category: 'entertainment',
		// a video plays behind its header
		// the screenshot is from its clip, so the two match
		screenshot: { from_clip: true },
		clip: true
	},
	{
		id: 'amarillo-zoo',
		name: 'Amarillo Zoo',
		// the page with the embed on it
		url: 'https://www.amarillo-zoo.com/tickets',
		// the start of its own
		description: 'View Amarillo Zoo ticket prices and admission rates.',
		category: 'entertainment'
	},
	{
		id: 'winter-wonderland',
		name: 'Winter Wonderland',
		// the page with the embed on it
		url: 'https://winterwonderland.indianacrestreefarm.com/pricing',
		// the start of its own
		description:
			'See ticket prices for Winter Wonderland Trail at Indian Acres Tree Farm in Medford, NJ.',
		category: 'entertainment',
		screenshot: { hide: ['#usercentrics-root', '#usercentrics-cmp-ui'] }
	},
	{
		id: 'wild-zoological-park',
		name: 'Wild Zoological Park',
		// the embed is a way down the page, at #tickets
		url: 'https://wildzoo.co.uk/',
		// the start of its own
		description: 'Welcome to Wild Zoological Park.',
		category: 'entertainment',
		// the video behind its header, from vimeo, turns away browsers run by scripts
		screenshot: { headed: true, hide: ['.cky-consent-container'], from_clip: true },
		clip: true
	},
	{
		id: 'santas-reindeer-ranch',
		name: 'Santa’s Reindeer Ranch',
		// the page with the embed on it
		url: 'https://www.santaclausreindeer.com/pricing',
		// the start of its own
		description: 'Buy tickets and book your hands-on reindeer encounter in Santa Claus, Indiana.',
		category: 'entertainment'
	},
	{
		id: 'mad-arts',
		name: 'Mad Arts',
		// the page with the embed on it
		url: 'https://www.yeswearemadarts.com/get-tickets',
		// the start of the one at https://www.yeswearemadarts.com/, since this page has none
		description:
			'Visit a family-friendly, dynamic playground and immersive art museum in Dania Beach.',
		category: 'entertainment'
	},

	{
		id: 'obama-foundation',
		name: 'Obama Foundation',
		url: 'https://www.obama.org/',
		description: 'Inspire, empower, and connect people to change their world',
		category: 'public',
		// the museum ticket notice
		// the screenshot is from its clip, so the two match
		screenshot: { hide: ['[aria-labelledby="banner-title"]'], from_clip: true },
		clip: true
	},
	{
		id: 'black-teacher-archive',
		// renamed at a maintainer's request; the site calls itself the Black Teacher Archive
		name: 'Harvard’s Black Teacher Archive',
		url: 'https://bta.gse.harvard.edu/',
		description: 'A public digital archive of documents by and about Black teachers',
		category: 'public'
	},
	{
		id: 'ons-census-maps',
		name: 'UK Census Maps',
		url: 'https://www.ons.gov.uk/census/maps/',
		description: 'An interactive tool to explore Census 2021 data across England and Wales',
		category: 'public',
		// the window alone, which the app fills, so the whole of it shows at once
		screenshot: { height: 900 }
	},
	{
		id: 'ons-local-statistics',
		name: 'UK Local Statistics',
		url: 'https://www.ons.gov.uk/explore-local-statistics/',
		description: 'Find, compare and visualise statistics about communities in the United Kingdom',
		category: 'public',
		// the window alone, since the rest of the page is only links
		screenshot: { height: 900 }
	},
	{
		id: 'city-of-sydney',
		name: 'City of Sydney News',
		url: 'https://news.cityofsydney.nsw.gov.au/',
		description: 'The latest updates from the City of Sydney',
		category: 'public'
	},
	{
		id: 'mhclg-components',
		name: 'GOV.UK Svelte Components',
		url: 'https://communitiesuk.github.io/mhclg_svelte_component_library/',
		description: 'Dynamic content, layout, UI, charts, maps and data visualisations',
		category: 'public',
		// the window alone, since the rest of the page adds little
		screenshot: { height: 900 }
	},

	{
		id: 'hugging-face',
		name: 'Hugging Face',
		url: 'https://huggingface.co/',
		description: 'The AI community building the future',
		category: 'ai'
	},
	{
		id: 'huggingchat',
		name: 'HuggingChat',
		url: 'https://huggingface.co/chat/',
		description: 'Making the community’s best AI chat models available to everyone',
		category: 'ai',
		// the window alone, which the app fills, so the whole of it shows at once
		screenshot: { hide: ['.fixed.inset-0.z-40'], height: 900 }
	},
	{
		id: 'modal',
		name: 'Modal',
		url: 'https://modal.com/',
		description: 'Cloud infrastructure for teams that develop, train, and serve AI applications',
		category: 'ai',
		// from its clip, so the two match
		screenshot: { from_clip: true },
		clip: true
	},
	{
		id: 'open-webui',
		name: 'Open WebUI',
		url: 'https://openwebui.com/',
		description: 'Run AI on your own terms',
		category: 'ai',
		screenshot: { hide: ['.fixed.right-4.bottom-4'], from_clip: true },
		clip: true
	},
	{
		id: 'gradio',
		name: 'Gradio',
		url: 'https://www.gradio.app/',
		description: 'Build & share delightful machine learning apps',
		category: 'ai',
		// from its clip, so the two match
		screenshot: { from_clip: true },
		clip: true
	},
	{
		id: 'llama',
		name: 'Llama',
		url: 'https://llama.app/',
		description: 'Run the latest open models on your computer',
		category: 'ai'
	},
	{
		id: 'anda',
		name: 'Anda',
		url: 'https://anda.ai/',
		description: 'Open protocols, infrastructure, and benchmarks for persistent machine cognition',
		category: 'ai',
		// from its clip, so the two match
		screenshot: { from_clip: true },
		// its hero alone, which moves without scrolling down
		clip: true
	},
	{
		id: 'poolside',
		name: 'Poolside',
		url: 'https://poolside.ai/',
		description: 'Frontier research to operational intelligence',
		category: 'ai',
		// the window alone, since the rest of the page adds little, from its clip so the two match
		screenshot: { height: 900, from_clip: true },
		clip: true
	},
	{
		id: 'halfspace',
		name: 'Halfspace',
		url: 'https://halfspace.ai/',
		description:
			'Moving Organisations Forward Through Artificial Intelligence and Advanced Analytics',
		category: 'ai',
		// from its clip, so the two match
		screenshot: { from_clip: true },
		clip: true
	},

	{
		id: 'brave',
		name: 'Brave',
		url: 'https://brave.com/',
		description: 'A fast, private and secure web browser for PC, Mac and mobile',
		category: 'tools',
		// each illustration takes a few seconds to play
		// from its clip, so the two match
		screenshot: { from_clip: true },
		// from its heading, just under the bar across the top
		clip: {
			scroll: 'h2:has-text("user-first Web")',
			top: 160,
			hover: 'details.card summary',
			length: 16
		}
	},
	{
		id: 'windy',
		name: 'Windy',
		url: 'https://www.windy.com/',
		description: 'Weather radar, wind and waves forecast',
		category: 'tools',
		// the window alone, which the app fills, so the whole of it shows at once, from its clip of
		// the wind moving over the map, so the two match
		screenshot: {
			// over the north atlantic rather than wherever it is taken from, without the search and
			// forecast for that place
			url: 'https://www.windy.com/?35.000,-40.000,4',
			// and the notice that it is offline, which the ad blocker makes it think
			hide: ['#plugin-startup-articles', '#window-top-message', '#search'],
			height: 900,
			from_clip: true
		},
		clip: true
	},
	{
		id: 'kagi',
		name: 'Kagi',
		url: 'https://kagi.com/',
		description: 'Better search results',
		category: 'tools',
		// the window alone, since the rest of the page adds little
		screenshot: { hide: ['.fsp-turnstile-layer'], height: 900 }
	},
	{
		id: 'cobalt',
		name: 'cobalt',
		url: 'https://cobalt.tools/',
		description: 'Save what you love without ads, tracking, paywalls or other nonsense',
		category: 'tools',
		// the window alone, which the app fills, so the whole of it shows at once
		screenshot: { height: 900 }
	},
	{
		id: 'immich',
		name: 'Immich',
		url: 'https://immich.app/',
		description: 'Self-hosted photo and video management solution',
		category: 'tools'
	},
	{
		id: 'kumamap',
		name: 'Kumamap',
		url: 'https://kumamap.com/ja',
		// from https://kumamap.com/en
		description: 'Japan Bear Incident Map',
		category: 'tools'
	},
	{
		id: 'vert',
		name: 'VERT',
		url: 'https://vert.sh/',
		description: 'Quickly convert any image, video, audio, and document file',
		category: 'tools',
		// the window alone, which the app fills, so the whole of it shows at once
		screenshot: { hide: ['.fixed.bottom-28.right-0'], height: 900 }
	},
	{
		id: 'harper',
		name: 'Harper',
		url: 'https://writewithharper.com/',
		description: 'The free, private, open-source grammar checker that runs on your device',
		category: 'tools'
	},
	{
		id: 'kimbia',
		name: 'Kimbia',
		url: 'https://kimbia.app/',
		description: 'Running, trail, cycling, hiking: one journal',
		category: 'tools',
		// further down than most, since the page goes on showing the app
		screenshot: { hide: ['.fixed.inset-x-0.bottom-0'], height: 4800 }
	},
	{
		id: 'pronauns',
		name: 'Pronauns',
		url: 'https://pronauns.com/',
		description: 'Improve your speaking by learning proper pronunciation',
		category: 'tools'
	},
	{
		id: 'pausly',
		name: 'Pausly',
		url: 'https://www.pausly.app/',
		description: 'Take a short break from your work to stretch',
		category: 'tools'
	},
	{
		id: 'bolighub',
		name: 'Bolighub',
		url: 'https://www.bolighub.dk/',
		// its title, before its name
		description: 'Lejeboliger i hele Danmark – find din lejebolig',
		lang: 'da',
		category: 'tools',
		// answers a script with a check for robots, so it is taken by hand
		screenshot: { headed: true }
	},

	{
		id: 'stack-overflow-survey',
		name: 'Stack Overflow Developer Survey',
		url: 'https://survey.stackoverflow.co/',
		description: 'The largest survey of people who code',
		category: 'developers',
		// the window alone, since the rest of the page adds little, from its left, where its heading
		// is, when it is cropped to the taller large tile
		screenshot: { height: 900, position: 'left top' }
	},
	{
		id: 'stack-overflow',
		name: 'Stack Overflow',
		url: 'https://stackoverflow.com/questions',
		// from https://survey.stackoverflow.co/2025/
		description: 'Where developers and technologists go to gain and share knowledge',
		category: 'developers',
		// the window alone, since the rest of the page adds little
		screenshot: { headed: true, height: 900 }
	},
	{
		id: 'crates-io',
		// renamed at a maintainer's request; the site calls itself crates.io
		name: 'Rust Package Registry',
		url: 'https://crates.io/',
		description:
			'A central registry for sharing crates, which are packages or libraries written in Rust',
		category: 'developers',
		// the window alone, since the rest of the page adds little
		screenshot: { height: 900 }
	},
	{
		id: 'datawrapper',
		name: 'Datawrapper',
		url: 'https://www.datawrapper.de/',
		description: 'Create interactive, responsive & beautiful data visualizations',
		category: 'developers'
	},
	{
		id: 'tangled',
		name: 'Tangled',
		url: 'https://tangled.org/',
		description: 'Your open, federated code forge for the next decade',
		category: 'developers',
		// further down than most, since the page goes on showing the app
		screenshot: { height: 4800 }
	},
	{
		id: 'coolify',
		name: 'Coolify',
		url: 'https://coolify.io/',
		description: 'Open-source alternative to Heroku',
		category: 'developers'
	},
	{
		id: 'mermaid',
		name: 'Mermaid Live Editor',
		url: 'https://mermaid.live/',
		description: 'A simple markdown-like script language for generating charts from text',
		category: 'developers',
		// the window alone, which the app fills, so the whole of it shows at once
		screenshot: {
			hide: ['[role="dialog"]', '.fixed.inset-0.z-50', '[class*="bg-[#E0095F]"]'],
			height: 900
		}
	},
	{
		id: 'gitbutler',
		name: 'GitButler',
		url: 'https://gitbutler.com/',
		description: 'A Git CLI and desktop client built for humans and AI coding agents',
		category: 'developers',
		// from its clip, so the two match
		screenshot: { from_clip: true },
		clip: true
	},
	{
		id: 'pocketbase',
		name: 'PocketBase',
		url: 'https://pocketbase.io/',
		description:
			'Open Source backend in 1 file with realtime database, authentication, file storage and admin dashboard',
		category: 'developers'
	},
	{
		id: 'firebase-studio',
		// renamed at a maintainer's request; the site calls itself Firebase Studio
		name: 'Google’s Firebase Studio',
		url: 'https://firebase.studio/',
		// the start of its own, without its name, at a maintainer's request
		description: 'An entirely web-based workspace for full-stack application development',
		category: 'developers',
		// without the notice across the top that it is to close
		screenshot: { hide: ['#sunset-banner'] }
	},
	{
		id: 'evidence',
		name: 'Evidence',
		url: 'https://evidence.dev/',
		description: 'An open source, code-based alternative to drag-and-drop BI tools',
		category: 'developers'
	}
];

/**
 * round the ring in the hero, in turn: names known the world over, from as many of the
 * categories as there are, the light ones between the dark, and most of them moving
 */
const HERO = [
	'spotify',
	'nytimes',
	'bugatti',
	'ikea',
	'apple-tv',
	'obama-foundation',
	'hugging-face',
	'square',
	'windy',
	'michelin'
];

/**
 * the one from each category whose screenshot is on the link to it, before the page gets to the
 * categories themselves: as well known as any in it, and not one of those in the hero, which have
 * only just been shown
 */
const LEADS = [
	'starbucks',
	'schneider-electric',
	'reuters',
	'apple-music',
	'city-of-sydney',
	'gradio',
	'brave',
	'stack-overflow-survey'
];

/**
 * every site not picked by hand for its category, shown after the categories rather than in them,
 * in rows that drift off either side of the window. the rows are cut from this in turn, as many to
 * each as the others, and each runs on into itself, so in this order no two beside each other in a
 * row, nor its last and its first, are alike in colour: a light one sits between dark or coloured
 * ones. about half are light, so each row has its share of them, and of the dark and of the
 * colourful ones between, rather than one row being pale and the next dark. put them in order again
 * when one is added or taken away, since that moves where the rows are cut
 */
const MORE = [
	'modulus',
	'viki',
	'pronauns',
	'winter-wonderland',
	'apple-podcasts',
	'logitech',
	'coolify',

	'tangled',
	'alaska-airlines',
	'kumamap',
	'beyonk',
	'pocketbase',
	'gestisoft',
	'trading-strategy',

	'evidence',
	'syntax',
	'vert',
	'zenos',
	'poolside',
	'santas-reindeer-ranch',
	'chapitre',

	'kimbia',
	'anda',
	'bolighub',
	'wild-zoological-park',
	'mermaid',
	'app-store',
	'merlin',

	'ons-local-statistics',
	'mill',
	'nrk',
	'dbrand',
	'cobalt',
	'ripleys',
	'mad-arts',

	'de-correspondent',
	'amarillo-zoo',
	'houses-of-the-world',
	'allfeat',
	'llama',
	'loql',
	'ashley',

	'porters-paints',
	'akis',
	'pausly',
	'cave-of-the-mounds',
	'swehl',
	'halfspace',
	'apple-music-100-best'
];

/** the sites with the given ids, in that order, which fails the build on one that is not a site */
function pick(ids: string[]) {
	return ids.map((id) => {
		const site = sites.find((site) => site.id === id);
		if (!site) throw new Error(`No showcase site with the id ${id}`);
		return site;
	});
}

export const hero = pick(HERO);
export const more = pick(MORE);
export const leads = pick(LEADS);

/** the sites of a category, other than the smaller ones shown after the categories */
export function members(category: Category) {
	return sites.filter((site) => site.category === category && !more.includes(site));
}
