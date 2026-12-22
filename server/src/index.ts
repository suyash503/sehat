import { createApp } from './app.js';
import { MODEL } from './scan.js';

const PORT = Number(process.env.PORT ?? 4000);

const limits = {
  appKey: process.env.SEHAT_APP_KEY || undefined,
  perHour: Number(process.env.READS_PER_HOUR ?? 10),
  perDay: Number(process.env.READS_PER_DAY ?? 20),
};

createApp({}, limits).listen(PORT, '0.0.0.0', () => {
  // 0.0.0.0 so a phone on the same Wi-Fi can reach it at http://<laptop-ip>:4000
  console.log(`Sehat scan server on http://localhost:${PORT} (model ${MODEL})`);
  console.log(limits.appKey ? 'App key required.' : 'No SEHAT_APP_KEY set: any app can call this server (fine on your own laptop, not online).');
  console.log(`Limits: ${limits.perHour} readings per hour per address, ${limits.perDay} per day in total.`);
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
    console.log('No ANTHROPIC_API_KEY set: scans will work only if `ant auth login` has been run on this machine.');
  }
});
