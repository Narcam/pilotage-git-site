import type { IconName } from '../ui/Icon';

export const NAV_ITEMS: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Portefeuille', icon: 'grid' },
  { to: '/backlog', label: 'Backlog', icon: 'kanban' },
  { to: '/journal', label: 'Journal', icon: 'clock' },
];
