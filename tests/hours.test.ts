import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crewOpeningLabels, DAYS, openingLabel, parseOpeningHours, summarizeOpeningHours, validateHours, type OpeningHours } from '../lib/hours.ts';

const hours: OpeningHours[] = DAYS.map(day => day === 'Monday' ? { day } : { day, opens: '09:00', closes: '17:00' });
const at = (date: string, zone = 'America/New_York') => openingLabel(hours, zone, new Date(date));
test('opening inclusive, closing exclusive; business zone wins over visitor zone', () => {
  assert.equal(at('2026-11-17T13:59:00Z'), 'Closed · opens today at 09:00');
  assert.equal(at('2026-11-17T14:00:00Z'), 'Open now · until 17:00');
  assert.equal(at('2026-11-17T22:00:00Z'), 'Closed · opens Wednesday at 09:00');
  assert.equal(at('2026-11-17T14:00:00Z', 'Asia/Tokyo'), 'Closed · opens Wednesday at 09:00');
});
test('closed weekdays and week wrap find the next service', () => {
  assert.equal(at('2026-11-16T18:00:00Z'), 'Closed · opens Tuesday at 09:00');
  assert.equal(at('2026-11-15T23:00:00Z'), 'Closed · opens Tuesday at 09:00');
  assert.equal(openingLabel(DAYS.map(day => ({ day })), 'UTC'), 'Closed · see opening hours');
});
test('missing/invalid zones stay neutral and DST changes preserve local service times', () => {
  assert.equal(at('2026-11-17T14:00:00Z', ''), 'See opening hours');
  assert.equal(at('2026-11-17T14:00:00Z', 'Mars/Base'), 'See opening hours');
  assert.equal(at('2026-03-08T12:59:00Z'), 'Closed · opens today at 09:00');
  assert.equal(at('2026-03-08T13:00:00Z'), 'Open now · until 17:00');
  assert.equal(at('2026-11-01T13:59:00Z'), 'Closed · opens today at 09:00');
  assert.equal(at('2026-11-01T14:00:00Z'), 'Open now · until 17:00');
});
test('invalid/incomplete/overnight intervals name the weekday to fix', () => {
  assert.doesNotThrow(() => validateHours(hours));
  for (const opens of ['24:00', '9:00', '18:00']) assert.throws(() => validateHours(hours.map(x => x.day === 'Tuesday' ? { ...x, opens } : x)), /Tuesday/);
  assert.throws(() => validateHours(hours.slice(1)), /Monday/);
  assert.throws(() => validateHours(hours.map(x => x.day === 'Tuesday' ? { ...x, closes: undefined } : x)), /Tuesday/);
});

const phoenixHours = parseOpeningHours('Mo-Sa 07:00–17:00');

test('opening schedule renders grouped ranges, split days and a blank week', () => {
  assert.equal(summarizeOpeningHours(phoenixHours), 'Mon–Sat, 7 am–5 pm');
  const splitHours = parseOpeningHours('Mo 09:30–18:00; We-Th 09:30–18:00; Su 12:00–16:00');
  assert.equal(summarizeOpeningHours(splitHours), 'Mon, 9:30 am–6 pm; Wed–Thu, 9:30 am–6 pm; Sun, 12 pm–4 pm');
  assert.equal(summarizeOpeningHours(parseOpeningHours('')), '');
  assert.throws(() => parseOpeningHours('Mo-We 09:00–17:00; We 10:00–17:00'), /Wednesday/);
});

test('Phoenix crew closes at 5 pm Saturday and stays off the road all Sunday', () => {
  const atPhoenix = (instant: string) => openingLabel(phoenixHours, 'America/Phoenix', new Date(instant), crewOpeningLabels);
  assert.equal(atPhoenix('2026-11-21T23:59:00Z'), 'On the road now · until 5 pm');
  for (const instant of ['2026-11-22T00:00:00Z', '2026-11-22T07:00:00Z', '2026-11-23T06:59:00Z']) {
    assert.equal(atPhoenix(instant), 'Off the road · back Monday 7 am');
  }
  assert.equal(atPhoenix('2026-11-23T14:00:00Z'), 'On the road now · until 5 pm');
});

test('Denver’s March and November DST changes do not move the Phoenix crew schedule', () => {
  const offset = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Denver', timeZoneName: 'shortOffset' });
  const denverOffset = (instant: string) => offset.formatToParts(new Date(instant)).find(part => part.type === 'timeZoneName')?.value;
  for (const [before, after, monday] of [
    ['2026-03-08T08:59:00Z', '2026-03-08T09:00:00Z', '2026-03-09T14:00:00Z'],
    ['2026-11-01T07:59:00Z', '2026-11-01T08:00:00Z', '2026-11-02T14:00:00Z'],
  ]) {
    assert.notEqual(denverOffset(before), denverOffset(after));
    for (const instant of [before, after]) {
      assert.equal(openingLabel(phoenixHours, 'America/Phoenix', new Date(instant), crewOpeningLabels), 'Off the road · back Monday 7 am');
    }
    assert.equal(openingLabel(phoenixHours, 'America/Phoenix', new Date(monday), crewOpeningLabels), 'On the road now · until 5 pm');
  }
});
