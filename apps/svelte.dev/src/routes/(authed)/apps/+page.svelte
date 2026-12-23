<script lang="ts">
	import AppList from './AppList.svelte';

	let { data } = $props();

	let counts: Record<string, string> = $derived(data.counts);

	$effect(() => {
		const { private_count, counts: current } = data;
		private_count?.then((count) => {
			// a newer load may have answered first
			if (data.private_count === private_count) counts = { ...current, 'atproto-private': count };
		});
	});
</script>

<svelte:head>
	<title>Your apps • Svelte</title>
</svelte:head>

<AppList
	accounts={data.accounts}
	destination={data.destination}
	owner={null}
	apps={data.apps}
	next={data.next}
	search={data.search}
	tab={data.tab}
	{counts}
	error={data.error}
	loading={data.loading}
/>
