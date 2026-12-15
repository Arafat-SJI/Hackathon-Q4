# Clinic Decision Memory

## Local setup

1. Run `npm install` in this directory.
2. Create or update `.env.local` in the project root:

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_ANON_KEY=
   SUPABASE_SERVICE_ROLE_KEY=
   ```

   The startup page works with blank values. Set the project URL and anon key
   to enable the Supabase clients and session refresh in `src/proxy.js`.
   Leave the service role key blank unless needed for server-only work.
   Never expose it to the browser or commit real keys.
3. Run `npm run dev` and open [localhost:3000](http://localhost:3000).
   Restart the server after changing the environment.

## Adding React Bits later

Choose JavaScript + Tailwind in [React Bits](https://reactbits.dev/get-started/installation).
Run the component's shadcn command from this directory, for example
`npx shadcn@latest add @react-bits/SplitText-JS-TW`. The CLI uses `components.json`
to fetch the source and install that component's dependencies. No components
are required for the startup page.
