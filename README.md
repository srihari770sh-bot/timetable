# StudyFlow

StudyFlow is a student productivity planner for organizing tasks, assignments, goals, habits, notes, timetables, and documents.

## Run locally

```sh
npm ci
npm run dev
```

Create a production build with `npm run build`. To serve the Express production server, use `npm start`.

## Deploy to GitHub Pages

Pushing to `main` builds and deploys the site to GitHub Pages through `.github/workflows/deploy.yml`. The repository's Pages source must be set to **GitHub Actions** in **Settings → Pages**.

The published site is expected at <https://srihari770sh-bot.github.io/timetable/>.

Documents and planner data are stored locally in the user's browser; they are not uploaded to a server.
