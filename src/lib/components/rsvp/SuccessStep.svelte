<script lang="ts">
	import { fade, fly } from 'svelte/transition';

	type Props = {
		displayName: string;
		message: string;
		onDone: () => void;
	};

	let { displayName, message, onDone }: Props = $props();
</script>

<section
	class="panel"
	in:fly={{ y: 12, duration: 220, opacity: 0.2 }}
	out:fade={{ duration: 160 }}
>
	<div class="panel-heading">
		<h2>Thank you</h2>
	</div>
	<p class="section-copy">{message}</p>
	<div class="summary-grid summary-grid-single">
		<article class="summary-card">
			<span>Invitation</span>
			<strong>{displayName}</strong>
		</article>
	</div>
	<div class="actions">
		<button type="button" class="primary-button" onclick={onDone}>Done</button>
	</div>
</section>
