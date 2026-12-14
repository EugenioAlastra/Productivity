// Daily Vercel cron (vercel.json). It runs the same dispatcher as the
// 15-minute Supabase job, so both share preferences and deduplication.
export { default } from "./notifications";
