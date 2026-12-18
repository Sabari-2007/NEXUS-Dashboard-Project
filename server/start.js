import express from 'express';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';

const app = createApp();
const dist = fileURLToPath(new URL('../dist/', import.meta.url));
app.use(express.static(dist));
app.use((_req, res) => res.sendStatus(404));
const port = Number(process.env.PORT || 5173);
app.listen(port, '127.0.0.1', () => console.log(`NEXUS running at http://127.0.0.1:${port}`));
