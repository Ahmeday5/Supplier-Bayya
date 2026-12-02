import { Pipe, PipeTransform } from '@angular/core';

/**
 * `@for (i of 6 | range; track i)` → renders a block N times (e.g. loading skeletons)
 * without keeping `placeholderArray = Array(n)` fields in every component.
 */
@Pipe({ name: 'range', standalone: true })
export class RangePipe implements PipeTransform {
  transform(count: number): number[] {
    return Array.from({ length: Math.max(0, count) }, (_, i) => i);
  }
}
