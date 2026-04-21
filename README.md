# Weather Forecast Dashboard

React app that fetches current and historical weather from WeatherAPI MCP, now with Supabase-powered login and registration.

## Setup

1. Install frontend dependencies:

```bash
npm install
```

2. Create a `.env` file in the project root:

```env
VITE_WEATHERAPI_MCP_KEY=your_weatherapi_key
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

3. In your Supabase project, make sure Email auth is enabled.

4. If you want immediate login after registration, disable email confirmation in Supabase Auth settings.

5. Start Vite frontend:

```bash
npm run dev
```

## Deployment

This app is ready to deploy as a frontend-only project with Supabase handling authentication.

### Required environment variables

Set these in your hosting platform, such as Vercel, Netlify, or similar:

```env
VITE_WEATHERAPI_MCP_KEY=your_weatherapi_key
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### Supabase settings

- Enable Email auth in the Supabase dashboard.
- Add your deployed site URL to the Supabase allowed redirect/origin settings.
- If you want users to log in immediately after registration, disable email confirmation.

### Typical deploy flow

1. Push the repo to GitHub.
2. Import the repo into your host.
3. Add the environment variables above.
4. Run the production build command: `npm run build`.
5. Set the publish/output directory to `dist`.

### Notes for deployment

- The old custom auth server has been removed; there is no backend process to deploy.
- Weather data still depends on your WeatherAPI plan and key permissions.
- If you change your Supabase project URL later, update both the host environment variables and the Supabase redirect settings.

## Supabase Auth

The app uses `@supabase/supabase-js` directly in the browser for login and registration.

- Registration stores the display name in `user_metadata.name`.
- Login uses Supabase email/password auth.
- Session state is managed by Supabase and restored on refresh.

## Features

- Login and registration flow (name, email, password, confirm password)
- Supabase auth integration with session persistence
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
- The app is now Supabase-only for authentication.
