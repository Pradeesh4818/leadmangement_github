# WELCOME CRM — Standalone UI (Mock Data & Local Cache Store)

Pure frontend React + TypeScript + Ant Design CRM workspace running 100% in the browser using realistic seeded mock data, mock JWT/RBAC authentication, and a `localStorage` cache store (no external backend or database required).

## Quick Start

```bash
npm install
npm run dev
```

## Demo Accounts (Mock Login)

| Role | Email | Password |
| :--- | :--- | :--- |
| System Administrator (`ADMIN`) | `admin@welcometech.qa` | `Admin@12345` |
| Sales Manager (`MANAGER`) | `manager@welcometech.qa` | `Manager@12345` |
| Sales Representative (`SALES_EMPLOYEE`) | `test.rep1@welcometech.qa` | `Password123!` |

All edits (Leads, Tasks, Companies, Contacts, Deals, Quotations, Tickets, Notifications, Email Settings, and Theme Preferences) persist locally in browser `localStorage` (`welcome_crm_mock_db_v1`). Use **Reset Demo Cache** on the sign-in screen to restore initial sample data at any time.
