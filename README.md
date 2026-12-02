# Bosch Training Bank (Demo)

A tiny **real-time banking web app** for Azure DevOps / GitHub training.
Demo only – not a real bank. No external packages needed (pure Node.js 18+).

## Features
- 4 seeded accounts with live balances
- Deposit, withdraw, transfer (with validation: insufficient funds, same account, negative amounts)
- **Real-time** transaction feed via Server-Sent Events (all open browsers update instantly)
- Built-in simulator posts a random transfer every 4 s (set `SIMULATE=false` to turn off)
- 8 unit tests (`node:test`)
- `azure-pipelines.yml`: test → smoke-run → artifact → optional deploy to Azure App Service

## Run locally
```bash
npm test      # run unit tests
npm start     # open http://localhost:3000
```

## Project structure
```
server.js            web server + REST API + live stream
src/bank.js          banking logic (unit-tested)
public/              web page (index.html, app.js, styles.css)
test/bank.test.js    unit tests
azure-pipelines.yml  Azure DevOps CI/CD
```

## API
| Method | Path | Body |
|---|---|---|
| GET | /api/health | – |
| GET | /api/accounts | – |
| GET | /api/transactions | – |
| GET | /api/stream | – (SSE live feed) |
| POST | /api/deposit | `{ "account": "ACC1001", "amount": 500 }` |
| POST | /api/withdraw | `{ "account": "ACC1001", "amount": 200 }` |
| POST | /api/transfer | `{ "from": "ACC1001", "to": "ACC1002", "amount": 1000 }` |
