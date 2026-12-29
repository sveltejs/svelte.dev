<script>
	let user = $state({
		firstname: 'Ada',
		lastname: 'Lovelace'
	});
</script>

<input bind:value={user.firstname} />
<input bind:value={user.lastname} />

{$inspect(user)}

<h1>Hello {user.firstname}!</h1>
