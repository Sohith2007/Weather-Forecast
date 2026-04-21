# Weather Forecast Dashboard

React app that fetches current and historical weather from WeatherAPI MCP, now with backend-powered login and registration.

## Setup

1. Install frontend dependencies:

```bash
npm install
```

2. Create a `.env` file in the project root:

```env
VITE_WEATHERAPI_MCP_KEY=your_weatherapi_key
VITE_AUTH_API_BASE_URL=http://localhost:4000/api/auth
```

3. Start auth backend (new terminal):

```bash
npm run dev:auth
```

4. Start Vite frontend (another terminal):

```bash
npm run dev
```

## Auth API

Auth server runs at `http://localhost:4000`.

- `GET /api/health`
- `POST /api/auth/register`
	- body: `{ name, email, password, confirmPassword }`
- `POST /api/auth/login`
	- body: `{ email, password }`

Registered users are persisted in `auth-server/data/users.json`.

## Features

- Login and registration flow (name, email, password, confirm password)
- Protected weather route (`/weather`)
- Redirect unauthenticated users to `/login`
- Automatic weather lookup using browser geolocation on load
- Fallback to Hyderabad with a visible message if location access is denied or unavailable
- Logout support
- City-based weather search
- Current weather metrics (temperature, feels like, humidity, wind speed)
- Historical weather trend chart (last 5 days + current)
- Humidity comparison bar chart

## Notes

- Historical endpoint availability depends on your WeatherAPI plan.
- If historical data is unavailable for your key, the app still shows current weather and handles the error gracefully.
- This auth backend is minimal and intended for local/project use.
