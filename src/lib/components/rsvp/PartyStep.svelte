<script lang="ts">
	import { fade, fly } from 'svelte/transition';
	import type { GuestResponse, Party } from '$lib/types/rsvp';

	type Props = {
		party: Party;
		alreadySubmitted: boolean;
		partyError: string;
		contactPhone: string;
		onReset: () => void;
		onContinue: () => void;
		responseSummary: (response?: GuestResponse | null) => string;
	};

	let {
		party,
		alreadySubmitted,
		partyError,
		contactPhone,
		onReset,
		onContinue,
		responseSummary
	}: Props = $props();
</script>

<section
	class="panel"
	in:fly={{ y: 12, duration: 220, opacity: 0.2 }}
	out:fade={{ duration: 160 }}
>
	<div class="panel-heading">
		<h2>Your party</h2>
	</div>
	{#if alreadySubmitted}
		<p class="notice">
			We already have your RSVP. If you need to make any changes, please contact {contactPhone}.
		</p>
	{/if}
	<p class="section-copy">Please confirm the names in your invitation before continuing.</p>
	<div class="summary-grid summary-grid-single">
		<article class="summary-card">
			<span>Invitation</span>
			<strong>{party.display_name}</strong>
		</article>
	</div>
	<div class="guest-list compact-list">
		{#each party.guests as guest}
			<article class="guest-card">
				<header>
					<div>
						<h3>{guest.first_name} {guest.last_name}</h3>
					</div>
				</header>
				{#if guest.response}
					<p class="inline-note">Current response: {responseSummary(guest.response)}</p>
				{:else}
					<p class="inline-note">No response on file</p>
				{/if}
			</article>
		{/each}
	</div>
	<div class="actions">
		<button type="button" class="ghost-button" onclick={onReset}>Start over</button>
		<button
			type="button"
			class="primary-button"
			disabled={Boolean(party.is_locked) || alreadySubmitted}
			onclick={onContinue}
		>
			{#if party.is_locked}
				Responses are closed
			{:else if alreadySubmitted}
				RSVP already received
			{:else}
				Continue
			{/if}
		</button>
	</div>
	{#if partyError}
		<p class="feedback">{partyError}</p>
	{/if}
</section>
