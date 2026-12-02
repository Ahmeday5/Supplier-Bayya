import { InjectionToken } from '@angular/core';
import { environment } from '../../../environments/environment';

/**
 * Base URL of the supplier API ("<apiUrl>/api/Supplier").
 * Injected (instead of imported) so tests can point services at a fake server.
 */
export const SUPPLIER_API_URL = new InjectionToken<string>('SUPPLIER_API_URL', {
  providedIn: 'root',
  factory: () => `${environment.apiUrl}/api/Supplier`,
});
