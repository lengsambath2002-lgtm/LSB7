/** Heights in percent of the picture. */
export const HORIZON = 64, RISE = 52;
const FALL = 22;

/** Where the dot on the home page stands, from the time in Cambodia (always 7 hours ahead of UTC). */
export function sun(now = new Date()) {
  const local = new Date(now.getTime() + 7 * 3600_000);
  const h = local.getUTCHours() + local.getUTCMinutes() / 60;
  const time = local.toISOString().slice(11, 16);
  const day = h >= 6 && h < 18;
  // Day: left to right above the horizon. Night: back from right to left below it.
  const angle = (((day ? h - 6 : h - 18 + (h < 6 ? 24 : 0)) / 12) * Math.PI);
  const x = 50 - (day ? 1 : -1) * 46 * Math.cos(angle);
  const y = HORIZON + (day ? -RISE : FALL) * Math.sin(angle);
  return { time, day, x: +x.toFixed(2), y: +y.toFixed(2) };
}
