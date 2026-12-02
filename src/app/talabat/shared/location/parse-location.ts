export interface LatLng {
  lat: number;
  lng: number;
}

const NUM = String.raw`(-?\d{1,3}(?:\.\d+)?)`;

/** Patterns found in Google Maps URLs, most precise first. */
const URL_PATTERNS = [
  new RegExp(String.raw`!3d${NUM}!4d${NUM}`), // exact place pin
  new RegExp(String.raw`@${NUM},${NUM}`), // map center: /@30.04,31.23,15z
  new RegExp(String.raw`[?&](?:q|query|ll|destination|daddr|center)=${NUM},\s*${NUM}`),
];

/** "30.0444, 31.2357" / "30.0444 31.2357" / "30.0444،31.2357" */
const PLAIN = new RegExp(String.raw`^\s*${NUM}\s*[,،\s]\s*${NUM}\s*$`);

export function isValidLatLng(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180 &&
    !(lat === 0 && lng === 0) // the API rejects 0,0
  );
}

/**
 * Reads coordinates from what a user pastes: a Google Maps link (full URL) or
 * plain "lat, lng". Returns null when nothing usable is found.
 * Short links (maps.app.goo.gl) can't be expanded in the browser — see `isShortMapsLink`.
 */
export function parseLocation(text: string): LatLng | null {
  const value = decodeURIComponent(text.trim());
  if (!value) return null;

  const patterns = PLAIN.test(value) ? [PLAIN] : URL_PATTERNS;
  for (const pattern of patterns) {
    const match = pattern.exec(value);
    if (!match) continue;
    const lat = Number(match[1]);
    const lng = Number(match[2]);
    if (isValidLatLng(lat, lng)) return { lat: round6(lat), lng: round6(lng) };
  }
  return null;
}

export function isShortMapsLink(text: string): boolean {
  return /(maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(text);
}

/** Google Maps link to check a point (opens the place, works on phones too). */
export function mapsLink(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

export const round6 = (n: number) => Math.round(n * 1e6) / 1e6;
