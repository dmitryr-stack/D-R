// Sunrise and sunset in Konstanz (47.66 N, 9.18 E), standard sunrise equation. Accurate to about two minutes.
const RAD = Math.PI / 180, LAT = 47.66, LON = 9.18;

export function sun(day: string) {
  const n = Math.round(Date.parse(day + 'T12:00:00Z') / 86_400_000 - 10_957.5 + 0.0008);
  const noon = n - LON / 360;
  const M = (357.5291 + 0.98560028 * noon) % 360;
  const C = 1.9148 * Math.sin(M * RAD) + 0.02 * Math.sin(2 * M * RAD) + 0.0003 * Math.sin(3 * M * RAD);
  const L = (M + C + 180 + 102.9372) % 360;
  const transit = 2_451_545 + noon + 0.0053 * Math.sin(M * RAD) - 0.0069 * Math.sin(2 * L * RAD);
  const dec = Math.asin(Math.sin(L * RAD) * Math.sin(23.44 * RAD));
  const w = Math.acos((Math.sin(-0.833 * RAD) - Math.sin(LAT * RAD) * Math.sin(dec)) / (Math.cos(LAT * RAD) * Math.cos(dec))) / RAD;
  const minute = (julian: number) => {
    const date = new Date((julian - 2_440_587.5) * 86_400_000);
    const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date).split(':').map(Number);
    return h! * 60 + m!;
  };
  return { rise: minute(transit - w / 360), set: minute(transit + w / 360) };
}
