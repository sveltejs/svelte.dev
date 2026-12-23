// Browser-only. The last answer to "private apps?", so the next login offers the same.

const KEY = 'atproto-private';

export function wants_private() {
	return localStorage.getItem(KEY) !== '0';
}

export function remember_private(wanted: boolean) {
	localStorage.setItem(KEY, wanted ? '1' : '0');
}
