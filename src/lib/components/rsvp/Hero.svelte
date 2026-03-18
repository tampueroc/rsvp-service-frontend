<script lang="ts">
	let { title, text }: { title: string; text: string } = $props();
</script>

<header class="hero">
	<p class="eyebrow">You're Invited</p>
	<h1>{title}</h1>
	<p class="hero-text">{text}</p>
</header>
