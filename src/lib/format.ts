// All dates render in Kampala time, whatever the build machine or visitor uses.
const TZ = 'Africa/Kampala';

const dateTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const dateOnly = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const ugx = new Intl.NumberFormat('en-GB', {
  style: 'currency',
  currency: 'UGX',
  maximumFractionDigits: 0,
});

/** "15 Mar 2026, 15:00" */
export function formatKickoff(date: Date): string {
  return dateTime.format(date);
}

/** "15 Mar 2026" */
export function formatDate(date: Date): string {
  return dateOnly.format(date);
}

export function formatUGX(amount: number): string {
  return ugx.format(amount);
}
