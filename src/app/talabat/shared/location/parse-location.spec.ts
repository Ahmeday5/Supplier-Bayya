import { isShortMapsLink, parseLocation } from './parse-location';

describe('parseLocation', () => {
  it('reads plain coordinates in common formats', () => {
    expect(parseLocation('30.0444, 31.2357')).toEqual({ lat: 30.0444, lng: 31.2357 });
    expect(parseLocation('30.0444 31.2357')).toEqual({ lat: 30.0444, lng: 31.2357 });
    expect(parseLocation('30.0444،31.2357')).toEqual({ lat: 30.0444, lng: 31.2357 });
  });

  it('reads Google Maps links (pin first, then map center)', () => {
    expect(
      parseLocation(
        'https://www.google.com/maps/place/X/@30.05,31.20,17z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d30.061234!4d31.219876',
      ),
    ).toEqual({ lat: 30.061234, lng: 31.219876 });
    expect(parseLocation('https://www.google.com/maps/@29.9792,31.1342,15z')).toEqual({
      lat: 29.9792,
      lng: 31.1342,
    });
    expect(parseLocation('https://maps.google.com/?q=30.1,31.3')).toEqual({ lat: 30.1, lng: 31.3 });
  });

  it('rejects invalid or empty input', () => {
    expect(parseLocation('')).toBeNull();
    expect(parseLocation('المعادي')).toBeNull();
    expect(parseLocation('0, 0')).toBeNull();
    expect(parseLocation('120, 31')).toBeNull();
  });

  it('detects short links that cannot be read in the browser', () => {
    expect(isShortMapsLink('https://maps.app.goo.gl/abc123')).toBeTrue();
    expect(isShortMapsLink('https://www.google.com/maps/@30,31,15z')).toBeFalse();
  });
});
