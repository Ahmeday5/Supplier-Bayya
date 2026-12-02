import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterModule } from '@angular/router';
import { filter } from 'rxjs';
import { NavSection, ShellUser, UserMenuItem } from './shell.model';

const MOBILE_QUERY = '(max-width: 991.98px)';

function readFlag(key: string): boolean {
  try {
    return localStorage.getItem(key) === 'true';
  } catch {
    return false;
  }
}

function writeFlag(key: string, value: boolean): void {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    /* storage unavailable (private mode) — preference just isn't remembered */
  }
}

/** Title of the deepest active route (each route declares `title: '...'`). */
function deepestTitle(route: ActivatedRouteSnapshot): string {
  let title = '';
  for (let r: ActivatedRouteSnapshot | null = route; r; r = r.firstChild) {
    if (typeof r.title === 'string') title = r.title;
  }
  return title;
}

/**
 * The authenticated app frame shared by every dashboard area:
 * collapsible sidebar (drawer on mobile), sticky top bar with the page title,
 * and a user menu. Each area (supplier, vendor, ...) passes its own navigation.
 *
 * Slots: [shell-sidebar-footer] (bottom of the sidebar), [shell-actions] (top bar).
 */
@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'closeOverlays()',
  },
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss',
})
export class ShellComponent {
  private readonly router = inject(Router);
  private readonly host = inject(ElementRef<HTMLElement>);

  readonly brandTitle = input.required<string>();
  readonly brandSubtitle = input('');
  readonly nav = input.required<NavSection[]>();
  readonly user = input<ShellUser | null>(null);
  readonly userMenu = input<UserMenuItem[]>([]);
  /** localStorage key for the collapsed preference (one per area). */
  readonly storageKey = input('shell.collapsed');
  /** Emits the id of a user-menu action item (logout, ...). */
  readonly menuAction = output<string>();

  private readonly mediaQuery = window.matchMedia(MOBILE_QUERY);
  protected readonly isMobile = signal(this.mediaQuery.matches);
  protected readonly drawerOpen = signal(false);
  private readonly collapsedPref = signal(false);
  protected readonly collapsed = computed(() => !this.isMobile() && this.collapsedPref());
  protected readonly userMenuOpen = signal(false);
  protected readonly pageTitle = signal('');

  protected readonly initials = computed(() => {
    const name = this.user()?.name?.trim() ?? '';
    return name
      ? name
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => w[0])
          .join('')
      : '؟';
  });

  constructor() {
    const destroyRef = inject(DestroyRef);

    queueMicrotask(() => this.collapsedPref.set(readFlag(this.storageKey())));

    const onMedia = (e: MediaQueryListEvent) => {
      this.isMobile.set(e.matches);
      if (!e.matches) this.drawerOpen.set(false);
    };
    this.mediaQuery.addEventListener('change', onMedia);
    destroyRef.onDestroy(() => this.mediaQuery.removeEventListener('change', onMedia));

    this.pageTitle.set(deepestTitle(this.router.routerState.snapshot.root));
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(destroyRef),
      )
      .subscribe(() => {
        this.pageTitle.set(deepestTitle(this.router.routerState.snapshot.root));
        this.closeOverlays();
      });
  }

  protected toggleSidebar(): void {
    if (this.isMobile()) {
      this.drawerOpen.update((open) => !open);
      return;
    }
    const next = !this.collapsedPref();
    this.collapsedPref.set(next);
    writeFlag(this.storageKey(), next);
  }

  protected toggleUserMenu(event: Event): void {
    event.stopPropagation();
    this.userMenuOpen.update((open) => !open);
  }

  protected selectMenuItem(item: UserMenuItem): void {
    this.userMenuOpen.set(false);
    if (!item.path) this.menuAction.emit(item.id);
  }

  protected closeOverlays(): void {
    this.drawerOpen.set(false);
    this.userMenuOpen.set(false);
  }

  protected onDocumentClick(event: Event): void {
    if (!this.userMenuOpen()) return;
    const menu = (this.host.nativeElement as HTMLElement).querySelector('.user-menu');
    if (menu && !menu.contains(event.target as Node)) this.userMenuOpen.set(false);
  }
}
