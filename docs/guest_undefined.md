# Undefined Guest UX Contract

This document defines the backend contract for RSVP guest slots that do not yet have a real name.

## Purpose

Some parties can have extra guest slots that are allowed to be named later by the guest during RSVP.

Those guest slots are represented as undefined guests.

Rules:

- undefined guests have empty `first_name`
- undefined guests have empty `last_name`
- undefined guests have `is_undefined_guest = true`
- defined guests have `is_undefined_guest = false`
- only undefined guests may be assigned a new first and last name during RSVP submission

## Party Response Contract

Endpoint:

- `GET /v1/rsvp/party/{party_public_id}`

Each guest object includes:

```json
{
  "id": "guest-2",
  "first_name": "",
  "last_name": "",
  "is_undefined_guest": true,
  "is_primary": false,
  "can_rsvp": true,
  "response": null
}
```

Frontend interpretation:

- if `is_undefined_guest` is `false`, use the returned first and last name as read-only guest identity
- if `is_undefined_guest` is `true`, the frontend should treat that row as a guest slot that still needs a real name
- if `is_undefined_guest` is `true`, `first_name` and `last_name` should be expected to be empty strings until submitted

## Submit Request Contract

Endpoint:

- `POST /v1/rsvp/submit`

Each guest response may now include:

```json
{
  "guest_id": "guest-2",
  "first_name": "Alex",
  "last_name": "Guest",
  "is_attending": true,
  "meal_choice": "chicken",
  "dietary_requirements": "",
  "notes": ""
}
```

## Validation Rules

For defined guests:

- `first_name` and `last_name` must not be changed
- sending name fields for a defined guest returns `400 DEFINED_GUEST_NAME_UPDATE_NOT_ALLOWED`

For undefined guests:

- if guest is attending, both `first_name` and `last_name` are required
- if only one of `first_name` or `last_name` is sent, backend returns `400 UNDEFINED_GUEST_NAME_INCOMPLETE`
- if guest is attending and both names are missing, backend returns `400 UNDEFINED_GUEST_NAME_REQUIRED`
- if both names are sent, backend stores them on the guest record and flips `is_undefined_guest` to `false`

## Recommended Frontend UX

For each guest row:

- if `is_undefined_guest` is `false`, render the guest name as static text
- if `is_undefined_guest` is `true`, render editable `First Name` and `Last Name` inputs

Recommended submit behavior:

- if undefined guest is marked attending, require both fields in the UI before submit
- if undefined guest is not attending, name fields may remain blank
- after a successful submit, use the fresh `GET /party` response to reflect the persisted name and updated `is_undefined_guest` value

## Error Codes Relevant To This UX

- `400 DEFINED_GUEST_NAME_UPDATE_NOT_ALLOWED`
- `400 UNDEFINED_GUEST_NAME_INCOMPLETE`
- `400 UNDEFINED_GUEST_NAME_REQUIRED`

## Notes

- upload/import guarantees that each party has at least one fully defined guest with first and last name
- undefined guests are only for additional guest slots, not for the primary named guest in a party

