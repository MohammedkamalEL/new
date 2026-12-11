# حقك تعرف

**حقك تعرف** is an Arabic, right-to-left prototype for recording traffic violations and following their payment and review lifecycle. It uses a PostgreSQL database and is intended for demonstration; payments are simulated, not processed by a payment provider.

## Features

- Record violations using predefined fine amounts.
- Search violations by reference number or vehicle plate.
- Demonstrate idempotent payment, issue a QR-code receipt, and verify receipts.
- Submit and review objections.
- View administrative statistics, anomaly alerts, and audit-log integrity checks.

## Application routes

| Route | Purpose |
| --- | --- |
| `/` | Entry page |
| `/officer` | Record violations |
| `/citizen` | Search for violations |
| `/citizen/[ref]` | View a violation, simulate payment, or submit an objection |
| `/receipt/[no]` | View a payment receipt and its QR code |
| `/verify` | Verify a receipt |
| `/admin` | View statistics and integrity checks |
| `/admin/objections` | Review objections |
| `/admin/audit` | Browse the audit log |

## Requirements

- Node.js
- pnpm (the project specifies its version in `package.json`)
- PostgreSQL 15 or newer

## Setup

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Copy `.env.example` to `.env` and set `DATABASE_URL` to your PostgreSQL connection string.

3. Generate the Prisma client, create/update the database schema, and load demo data:

   ```bash
   pnpm exec prisma generate
   pnpm exec prisma db push
   pnpm exec prisma db seed
   ```

   The seed adds predefined fine types and, if no violations exist, two sample violations (`TRF-1001` and `TRF-1002`).

4. Start the development server:

   ```bash
   pnpm dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the Next.js development server |
| `pnpm build` | Create a production build |
| `pnpm start` | Serve the production build |
| `pnpm lint` | Run ESLint |
| `pnpm test` | Run unit tests |

## Technology

- Next.js 16 and React 19
- TypeScript and Tailwind CSS 4
- Prisma ORM with the PostgreSQL adapter

## Prototype limitations

Payments are simulated and no payment provider is integrated. The prototype also does not provide production authentication or authorization. Do not expose it publicly or use it to process real payments without adding appropriate access controls and payment infrastructure.
