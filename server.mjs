import { createApp } from './http-server.mjs';

const port = Number(process.env.PORT) || 3000;
const host = process.env.HOST || '0.0.0.0';
const key = (process.env.SARVAM_API_KEY || '').trim();

createApp({
  key,
  localModelUrl: process.env.LOCAL_MODEL_URL || '',
  allowKeyFromUi: process.env.KEY_FROM_UI !== 'off',
  maxRequests: Number(process.env.MAX_SARVAM_REQUESTS) || 500
}).listen(port, host, () => {
  console.log(`Sanghavani on http://localhost:${port}  (Sarvam key ${key ? 'set' : 'not set: Chrome built-in speech'})`);
});
