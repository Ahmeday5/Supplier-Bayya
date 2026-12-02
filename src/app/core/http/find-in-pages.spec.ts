import { of } from 'rxjs';
import { PagedResponse } from '../models/paged-response.model';
import { findInPages } from './find-in-pages';

interface Item {
  id: number;
}

/** A fake API with `totalPages` pages of 2 items each: page 1 → ids 1,2; page 2 → 3,4 ... */
function fakeApi(totalPages: number) {
  return jasmine.createSpy('fetchPage').and.callFake((page: number) =>
    of<PagedResponse<Item>>({
      items: [{ id: page * 2 - 1 }, { id: page * 2 }],
      page,
      pageSize: 2,
      totalItems: totalPages * 2,
      totalPages,
    }),
  );
}

describe('findInPages', () => {
  it('stops at the first page that contains the item', () => {
    const fetchPage = fakeApi(5);
    let found: Item | undefined;

    findInPages(fetchPage, (i: Item) => i.id === 4).subscribe((item) => (found = item));

    expect(found).toEqual({ id: 4 });
    expect(fetchPage.calls.allArgs()).toEqual([[1], [2]]);
  });

  it('emits undefined after the last page when the item does not exist', () => {
    const fetchPage = fakeApi(3);
    const results: (Item | undefined)[] = [];

    findInPages(fetchPage, (i: Item) => i.id === 99).subscribe((item) => results.push(item));

    expect(results).toEqual([undefined]);
    expect(fetchPage).toHaveBeenCalledTimes(3);
  });

  it('never fetches more than the safety cap of pages', () => {
    const fetchPage = fakeApi(1000);
    findInPages(fetchPage, () => false).subscribe();
    expect(fetchPage).toHaveBeenCalledTimes(50);
  });
});
