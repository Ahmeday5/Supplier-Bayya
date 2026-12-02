/** A link in the sidebar. */
export interface NavItem {
  label: string;
  /** Font Awesome classes, e.g. 'fa-solid fa-box'. */
  icon: string;
  path: string;
  /** Match the URL exactly (default: prefix match, so child pages keep the item active). */
  exact?: boolean;
  /** Live counter shown next to the label (e.g. pending orders). 0 hides it. */
  badge?: () => number;
}

/** A titled group of links. */
export interface NavSection {
  title?: string;
  items: NavItem[];
}

export interface ShellUser {
  name: string;
  subtitle?: string;
}

/** An entry in the user dropdown: a link (path) or an action handled by the layout (id). */
export interface UserMenuItem {
  id: string;
  label: string;
  icon: string;
  path?: string;
  danger?: boolean;
  /** Draw a divider above this item. */
  separated?: boolean;
}
