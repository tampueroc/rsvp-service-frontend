<svelte:options runes={true} />

<script lang="ts">
	import { env } from '$env/dynamic/public';
	import Hero from '$lib/components/rsvp/Hero.svelte';
	import LookupStep from '$lib/components/rsvp/LookupStep.svelte';
	import PartyStep from '$lib/components/rsvp/PartyStep.svelte';
	import ResponseStep from '$lib/components/rsvp/ResponseStep.svelte';
	import SuccessStep from '$lib/components/rsvp/SuccessStep.svelte';
	import '$lib/styles/rsvp.css';
	import type {
		ApiErrorPayload,
		AttendanceValue,
		GuestFormState,
		GuestResponse,
		Party,
		SubmitResponse,
		TokenResponse,
		View
	} from '$lib/types/rsvp';

	const API_BASE = env.PUBLIC_API_BASE_URL;
	const GENERATE_TOKEN_HEADER = env.PUBLIC_GENERATE_TOKEN_HEADER;
	const RSVP_CONTACT_PHONE = '+1 (00) 00000 0000';

	const viewCopy: Record<View, { title: string; text: string }> = {
		lookup: {
			title: 'Find your invitation.',
			text: 'Enter the first and last name from the invitation to continue.'
		},
		party: {
			title: 'Review your party.',
			text: 'Take a quick look at the names on your invitation before moving on.'
		},
		respond: {
			title: 'Share your RSVP.',
			text: 'Tell us who will be attending and add any meal or dietary details.'
		},
		success: {
			title: 'Thank you.',
			text: 'Your response has been saved.'
		}
	};

	const ERROR_MESSAGES: Record<string, string> = {
		GUEST_NOT_FOUND: "We couldn't find an invitation matching that name.",
		DEFINED_GUEST_NAME_UPDATE_NOT_ALLOWED: 'Named guests cannot be renamed here.',
		ATTENDANCE_REQUIRED: 'Please choose whether each guest will be attending.',
		UNDEFINED_GUEST_NAME_INCOMPLETE:
			'Please enter both a first and last name for any additional guest attending.',
		UNDEFINED_GUEST_NAME_REQUIRED:
			'Please enter a first and last name for any additional guest attending.'
	};

	let token = $state('');
	let party = $state<Party | null>(null);
	let activeView = $state<View>('lookup');
	let submitResult = $state<SubmitResponse | null>(null);

	let firstName = $state('');
	let lastName = $state('');
	let partyNotes = $state('');
	let lookupError = $state('');
	let partyError = $state('');
	let submitFeedback = $state('');
	let tokenBusy = $state(false);
	let submitBusy = $state(false);
	let guestForms = $state<GuestFormState[]>([]);

	const currentCopy = $derived(viewCopy[activeView]);
	const alreadySubmitted = $derived(
		party ? party.rsvp_status === 'submitted' || Boolean(party.submitted_at) : false
	);
	const editableGuests = $derived(party?.guests ?? []);
	const hasEditableGuests = $derived(Boolean(editableGuests.length) && !party?.is_locked);

	function toAttendanceValue(value: boolean | null | undefined): AttendanceValue {
		if (value === true) {
			return 'true';
		}

		if (value === false) {
			return 'false';
		}

		return '';
	}

	function syncGuestForms(nextParty: Party) {
		guestForms = nextParty.guests.map((guest) => ({
				id: guest.id,
				firstName: guest.first_name ?? '',
				lastName: guest.last_name ?? '',
				isAttending: toAttendanceValue(guest.response?.is_attending),
				mealChoice: guest.response?.meal_choice ?? '',
				dietaryRequirements: guest.response?.dietary_requirements ?? ''
			}));
		partyNotes = nextParty.notes ?? '';
	}

	function extractApiErrorCode(payload: ApiErrorPayload) {
		if (!payload || typeof payload === 'string') {
			return '';
		}

		return payload.detail || payload.error || payload.code || '';
	}

	function tryParseJson(value: unknown) {
		if (typeof value !== 'string') {
			return value;
		}

		const trimmed = value.trim();

		if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) {
			return value;
		}

		try {
			return JSON.parse(trimmed);
		} catch {
			return value;
		}
	}

	function formatApiError(response: Response, payload: ApiErrorPayload) {
		const errorCode = extractApiErrorCode(payload);

		if (errorCode && ERROR_MESSAGES[errorCode]) {
			return ERROR_MESSAGES[errorCode];
		}

		if (typeof payload === 'string' && payload.trim()) {
			return payload;
		}

		if (payload && typeof payload === 'object') {
			if (typeof payload.message === 'string' && payload.message.trim()) {
				return payload.message;
			}

			if (typeof payload.detail === 'string' && payload.detail.trim()) {
				return payload.detail;
			}

			if (typeof payload.error === 'string' && payload.error.trim()) {
				return payload.error;
			}
		}

		return `${response.status} ${response.statusText}`;
	}

	function normalizeErrorMessage(error: unknown) {
		if (error instanceof Error) {
			return normalizeErrorMessage(error.message);
		}

		const parsedError = tryParseJson(error);

		if (parsedError && typeof parsedError === 'object') {
			const mappedCode = extractApiErrorCode(parsedError as ApiErrorPayload);

			if (mappedCode && ERROR_MESSAGES[mappedCode]) {
				return ERROR_MESSAGES[mappedCode];
			}

			if ('message' in parsedError && typeof parsedError.message === 'string' && parsedError.message.trim()) {
				return parsedError.message;
			}

			if ('detail' in parsedError && typeof parsedError.detail === 'string' && parsedError.detail.trim()) {
				return ERROR_MESSAGES[parsedError.detail] || parsedError.detail;
			}

			if ('error' in parsedError && typeof parsedError.error === 'string' && parsedError.error.trim()) {
				return parsedError.error;
			}
		}

		if (typeof parsedError === 'string' && parsedError.trim()) {
			return ERROR_MESSAGES[parsedError] || parsedError;
		}

		return 'Something went wrong. Please try again.';
	}

	async function apiFetch(path: string, options: RequestInit = {}) {
		if (!API_BASE) {
			throw new Error('Missing PUBLIC_API_BASE_URL environment variable.');
		}

		const headers = new Headers(options.headers || {});

		if (!headers.has('Content-Type') && options.body) {
			headers.set('Content-Type', 'application/json');
		}

		if (token && !headers.has('Authorization')) {
			headers.set('Authorization', `Bearer ${token}`);
		}

		const response = await fetch(`${API_BASE}${path}`, {
			...options,
			headers
		});

		const contentType = response.headers.get('content-type') || '';
		const rawPayload = contentType.includes('application/json')
			? await response.json()
			: await response.text();
		const payload = tryParseJson(rawPayload) as ApiErrorPayload;

		if (!response.ok) {
			throw new Error(formatApiError(response, payload));
		}

		return payload;
	}

	function buildTokenHeaders(): Record<string, string> {
		if (!GENERATE_TOKEN_HEADER) {
			return {};
		}

		return {
			'x-generate-token': GENERATE_TOKEN_HEADER
		};
	}

	async function loadParty(partyPublicId: string) {
		const response = (await apiFetch(`/v1/rsvp/party/${partyPublicId}`)) as Party;
		party = response;
		syncGuestForms(response);
	}

	function resetFlow() {
		token = '';
		party = null;
		submitResult = null;
		activeView = 'lookup';
		firstName = '';
		lastName = '';
		partyNotes = '';
		lookupError = '';
		partyError = '';
		submitFeedback = '';
		tokenBusy = false;
		submitBusy = false;
		guestForms = [];
	}

	function updateGuestForm(id: string, key: keyof GuestFormState, value: string) {
		guestForms = guestForms.map((guestForm) =>
			guestForm.id === id ? { ...guestForm, [key]: value } : guestForm
		);
	}

	function validateUndefinedGuestNames() {
		for (const guest of editableGuests) {
			const form = guestForms.find((entry) => entry.id === guest.id);

			if (!form || form.isAttending === '') {
				return ERROR_MESSAGES.ATTENDANCE_REQUIRED;
			}
		}

		for (const guest of editableGuests) {
			if (!guest.is_undefined_guest) {
				continue;
			}

			const form = guestForms.find((entry) => entry.id === guest.id);
			const isAttending = form?.isAttending === 'true';
			const firstNameValue = form?.firstName.trim() ?? '';
			const lastNameValue = form?.lastName.trim() ?? '';

			if (!isAttending) {
				continue;
			}

			if (!firstNameValue && !lastNameValue) {
				return ERROR_MESSAGES.UNDEFINED_GUEST_NAME_REQUIRED;
			}

			if (!firstNameValue || !lastNameValue) {
				return ERROR_MESSAGES.UNDEFINED_GUEST_NAME_INCOMPLETE;
			}
		}

		return '';
	}

	function buildSubmitPayload() {
		if (!party) {
			return null;
		}

		return {
			party_public_id: party.party_public_id,
			notes: partyNotes,
			responses: editableGuests.map((guest) => {
				const form = guestForms.find((entry) => entry.id === guest.id);
				const firstNameValue = form?.firstName.trim() ?? '';
				const lastNameValue = form?.lastName.trim() ?? '';
				const response: Record<string, string | boolean | null> = {
					guest_id: guest.id,
					is_attending: form?.isAttending === 'true',
					meal_choice: form?.mealChoice ?? '',
					dietary_requirements: form?.dietaryRequirements ?? '',
					notes: ''
				};

				if (guest.is_undefined_guest && firstNameValue && lastNameValue) {
					response.first_name = firstNameValue;
					response.last_name = lastNameValue;
				}

				return response;
			})
		};
	}

	async function handleLookupSubmit(event: SubmitEvent) {
		event.preventDefault();
		lookupError = '';
		partyError = '';
		tokenBusy = true;

		try {
			const payload = {
				first_name: firstName,
				last_name: lastName
			};
			const tokenResponse = (await apiFetch('/v1/rsvp/token', {
				method: 'POST',
				headers: buildTokenHeaders(),
				body: JSON.stringify(payload)
			})) as TokenResponse;

			token = tokenResponse.access_token;
			await loadParty(tokenResponse.party_public_id);
			activeView = 'party';
		} catch (error) {
			lookupError = normalizeErrorMessage(error);
		} finally {
			tokenBusy = false;
		}
	}

	function handleContinueToRsvp() {
		if (!party) {
			partyError = 'Unable to load invitation details.';
			return;
		}

		if (party.is_locked || alreadySubmitted) {
			return;
		}

		partyError = '';
		submitFeedback = '';
		activeView = 'respond';
	}

	function handleBackToParty() {
		submitFeedback = '';
		activeView = 'party';
	}

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();

		if (!party) {
			submitFeedback = 'Unable to submit without an invitation.';
			return;
		}

		const payload = buildSubmitPayload();

		if (!payload) {
			submitFeedback = 'Unable to build the RSVP.';
			return;
		}

		const validationError = validateUndefinedGuestNames();

		if (validationError) {
			submitFeedback = validationError;
			return;
		}

		submitFeedback = '';
		submitBusy = true;

		try {
			const response = (await apiFetch('/v1/rsvp/submit', {
				method: 'POST',
				body: JSON.stringify(payload)
			})) as SubmitResponse;

			submitResult = response;
			await loadParty(party.party_public_id);
			activeView = 'success';
		} catch (error) {
			submitFeedback = normalizeErrorMessage(error);
		} finally {
			submitBusy = false;
		}
	}

	function responseSummary(response?: GuestResponse | null) {
		if (!response) {
			return 'No response on file';
		}

		return [
			response.is_attending === true
				? 'Attending'
				: response.is_attending === false
					? 'Not attending'
					: 'No attendance set',
			response.meal_choice ? `Meal: ${response.meal_choice}` : ''
		]
			.filter(Boolean)
			.join(' • ');
	}

	function attendanceLabel(response?: GuestResponse | null) {
		if (response?.is_attending === true) {
			return 'Attending';
		}

		if (response?.is_attending === false) {
			return 'Not attending';
		}

		return 'No attendance set';
	}

</script>

<svelte:head>
	<title>RSVP</title>
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<link
		href="https://fonts.googleapis.com/css2?family=Playfair+Display+SC:wght@400;700&display=swap"
		rel="stylesheet"
	/>
</svelte:head>

<div class="page-shell">
	<Hero title={currentCopy.title} text={currentCopy.text} />

	<main class="flow-shell">
		{#if activeView === 'lookup'}
			<LookupStep
				firstName={firstName}
				lastName={lastName}
				lookupError={lookupError}
				tokenBusy={tokenBusy}
				onSubmit={handleLookupSubmit}
				onFirstNameChange={(value) => (firstName = value)}
				onLastNameChange={(value) => (lastName = value)}
			/>
		{/if}

		{#if activeView === 'party' && party}
			<PartyStep
				party={party}
				alreadySubmitted={alreadySubmitted}
				partyError={partyError}
				contactPhone={RSVP_CONTACT_PHONE}
				onReset={resetFlow}
				onContinue={handleContinueToRsvp}
				responseSummary={responseSummary}
			/>
		{/if}

		{#if activeView === 'respond' && party}
			<ResponseStep
				party={party}
				editableGuests={editableGuests}
				guestForms={guestForms}
				partyNotes={partyNotes}
				submitFeedback={submitFeedback}
				submitBusy={submitBusy}
				hasEditableGuests={hasEditableGuests}
				onSubmit={handleSubmit}
				onBack={handleBackToParty}
				onPartyNotesChange={(value) => (partyNotes = value)}
				onGuestFormChange={updateGuestForm}
				attendanceLabel={attendanceLabel}
			/>
		{/if}

		{#if activeView === 'success' && party}
			<SuccessStep
				displayName={party.display_name}
				message={submitResult?.message || 'Your RSVP has been received.'}
				onDone={resetFlow}
			/>
		{/if}
	</main>
</div>
