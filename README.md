# StudyFlow

StudyFlow is a student productivity planner for organizing tasks, assignments, goals, habits, notes, timetables, and documents.

## Run locally

```sh
npm ci
npm run dev
```

Create a production build with `npm run build`. To serve the Express production server, use `npm start`.

## Deploy to Netlify

Import the GitHub repository into Netlify and use the `main` branch. The build command is `npm run build`, and the publish directory is `dist`; these settings are also in `netlify.toml`.

The SPA fallback in `public/_redirects` keeps client-side routes working when opened or refreshed directly.

Documents and planner data are stored locally in the user's browser; they are not uploaded to a server.
