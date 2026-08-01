# NightShield

**Multi-Spectral Threat Detection System**

NightShield is a military-grade tactical operations dashboard for real-time drone, human, and vehicle threat detection. It features a secure operator login system, a realtime multi-sensor camera feed (RGB / Thermal / Fusion), a live tactical map with bearing-and-range tracking, an alert log, and an encrypted real-time agent communication channel where messages auto-convert to hexadecimal after 5 minutes.


## Features

### Authentication
- Secure operator login via Supabase Auth (email/password)
- Session persistence and auto-refresh
- Operator badge and logout in the top bar

### Tactical Dashboard
- **Sensor Panel** -- toggle thermal super-resolution, polarimetric imaging, sensor fusion, and bird discrimination; adjust confidence threshold; live system telemetry (FPS, model latency, CPU/GPU load, temperature)
- **Camera Feed** -- realtime RGB / Thermal / Fusion camera with animated threat bounding boxes and tracking overlays
- **Tactical Map** -- military grid map with base position, threat tracks, trails, bearing/range rings, and click-to-relocate base
- **Threat List** -- live list of all tracked contacts with classification, status, confidence, range, and bearing
- **Alert Log** -- timestamped system alerts (INFO / WARN / CRITICAL) for detections and status changes
- **Telemetry Bar** -- bottom bar with selected threat details, total detected, active threats, birds rejected, and system uptime

### Agent Live Chat (Encrypted)
- Real-time chat between all authenticated operators via Supabase Realtime
- Each message shows the sender's operator ID and timestamp
- A live countdown timer (T-5m down to T-1s) shows when each message will auto-encrypt
- After exactly 5 minutes, message content is permanently converted to hexadecimal format in the database
- Online agents list shows who has been active in the last 2 minutes
- Messages are stored in Supabase with Row Level Security (only authenticated operators can read/write)


## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + TypeScript |
| Build Tool | Vite 5 |
| Styling | Tailwind CSS 3 |
| Icons | Lucide React |
| Backend / Auth / Realtime | Supabase (PostgreSQL + GoTrue + Realtime) |


## Prerequisites

- **Node.js** >= 18
- **npm** >= 9
- A **Supabase project** (free tier works) -- you need the Project URL and anon key


## Installation

### 1. Clone the repository

```bash
git clone https://github.com/odaysec/NightShield.git
cd NightShield
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

You can find these values in your Supabase dashboard under **Settings > API**.

### 4. Set up the database

The project includes SQL migrations in `supabase/migrations/`. Run them in your Supabase SQL Editor (or via the Supabase MCP tools if using Bolt):

1. **Create the `chat_messages` table** -- stores all agent chat messages with RLS policies allowing authenticated operators to read, insert, update, and delete.
2. **Create the DEPTEL297 operator account** -- inserts the initial operator into `auth.users` with email `deptel297@nightshield.ops` and password `DEPTEL297`.

If you are setting up manually, run the SQL from these files in order:

```
supabase/migrations/20260801152430_create_chat_messages.sql
supabase/migrations/20260801152526_create_deptel297_user.sql
supabase/migrations/20260801152942_fix_deptel297_password.sql
```

> **Note:** If the password hash created by the SQL migration does not work with Supabase's GoTrue auth, create the user via the Supabase Auth API instead:
>
> ```bash
> curl -s -X POST "${VITE_SUPABASE_URL}/auth/v1/signup" \
>   -H "apikey: ${VITE_SUPABASE_ANON_KEY}" \
>   -H "Content-Type: application/json" \
>   -d '{"email":"deptel297@nightshield.ops","password":"DEPTEL297"}'
> ```

### 5. Run the development server

```bash
npm run dev
```

The app will be available at `http://localhost:5173`.

### 6. Build for production

```bash
npm run build
```

The built files will be in the `dist/` directory. Preview with:

```bash
npm run preview
```


## Default Login Credentials

| Field | Value |
|---|---|
| Operator ID | `DEPTEL297` |
| Access Key | `DEPTEL297` |

The username is converted to an email internally as `deptel297@nightshield.ops` for Supabase Auth.


## Project Structure

```
NightShield/
├── src/
│   ├── components/
│   │   ├── AgentChat.tsx       # Real-time encrypted agent chat with 5-min hex conversion
│   │   ├── AlertLog.tsx        # Timestamped alert log panel
│   │   ├── CameraFeed.tsx      # realtime multi-spectral camera feed
│   │   ├── LoginPage.tsx       # Military-style secure login screen
│   │   ├── SensorPanel.tsx     # Sensor controls and system telemetry
│   │   ├── TacticalMap.tsx     # Military grid tactical map with threat tracking
│   │   ├── TelemetryBar.tsx    # Bottom telemetry bar with selected threat details
│   │   ├── ThreatList.tsx      # Live threat contact list
│   │   └── TopBar.tsx          # Top bar with system mode, camera mode, clock, logout
│   ├── lib/
│   │   ├── auth.tsx            # Auth context provider (Supabase session management)
│   │   └── supabase.ts         # Supabase client singleton
│   ├── App.tsx                 # Main app with auth gate and dashboard layout
│   ├── sim.ts                  # Threat simulation engine (movement, spawning, geo math)
│   ├── types.ts                # TypeScript type definitions
│   ├── index.css               # Global styles and Tailwind theme
│   └── main.tsx                # App entry point with AuthProvider
├── supabase/
│   └── migrations/             # Database migrations (chat table + operator account)
├── .env                        # Environment variables (Supabase URL + anon key)
├── vite.config.ts              # Vite configuration
├── tailwind.config.js          # Tailwind CSS configuration
├── tsconfig.json               # TypeScript configuration
└── package.json                # Project dependencies and scripts
```


## Database Schema

### `chat_messages`

| Column | Type | Description |
|---|---|---|
| `id` | uuid (PK) | Unique message ID |
| `agent_id` | text | Operator callsign (e.g. `DEPTEL297`) |
| `content` | text | Message content (plain text, or hex after 5 min) |
| `is_hex` | boolean | Whether the message has been converted to hex |
| `created_at` | timestamptz | When the message was sent |

**Row Level Security:** All policies are scoped to `authenticated` users. Any authenticated operator can read all messages (shared tactical chat), insert new messages, update (for hex conversion), and delete.


## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Build for production |
| `npm run preview` | Preview the production build locally |
| `npm run typecheck` | Run TypeScript type checking |
| `npm run lint` | Run ESLint |


## How the 5-Minute Hex Encryption Works

1. When an operator sends a message, it is stored as plain text with `is_hex = false`
2. A client-side timer checks every second for messages older than 5 minutes
3. When a message exceeds the 5-minute threshold, its content is converted to hexadecimal (each character to its ASCII hex code) and updated in the database with `is_hex = true`
4. The conversion is permanent -- the original plain text is replaced in the database
5. All connected operators see the hex conversion happen in real-time via Supabase Realtime subscriptions


## License

This project is proprietary and intended for authorized operational use only.


## Repository

[https://github.com/odaysec/NightShield.git](https://github.com/odaysec/NightShield.git)
