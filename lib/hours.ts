/** Optional weekly opening-hours model. Time zone stays in site.config.json. */
export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
export type Day = typeof DAYS[number];
export interface OpeningHours {
  /** Every weekday occurs exactly once. */
  day: Day;
  /** Inclusive local HH:MM; omit both times for a closed day. */
  opens?: string;
  /** Exclusive local HH:MM; overnight intervals are deliberately unsupported. */
  closes?: string;
}
const clock = /^([01]\d|2[0-3]):[0-5]\d$/;
const minutes = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
export function validateHours(hours: readonly OpeningHours[]): void {
  for (const day of DAYS) {
    const matches = hours.filter(entry => entry.day === day);
    if (matches.length !== 1) throw new Error(`hours: ${day} must occur exactly once`);
    const { opens, closes } = matches[0];
    if (opens === undefined && closes === undefined) continue;
    if (!opens || !closes || !clock.test(opens) || !clock.test(closes) || minutes(opens) >= minutes(closes)) {
      throw new Error(`hours: ${day} needs HH:MM opening before closing; overnight service is unsupported`);
    }
  }
  if (hours.length !== 7) throw new Error('hours: expected seven weekdays');
}
const dayCodes = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

/** Read semicolon-separated local hours, with a single day or a contiguous range per entry. */
export function parseOpeningHours(schedule: string): OpeningHours[] {
  const hours: OpeningHours[] = DAYS.map(day => ({ day }));
  for (const entry of schedule.split('; ').filter(Boolean)) {
    const match = /^([A-Z][a-z])(?:-([A-Z][a-z]))? (\d{2}:\d{2})[–-](\d{2}:\d{2})$/.exec(entry);
    if (!match) throw new Error(`hours: invalid schedule entry "${entry}"`);
    const [, first, last = first, opens, closes] = match;
    const start = dayCodes.indexOf(first);
    const end = dayCodes.indexOf(last);
    if (start < 0 || end < start) throw new Error(`hours: invalid day range in "${entry}"`);
    for (let index = start; index <= end; index++) {
      if (hours[index].opens !== undefined) throw new Error(`hours: ${DAYS[index]} occurs more than once`);
      hours[index] = { day: DAYS[index], opens, closes };
    }
  }
  validateHours(hours);
  return hours;
}

const hourLabel = (clockTime: string) => {
  const [hour, minute] = clockTime.split(':').map(Number);
  return `${hour % 12 || 12}${minute ? `:${String(minute).padStart(2, '0')}` : ''} ${hour >= 12 ? 'pm' : 'am'}`;
};

export function summarizeOpeningHours(hours: readonly OpeningHours[]): string {
  const groups: { first: number; last: number; opens: string; closes: string }[] = [];
  for (const [index, { opens, closes }] of hours.entries()) {
    if (!opens || !closes) continue;
    const previous = groups.at(-1);
    if (previous && previous.last === index - 1 && previous.opens === opens && previous.closes === closes) {
      previous.last = index;
    } else {
      groups.push({ first: index, last: index, opens, closes });
    }
  }
  return groups.map(({ first, last, opens, closes }) => {
    const firstDay = hours[first].day.slice(0, 3);
    const days = first === last ? firstDay : `${firstDay}–${hours[last].day.slice(0, 3)}`;
    return `${days}, ${hourLabel(opens)}–${hourLabel(closes)}`;
  }).join('; ');
}

export const openingLabels = {
  open: (closes: string) => `Open now · until ${closes}`,
  closed: (day: string, opens: string) => `Closed · opens ${day} at ${opens}`,
  noOpening: 'Closed · see opening hours',
  fallback: 'See opening hours',
};

export const crewOpeningLabels = {
  open: (closes: string) => `On the road now · until ${hourLabel(closes)}`,
  closed: (day: string, opens: string) => `Off the road · back ${day} ${hourLabel(opens)}`,
  noOpening: 'Off the road · see crew hours',
  fallback: 'See crew hours',
};

/** Browser callers supply the clock; build/static views never compute current availability. */
export function openingLabel(hours: readonly OpeningHours[], timeZone: string, now = new Date(), labels = openingLabels): string {
  const { fallback } = labels;
  if (!timeZone) return fallback;
  validateHours(hours);
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'long', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(now);
  } catch { return fallback; }
  const part = (type: string) => parts.find(entry => entry.type === type)?.value ?? '';
  const index = DAYS.indexOf(part('weekday') as Day);
  if (index < 0) return fallback;
  const current = Number(part('hour')) * 60 + Number(part('minute'));
  const today = hours.find(entry => entry.day === DAYS[index])!;
  if (today.opens && today.closes && current >= minutes(today.opens) && current < minutes(today.closes)) return labels.open(today.closes);
  for (let offset = 0; offset <= 7; offset++) {
    const day = DAYS[(index + offset) % 7];
    const entry = hours.find(value => value.day === day)!;
    if (entry.opens && (offset > 0 || current < minutes(entry.opens))) return labels.closed(offset === 0 ? 'today' : day, entry.opens);
  }
  return labels.noOpening;
}
