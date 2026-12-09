import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import { connectDatabase, isMongoConnected } from './config/db.js';
import notesRouter from './routes/notes.js';
import foldersRouter from './routes/folders.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    database: isMongoConnected() ? 'mongodb' : 'local-json',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/notes', notesRouter);
app.use('/api/folders', foldersRouter);

// Serve built React app in production when client/dist exists
const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

await connectDatabase();

app.listen(PORT, () => {
  console.log(`[Server] Smart Note API running at http://localhost:${PORT}`);
});
