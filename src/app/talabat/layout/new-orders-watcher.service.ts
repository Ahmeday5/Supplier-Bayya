import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { catchError, EMPTY, merge, Subject, switchMap, timer } from 'rxjs';
import { ToastService } from '../../shared/ui/toast/toast.service';
import { TalabatVendorOrdersService } from '../data-access/talabat-vendor-orders.service';
import { OrderDto } from '../models/talabat.models';

/** No realtime socket yet → poll. */
export const ORDERS_POLL_MS = 25_000;
const ALERTS_KEY = 'talabat_vendor_alerts';

/**
 * Watches for new Pending orders while the vendor area is open (provided by the
 * vendor layout, so it stops on logout). New orders → chime + browser notification
 * + toast, and a live counter for the sidebar badge.
 *
 * Browsers only allow sound after a user gesture, so alerts are switched on by the
 * vendor once ("تفعيل التنبيهات"); the choice is remembered.
 */
@Injectable()
export class NewOrdersWatcher {
  private readonly orders = inject(TalabatVendorOrdersService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly pendingCount = signal(0);
  /** Increments whenever the pending list changes (pages can refresh on it). */
  readonly changes = signal(0);
  readonly alertsEnabled = signal(readFlag());

  private known: Set<number> | null = null;
  private audio: AudioContext | null = null;
  private readonly refresh$ = new Subject<void>();

  constructor() {
    merge(timer(0, ORDERS_POLL_MS), this.refresh$)
      .pipe(
        switchMap(() =>
          this.orders
            .list({ status: 'Pending', page: 1, pageSize: 50 })
            .pipe(catchError(() => EMPTY)),
        ),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe((page) => this.onPending(page.items, page.totalItems));
  }

  /** Check right away (e.g. after accepting/rejecting an order). */
  refresh(): void {
    this.refresh$.next();
  }

  /** Must be called from a click (unlocks audio + asks notification permission). */
  async enableAlerts(): Promise<void> {
    this.audio ??= new AudioContext();
    await this.audio.resume().catch(() => undefined);
    if ('Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission().catch(() => undefined);
    }
    this.setEnabled(true);
    this.chime();
    this.toast.success('تم تفعيل تنبيهات الطلبات الجديدة');
  }

  /**
   * After a page reload the browser locks audio again until the user interacts;
   * the layout calls this on the first click so the chime works without re-enabling.
   */
  unlockAudio(): void {
    if (!this.alertsEnabled() || this.audio?.state === 'running') return;
    this.audio ??= new AudioContext();
    this.audio.resume().catch(() => undefined);
  }

  disableAlerts(): void {
    this.setEnabled(false);
  }

  private onPending(items: OrderDto[], total: number): void {
    const ids = new Set(items.map((o) => o.id));
    const previous = this.known;
    this.known = ids;

    if (total !== this.pendingCount()) this.changes.update((n) => n + 1);
    this.pendingCount.set(total);

    // The first poll only records what exists already.
    if (!previous) return;
    const fresh = items.filter((o) => !previous.has(o.id));
    if (!fresh.length) return;

    this.changes.update((n) => n + 1);
    this.announce(fresh);
  }

  private announce(fresh: OrderDto[]): void {
    const first = fresh[0];
    const text =
      fresh.length === 1
        ? `طلب جديد #${first.id} من ${first.storeName}`
        : `${fresh.length} طلبات جديدة في انتظار القبول`;

    this.toast.warning(text, 8000);
    if (!this.alertsEnabled()) return;

    this.chime();
    if ('Notification' in window && Notification.permission === 'granted') {
      const n = new Notification('طلب جديد 🔔', {
        body: text,
        tag: 'talabat-new-order',
        icon: '/assets/img/logo.png',
      });
      n.onclick = () => {
        window.focus();
        this.router.navigate(
          fresh.length === 1 ? ['/talabat-vendor/orders', first.id] : ['/talabat-vendor/orders'],
        );
        n.close();
      };
    }
  }

  /** Short two-tone chime generated with WebAudio (no audio file needed). */
  private chime(): void {
    const ctx = this.audio;
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    [880, 1320].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = now + i * 0.18;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.35, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.4);
    });
  }

  private setEnabled(on: boolean): void {
    this.alertsEnabled.set(on);
    try {
      localStorage.setItem(ALERTS_KEY, String(on));
    } catch {
      /* ignore */
    }
  }
}

function readFlag(): boolean {
  try {
    return localStorage.getItem(ALERTS_KEY) === 'true';
  } catch {
    return false;
  }
}
