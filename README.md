# BOL BILL — Voice-first Udhaar Ledger

BOL BILL is a working prototype of a voice-first credit ledger for Indian kirana shops. It lets a shopkeeper record customer credit, record payments, check balances, and review the day's activity without navigating a complicated accounting workflow.

## Run locally (Windows PowerShell, macOS, or Linux)

Requirements: Node.js 20+ and npm.

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`). For microphone input, use a supported browser such as Chrome and allow microphone access. The text command field is available as a fallback.

## Run with Docker

Requirements: Docker Desktop with Docker Compose.

```powershell
docker compose up --build
```

Open **http://localhost:3000**. Stop with `Ctrl+C`, then run `docker compose down`.

The Docker image builds the frontend and serves it with Nginx on port 3000. No API keys or `.env` file are needed to start the app.

## Try the prototype

The app starts with sample customers and ledger entries. Try these commands from the Voice Assistant screen (click a suggested command or type it):

- `Ramesh ke account mein 240 rupaye udhaar likho`
- `Sita paid 300 rupees`
- `How much does Ramesh owe?`

For a new financial entry, BOL BILL displays a confirmation. The transaction is saved only after selecting **Confirm & save**. Customer balances are calculated from the transaction history.

## Features

- Voice input using the browser Web Speech API, with Hindi/Hinglish, Telugu, and English (India) language choices.
- Text-command fallback if speech recognition is unavailable.
- Confirmation before voice-created transactions are saved.
- Customer list, customer details, and outstanding balances.
- Credit and payment ledger with search, filters, and undo/delete confirmation.
- Daily summary of credit, payments, and outstanding amounts.
- Local persistence using browser LocalStorage.
- Responsive layout for desktop and mobile.

## Prototype limitations (intentional and transparent)

- Data is stored in the current browser on the current device. This prototype does not provide cloud sync, multi-device access, authentication, or encrypted server storage.
- Speech recognition support and language quality depend on the browser and its speech service. It may require an internet connection and microphone permission.
- WhatsApp reminders are not sent by this prototype. The summary screen clearly identifies this limitation.
- The prototype uses seeded sample data. Reset demo data restores the original sample records.

## Project structure

```text
bol-bill/
├── src/
│   ├── main.jsx
│   └── styles.css
├── .env.example
├── .dockerignore
├── .gitignore
├── Dockerfile
├── docker-compose.yml
├── index.html
├── package.json
├── README.md
└── vite.config.js
```

## Environment variables

No environment variables are required. `.env.example` is included to make that explicit.

## License

Prototype source code for the India Runs on Voice hackathon submission.

## Version 2 — Midnight Mint

New counter workflow: batch previews, ambiguous customer selection, session context, spoken confirmation, pending amount correction, duplicate and overpayment warnings, append-only reversals, spoken daily briefing and copyable reminder drafts. Use the daylight toggle in the header. Example commands:

- Ramesh Kumar 240 credit
- No, 240 kaadhu 340 (while preview is pending)
- Confirm
- He paid 200
- Ramesh 150 credit (choose the intended customer)
- Ramesh Kumar 200 credit, Sita 150 credit
- Aaj ka hisaab batao
- Ramesh Kumar reminder
- Undo last entry

This is a local-device prototype, not a production financial system. Recognition uses the browser's speech service and may require internet. Tap the microphone again for each spoken turn; typed commands are always available. Language parsing is rule-based, not unrestricted natural language. Reminder drafts are not sent. No cloud sync or authentication is implemented. Demo customer details are fictional; do not use real financial data. Version 2 uses a separate local storage key from version 1.
