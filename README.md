# RSVP Service Svelte

SvelteKit frontend for the RSVP flow in `reference/`.

## Environment

Create `.env` from `.env.example` and set:

```bash
PUBLIC_API_BASE_URL=https://91nn1crftd.execute-api.us-east-1.amazonaws.com
PUBLIC_GENERATE_TOKEN_HEADER=czAPGomhP3M57B3rdXQgR1zO3XbK0k
```

`PUBLIC_API_BASE_URL` is required.

`PUBLIC_GENERATE_TOKEN_HEADER` is optional. Leave it empty to omit the `x-generate-token` header.

## Development

```bash
pnpm install
pnpm dev
```

## Checks

```bash
pnpm check
```
