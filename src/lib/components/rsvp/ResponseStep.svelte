<script lang="ts">
	import { fade, fly } from 'svelte/transition';
	import type { Guest, GuestFormState, GuestResponse, Party } from '$lib/types/rsvp';

	type Props = {
		party: Party;
		editableGuests: Guest[];
		guestForms: GuestFormState[];
		partyNotes: string;
		submitFeedback: string;
		submitBusy: boolean;
		hasEditableGuests: boolean;
		onSubmit: (event: SubmitEvent) => void;
		onBack: () => void;
		onPartyNotesChange: (value: string) => void;
		onGuestFormChange: (id: string, key: keyof GuestFormState, value: string) => void;
		attendanceLabel: (response?: GuestResponse | null) => string;
	};

	let {
		party,
		editableGuests,
		guestForms,
		partyNotes,
		submitFeedback,
		submitBusy,
		hasEditableGuests,
		onSubmit,
		onBack,
		onPartyNotesChange,
		onGuestFormChange,
		attendanceLabel
	}: Props = $props();

	function getGuestForm(id: string) {
		return guestForms.find((entry) => entry.id === id);
	}

	function guestLabel(
		firstName: string,
		lastName: string,
		formFirstName: string | undefined,
		formLastName: string | undefined,
		isUndefinedGuest?: boolean
	) {
		const formName = `${formFirstName ?? ''} ${formLastName ?? ''}`.trim();
		const apiName = `${firstName} ${lastName}`.trim();
		return formName || apiName || (isUndefinedGuest ? 'Guest to be named' : 'Guest');
	}
</script>

<section
	class="panel"
	in:fly={{ y: 12, duration: 220, opacity: 0.2 }}
	out:fade={{ duration: 160 }}
>
	<div class="panel-heading">
		<h2>Your response</h2>
	</div>
	<p class="section-copy">
		Let us know who will be attending and share any meal or dietary notes.
	</p>
	<form class="stack" onsubmit={onSubmit}>
		<label>
			A note for the hosts
			<textarea
				rows="3"
				disabled={Boolean(party.is_locked)}
				oninput={(event) => onPartyNotesChange((event.currentTarget as HTMLTextAreaElement).value)}
			>{partyNotes}</textarea>
		</label>
		<p class="section-copy section-copy-tight">Please respond for each guest below.</p>
		<div class="guest-list">
			{#each editableGuests as guest}
				{@const form = getGuestForm(guest.id)}
				<article class="guest-card">
					<header>
						<div>
							<h3>
								{guestLabel(
									guest.first_name,
									guest.last_name,
									form?.firstName,
									form?.lastName,
									guest.is_undefined_guest
								)}
							</h3>
							{#if guest.response?.is_attending !== undefined}
								<div class="guest-meta">Current response: {attendanceLabel(guest.response)}</div>
							{/if}
						</div>
					</header>
					<div class="guest-grid">
						{#if guest.is_undefined_guest}
							<label>
								First name
								<input
									value={form?.firstName ?? ''}
									disabled={Boolean(party.is_locked)}
									oninput={(event) =>
										onGuestFormChange(
											guest.id,
											'firstName',
											(event.currentTarget as HTMLInputElement).value
										)}
								/>
							</label>
							<label>
								Last name
								<input
									value={form?.lastName ?? ''}
									disabled={Boolean(party.is_locked)}
									oninput={(event) =>
										onGuestFormChange(
											guest.id,
											'lastName',
											(event.currentTarget as HTMLInputElement).value
										)}
								/>
							</label>
						{/if}
						<label>
							Attending *
							<select
								value={form?.isAttending ?? ''}
								disabled={Boolean(party.is_locked)}
								onchange={(event) =>
									onGuestFormChange(
										guest.id,
										'isAttending',
										(event.currentTarget as HTMLSelectElement).value
									)}
							>
								<option value="">Select attendance</option>
								<option value="true">Attending</option>
								<option value="false">Not attending</option>
							</select>
						</label>
						<label>
							Dinner selection
							<span class="guest-meta">Food selections below:</span>
							<select
								value={form?.mealChoice ?? ''}
								disabled={Boolean(party.is_locked)}
								onchange={(event) =>
									onGuestFormChange(
										guest.id,
										'mealChoice',
										(event.currentTarget as HTMLSelectElement).value
									)}
							>
								<option value="">Select a dinner</option>
								<option value="Wild-Caught Alaskan Salmon">Wild-Caught Alaskan Salmon</option>
								<option value="Napa Viognier–Braised Bone-In Chicken">
									Napa Viognier–Braised Bone-In Chicken
								</option>
								<option value="Hand-Cut Filet Mignon">Hand-Cut Filet Mignon</option>
							</select>
						</label>
						<label class="full">
							Dietary requirements
							<textarea
								rows="2"
								disabled={Boolean(party.is_locked)}
								oninput={(event) =>
									onGuestFormChange(
										guest.id,
										'dietaryRequirements',
										(event.currentTarget as HTMLTextAreaElement).value
									)}>{form?.dietaryRequirements ?? ''}</textarea
							>
						</label>
					</div>
				</article>
			{/each}
		</div>
		<div class="actions">
			<button type="button" class="ghost-button" onclick={onBack}>Back</button>
			<button type="submit" class="primary-button" disabled={!hasEditableGuests || submitBusy}>
				{#if party.is_locked}
					Responses are closed
				{:else if submitBusy}
					Submitting...
				{:else}
					Submit RSVP
				{/if}
			</button>
		</div>
	</form>
	{#if submitFeedback}
		<p class="feedback">{submitFeedback}</p>
	{/if}
</section>
