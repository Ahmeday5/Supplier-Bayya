import { toHttpParams } from './http-params.util';

describe('toHttpParams', () => {
  it('keeps real values (including 0 and false) and skips empty ones', () => {
    const params = toHttpParams({
      page: 1,
      zero: 0,
      flag: false,
      name: 'milk',
      blank: '   ',
      missing: undefined,
      nothing: null,
    });

    expect(params.keys()).toEqual(['page', 'zero', 'flag', 'name']);
    expect(params.get('zero')).toBe('0');
    expect(params.get('flag')).toBe('false');
  });
});
