import { Injector, runInInjectionContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Observable, of, Subject, throwError } from 'rxjs';
import { PagedResponse } from '../models/paged-response.model';
import { pagedData, remoteData, RemoteDataOptions } from './remote-data';

describe('remoteData', () => {
  const create = <T>(request: () => Observable<T>, options?: RemoteDataOptions) =>
    runInInjectionContext(TestBed.inject(Injector), () => remoteData(request, options));

  it('loads immediately by default and exposes the value', () => {
    const data = create(() => of('hello'));

    expect(data.value()).toBe('hello');
    expect(data.loading()).toBeFalse();
    expect(data.error()).toBeNull();
  });

  it('does not load until reload() when immediate is false', () => {
    const request = jasmine.createSpy('request').and.returnValue(of(1));
    const data = create(request, { immediate: false });

    expect(request).not.toHaveBeenCalled();
    data.reload();
    expect(request).toHaveBeenCalledTimes(1);
    expect(data.value()).toBe(1);
  });

  it('is loading while the request is pending', () => {
    const response = new Subject<number>();
    const data = create(() => response);

    expect(data.loading()).toBeTrue();
    response.next(5);
    expect(data.loading()).toBeFalse();
    expect(data.value()).toBe(5);
  });

  it('exposes the error message, calls onError and keeps working after a failure', () => {
    const onError = jasmine.createSpy('onError');
    let fail = true;
    const data = create(() => (fail ? throwError(() => new Error('boom')) : of('ok')), {
      onError,
    });

    expect(data.error()).toBe('boom');
    expect(data.loading()).toBeFalse();
    expect(onError).toHaveBeenCalledWith('boom');

    fail = false;
    data.reload();
    expect(data.error()).toBeNull();
    expect(data.value()).toBe('ok');
  });

  it('falls back to errorMessage when the error has no message', () => {
    const data = create(() => throwError(() => ({})), { errorMessage: 'custom' });
    expect(data.error()).toBe('custom');
  });

  it('cancels the previous request when reloaded (latest wins)', () => {
    const first = new Subject<string>();
    const second = new Subject<string>();
    const responses = [first, second];
    const data = create(() => responses.shift()!);

    data.reload();
    first.next('stale');
    second.next('fresh');

    expect(data.value()).toBe('fresh');
  });

  it('supports local set/update without a request', () => {
    const data = create(() => of([1, 2, 3]));
    data.update((list) => list?.filter((n) => n !== 2));
    expect(data.value()).toEqual([1, 3]);
    data.set([]);
    expect(data.value()).toEqual([]);
  });
});

describe('pagedData', () => {
  const page = (n: number, totalPages = 3): PagedResponse<string> => ({
    items: [`item-${n}`],
    page: n,
    pageSize: 1,
    totalItems: totalPages,
    totalPages,
  });

  it('loads the requested page and exposes items/totalPages', () => {
    const request = jasmine.createSpy('request').and.callFake((n: number) => of(page(n)));
    const data = runInInjectionContext(TestBed.inject(Injector), () =>
      pagedData(request, { immediate: false }),
    );

    expect(data.items()).toEqual([]);
    data.load(2);

    expect(request).toHaveBeenCalledWith(2);
    expect(data.page()).toBe(2);
    expect(data.items()).toEqual(['item-2']);
    expect(data.totalPages()).toBe(3);
  });
});
