# Arc Testnet Auction Platform (React + Node.js)

A full-stack, blockchain-integrated auction marketplace designed for **Arc Testnet**.

- Chain ID: **5042002**
- RPC: **https://arc-testnet.drpc.org**
- Auction Contract: **0x89b11EaF4F2F8d4C1252561Fa967BB30EbB2488b**

This repo contains:

- `frontend/` – React (Vite + TypeScript) app
- `backend/` – Node.js (Express + TypeScript) API + Socket.IO realtime server
- `docker-compose.yml` – Postgres + backend + frontend

## Quick start (Docker)

1. Copy env files:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

2. Start services:

```bash
docker compose up --build
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:4000
- WebSocket: ws://localhost:4000

## Local development

```bash
npm install
npm run dev
```

> You can also run workspaces separately:
>
> - `npm run dev --workspace backend`
> - `npm run dev --workspace frontend`

## Backend

- Express API under `/api/*`
- Socket.IO server for realtime bid feed + outbid notifications
- PostgreSQL persistence (migrations under `backend/migrations`)

### Database migrations

```bash
npm run db:migrate --workspace backend
```

## Frontend

- Wallet connection: MetaMask + WalletConnect (wagmi)
- Routes:
  - `/` browse auctions
  - `/auctions/:id` auction detail + live bids
  - `/create` create auction wizard
  - `/dashboard` user dashboard
  - `/admin` admin panel

## Notes

- Smart contract integration is implemented through `ethers` in the backend service layer.
- For production, you should move bid/auction creation transactions to the client wallet and/or use a dedicated relayer.

---

The original `Monad-Whitepaper-_1_.pdf` is kept in the repository root.
