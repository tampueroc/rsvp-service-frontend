# RSVP Service Frontend

Static single-page frontend for the RSVP Service API at:

`https://91nn1crftd.execute-api.us-east-1.amazonaws.com`

Included flows:

- `GET /health`
- `POST /v1/rsvp/token`
- `GET /v1/rsvp/party/{party_public_id}`
- `POST /v1/rsvp/submit`

Excluded by request:

- `POST /v1/admin/guests/upload`

## Headers

The live OpenAPI spec currently defines an optional `x-generate-token` header on:

- `POST /v1/rsvp/token`

The frontend exposes that in code as `GENERATE_TOKEN_HEADER` in [app.js](/Users/tampueroc/Code/Personal/rsvp-service-frontend/app.js). Leave it empty to omit the header, or set it to a string value when needed.

The API's current CORS response headers allow:

- `authorization`
- `content-type`
- `x-generate-token`
- `x-upload-token`

## Run locally

Because this is a plain static frontend, any local file server works. For example:

```bash
python3 -m http.server 4173
```

Then open `http://localhost:4173`.
