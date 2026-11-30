// Vercel entry point: the same API as server.mjs, run as one serverless function.
// vercel.json serves public/ as static files and rewrites /api/* and /healthz here; req.url keeps the original path.
import { createApp } from '../http-server.mjs';

const server = createApp({
  key: (process.env.SARVAM_API_KEY || '').trim(),
  allowKeyFromUi: process.env.KEY_FROM_UI !== 'off',
  maxRequests: Number(process.env.MAX_SARVAM_REQUESTS) || 500
});

export default function handler(req, res) {
  server.emit('request', req, res);
}
