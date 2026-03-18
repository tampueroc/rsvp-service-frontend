<script lang="ts">
	import { fade, fly } from 'svelte/transition';

	type Props = {
		firstName: string;
		lastName: string;
		lookupError: string;
		tokenBusy: boolean;
		onSubmit: (event: SubmitEvent) => void;
		onFirstNameChange: (value: string) => void;
		onLastNameChange: (value: string) => void;
	};

	let { firstName, lastName, lookupError, tokenBusy, onSubmit, onFirstNameChange, onLastNameChange }: Props =
		$props();
</script>

<section
	class="panel"
	in:fly={{ y: 12, duration: 220, opacity: 0.2 }}
	out:fade={{ duration: 160 }}
>
	<div class="panel-heading">
		<h2>Enter your name</h2>
	</div>
	<form class="stack" onsubmit={onSubmit}>
		<label>
			First name
			<input
				value={firstName}
				type="text"
				autocomplete="given-name"
				required
				oninput={(event) => onFirstNameChange((event.currentTarget as HTMLInputElement).value)}
			/>
		</label>
		<label>
			Last name
			<input
				value={lastName}
				type="text"
				autocomplete="family-name"
				required
				oninput={(event) => onLastNameChange((event.currentTarget as HTMLInputElement).value)}
			/>
		</label>
		<button type="submit" class="primary-button" disabled={tokenBusy}>
			{tokenBusy ? 'Looking up...' : 'Continue'}
		</button>
	</form>
	{#if lookupError}
		<p class="feedback">{lookupError}</p>
	{/if}
</section>
