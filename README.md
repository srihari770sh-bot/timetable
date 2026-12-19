# StudyFlow

StudyFlow is a student productivity planner for organizing tasks, assignments, goals, habits, notes, timetables, and documents.

## Run locally

```sh
npm ci
npm run dev
```

Create a production build with `npm run build`. To serve the Express production server, use `npm start`.

## Deploy to GitHub Pages

Pushing to `main` builds and deploys the site through `.github/workflows/deploy.yml`. In the repository's **Settings → Pages**, choose **GitHub Actions** as the deployment source. The workflow may need to be rerun after Pages is enabled.

The published site URL is <https://srihari770sh-bot.github.io/timetable/>.

Documents and planner data are stored locally in the user's browser; they are not uploaded to a server.
