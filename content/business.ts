import { parseOpeningHours, summarizeOpeningHours } from '../lib/hours.ts';
import { site } from '../lib/site.ts';
import { timeZoneLabel } from '../lib/time-zone.ts';

export const headline: string = "Paint so clear it reflects the street sign.";
export const introduction = "Mobile paint correction and ceramic coating at your home or office. We bring the water, the power and the light. You bring the keys.";
export const publicEmail = "hello@mirrorfinishdetailing.example";
export const publicPhone: string = "+1 (480) 555-0147";
export const serviceArea: string = "East Valley, AZ";
export const dispatchBase: string = "Tempe Town Lake, Tempe, AZ, US";
export const openingSchedule = "Mo-Sa 07:00–17:00";

export const phoneHref = publicPhone ? `tel:${publicPhone.replaceAll(/[^+0-9]/g, '')}` : '';
export const crewHours = parseOpeningHours(openingSchedule);
export const crewDays = crewHours.filter(entry => entry.opens).map(entry => entry.day);
const zone = timeZoneLabel(site.timeZone);
const summary = summarizeOpeningHours(crewHours);
export const crewHoursSummary = summary && (zone ? `${summary} (${zone})` : summary);
