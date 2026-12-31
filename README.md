# XZSYNC Gacha — Textbee

Local-only selection of explicitly configured SIM numbers you own. Textbee checks registered Android device health; it does not issue new numbers. No public SMS or OTP inbox is exposed. API disabled on Vercel until private authentication is implemented.

Register your Android phone at https://app.textbee.dev and enable Receive SMS and heartbeats. Generate an API key and get the registered device ID in the dashboard. In Termux, run:

```sh
read -s -p 'Textbee API key: ' TEXTBEE_API_KEY; echo
export TEXTBEE_API_KEY
read -r -p 'SIM entries JSON: ' TEXTBEE_NUMBERS
export TEXTBEE_NUMBERS
PORT=8080 node server.js
```

JSON entries are objects with country (ISO alpha-2), number (E.164), deviceId and simSlotIndex (0 for first SIM), in an array. Use your own registered SIM details. The server checks the active device and slot but cannot independently verify the configured number. Open http://localhost:8080. View incoming messages privately in Textbee dashboard. Keep credentials out of Git and chat. Node 18+. Free hosted plan supports one device; quotas and SIM costs may apply. Live account setup required. Older branch name retained for existing clones.
