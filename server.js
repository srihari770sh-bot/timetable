/**
 * server.js — Express server to serve the production build
 *
 * Usage:
 *   1. npm run build   (builds the React app)
 *   2. node server.js  (serves on port 3000)
 *
 * For development, use: npm run dev
 */

import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Serve static files from the Vite build output
app.use(express.static(path.join(__dirname, 'dist')));

// SPA fallback — serve index.html for all non-API routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`✅ StudyFlow server running at http://localhost:${PORT}`);
});
