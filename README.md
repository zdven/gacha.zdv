# XZSYNC Gacha

Public-number selection uses the Shelex API. Shared public numbers are not assigned exclusively, and no private SMS or OTP inbox is provided. Use only for authorized testing. Availability depends on the upstream provider. No generated or simulated number fallback.

## Termux

Node.js 18+ is required.

```sh
node server.js
```

Open http://localhost:3000.

## Vercel

The existing static page and `api/public-number.js` use same-origin requests. `SHELEX_API_BASE` is optional for an authorized self-hosted instance. Live upstream availability and Vercel deployment have not been verified.
