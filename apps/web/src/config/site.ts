/** `wide` items show only where the header has room. They're always in the menu and footer. */
export const NAV_ITEMS: readonly { label: string; href: string; wide?: boolean }[] = [
  { label: 'Home', href: '/' },
  { label: 'Learn', href: '/learn' },
  { label: 'Curriculum', href: '/curriculum' },
  { label: 'DSA', href: '/dsa' },
  { label: 'System Design', href: '/system-design' },
  { label: 'Lab', href: '/lab' },
  { label: 'Playground', href: '/playground', wide: true },
  { label: 'AWS', href: '/aws' },
  { label: 'Interview Questions', href: '/interview-questions' },
];

export const SOCIAL_LINKS = [
  { label: 'Instagram', href: 'https://www.instagram.com/backendmasters/' },
  { label: 'YouTube', href: 'https://www.youtube.com/@BackendMasters' },
] as const;

export const COPYRIGHT_YEAR = 2026;
