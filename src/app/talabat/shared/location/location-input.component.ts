import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { withSession } from '../../../core/http/auth-session';
import {
  isShortMapsLink,
  isValidLatLng,
  LatLng,
  mapsLink,
  parseLocation,
  round6,
} from './parse-location';

interface GeocodeResult {
  display_name: string;
  lat: string;
  lon: string;
}

type Mode = 'gps' | 'paste' | 'search';

/**
 * Branch location picker WITHOUT a map: three fast ways to get exact coordinates
 * (device GPS, paste a Google Maps link / "lat, lng", or search an address),
 * then a confirmation card with a "check on Google Maps" link.
 */
@Component({
  selector: 'app-location-input',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './location-input.component.html',
  styleUrl: './location-input.component.scss',
})
export class LocationInputComponent {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);

  readonly lat = input<number | null>(null);
  readonly lng = input<number | null>(null);
  readonly locationChange = output<LatLng>();

  /** The point picked in this session (falls back to the inputs in edit mode). */
  private readonly picked = signal<LatLng | null>(null);
  protected readonly point = computed<LatLng | null>(() => {
    const p = this.picked();
    if (p) return p;
    const lat = this.lat();
    const lng = this.lng();
    return lat !== null && lng !== null && isValidLatLng(lat, lng) ? { lat, lng } : null;
  });
  protected readonly link = computed(() => {
    const p = this.point();
    return p ? mapsLink(p.lat, p.lng) : '';
  });

  protected readonly mode = signal<Mode>('gps');
  protected readonly error = signal('');
  protected readonly locating = signal(false);
  protected readonly accuracy = signal<number | null>(null);
  protected readonly searching = signal(false);
  protected readonly results = signal<GeocodeResult[]>([]);
  protected readonly source = signal('');
  protected pasted = '';
  protected query = '';

  protected setMode(mode: Mode): void {
    this.mode.set(mode);
    this.error.set('');
  }

  // ── 1) Device location ──
  protected useMyLocation(): void {
    if (!navigator.geolocation) {
      this.error.set('المتصفح لا يدعم تحديد الموقع، استخدم لصق الرابط أو البحث');
      return;
    }
    this.locating.set(true);
    this.error.set('');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        this.locating.set(false);
        this.accuracy.set(Math.round(coords.accuracy));
        this.select({ lat: coords.latitude, lng: coords.longitude }, 'موقعك الحالي');
      },
      (err) => {
        this.locating.set(false);
        this.error.set(
          err.code === err.PERMISSION_DENIED
            ? 'تم رفض الوصول للموقع — اسمح به من إعدادات المتصفح أو استخدم طريقة أخرى'
            : 'تعذّر تحديد موقعك الآن، حاول مرة أخرى أو استخدم طريقة أخرى',
        );
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  }

  // ── 2) Paste a link or coordinates ──
  protected applyPasted(): void {
    const text = this.pasted.trim();
    if (!text) return;
    let found: LatLng | null = null;
    try {
      found = parseLocation(text);
    } catch {
      found = null;
    }
    if (found) {
      this.select(found, 'من الرابط/الإحداثيات');
      this.pasted = '';
      return;
    }
    this.error.set(
      isShortMapsLink(text)
        ? 'الروابط المختصرة لا يمكن قراءتها: افتح الرابط ثم انسخ الرابط الكامل من شريط العنوان، أو اضغط مطولًا على المكان في خرائط جوجل وانسخ الإحداثيات'
        : 'لم نتعرّف على إحداثيات في النص. مثال صحيح: 30.0444, 31.2357',
    );
  }

  // ── 3) Address search (OpenStreetMap — sent WITHOUT our token) ──
  protected search(): void {
    const q = this.query.trim();
    this.error.set('');
    this.results.set([]);
    if (q.length < 3) {
      this.error.set('اكتب 3 أحرف على الأقل للبحث');
      return;
    }
    this.searching.set(true);
    this.http
      .get<GeocodeResult[]>('https://nominatim.openstreetmap.org/search', {
        params: { q, format: 'json', limit: 6, countrycodes: 'eg', 'accept-language': 'ar' },
        context: withSession(null),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (results) => {
          this.searching.set(false);
          this.results.set(results);
          if (!results.length) this.error.set('لا توجد نتائج — جرّب اسم المنطقة أو الشارع');
        },
        error: () => {
          this.searching.set(false);
          this.error.set('تعذّر البحث الآن، استخدم موقعك الحالي أو الصق رابط الموقع');
        },
      });
  }

  protected pickResult(result: GeocodeResult): void {
    this.results.set([]);
    this.select({ lat: Number(result.lat), lng: Number(result.lon) }, result.display_name);
  }

  private select(point: LatLng, source: string): void {
    const value = { lat: round6(point.lat), lng: round6(point.lng) };
    if (!isValidLatLng(value.lat, value.lng)) {
      this.error.set('الإحداثيات غير صالحة');
      return;
    }
    this.error.set('');
    this.source.set(source);
    this.picked.set(value);
    this.locationChange.emit(value);
  }
}
