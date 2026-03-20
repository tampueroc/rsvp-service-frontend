export type View = 'lookup' | 'party' | 'respond' | 'success';

export type AttendanceValue = '' | 'true' | 'false';

export type ApiErrorPayload =
	| string
	| {
			detail?: string;
			error?: string;
			code?: string;
			message?: string;
	  }
	| null;

export type GuestResponse = {
	is_attending?: boolean | null;
	meal_choice?: string;
	dietary_requirements?: string;
	notes?: string;
};

export type Guest = {
	id: string;
	first_name: string;
	last_name: string;
	is_undefined_guest?: boolean;
	is_primary: boolean;
	can_lookup?: boolean;
	response?: GuestResponse | null;
};

export type Party = {
	party_public_id: string;
	display_name: string;
	guests: Guest[];
	notes?: string;
	rsvp_status?: string;
	submitted_at?: string | null;
	is_locked?: boolean;
};

export type TokenResponse = {
	access_token: string;
	party_public_id: string;
};

export type SubmitResponse = {
	message?: string;
};

export type GuestFormState = {
	id: string;
	firstName: string;
	lastName: string;
	isAttending: AttendanceValue;
	mealChoice: string;
	dietaryRequirements: string;
};
