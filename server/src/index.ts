import { createApp } from './app.js';
import { MODEL } from './scan.js';

const PORT = Number(process.env.PORT ?? 4000);

createApp().listen(PORT, '0.0.0.0', () => {
  // 0.0.0.0 so a phone on the same Wi-Fi can reach it at http://<laptop-ip>:4000
  console.log(`Sehat scan server on http://localhost:${PORT} (model ${MODEL})`);
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
    console.log('No ANTHROPIC_API_KEY set: scans will work only if `ant auth login` has been run on this machine.');
  }
});
