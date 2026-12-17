import { classNames } from '../../utils/classNames.ts';

export type IconName =
  | 'search'
  | 'inbox'
  | 'clock'
  | 'check'
  | 'close'
  | 'chevronLeft'
  | 'chevronRight'
  | 'arrowLeft'
  | 'swap'
  | 'chat'
  | 'scale'
  | 'paperclip'
  | 'star'
  | 'alert'
  | 'box'
  | 'tag'
  | 'plus'
  | 'user'
  | 'users'
  | 'grid'
  | 'list'
  | 'ban'
  | 'key';

const PATHS: Record<IconName, string> = {
  search: 'M11 4a7 7 0 1 1 0 14a7 7 0 0 1 0-14zM20 20l-4-4',
  inbox: 'M4 13l2-8h12l2 8v6H4zM4 13h5l1 2h4l1-2h5',
  clock: 'M12 4a8 8 0 1 1 0 16a8 8 0 0 1 0-16zM12 8v4l3 2',
  check: 'M5 12l5 5 9-10',
  close: 'M6 6l12 12M18 6L6 18',
  chevronLeft: 'M15 5l-7 7 7 7',
  chevronRight: 'M9 5l7 7-7 7',
  arrowLeft: 'M19 12H5M11 6l-6 6 6 6',
  swap: 'M4 8h14l-3-3M20 16H6l3 3',
  chat: 'M4 5h16v11H9l-5 4z',
  scale: 'M12 4v16M8 20h8M5 8h14M5 8l-3 6a3 3 0 0 0 6 0zM19 8l-3 6a3 3 0 0 0 6 0z',
  paperclip: 'M20 11l-8 8a5 5 0 0 1-7-7l8-8a3.5 3.5 0 0 1 5 5l-8 8a2 2 0 0 1-3-3l7-7',
  star: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z',
  alert: 'M12 4l9 16H3zM12 10v4M12 17v.5',
  box: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',
  tag: 'M4 4h7l9 9-7 7-9-9zM8 8h.01',
  plus: 'M12 5v14M5 12h14',
  user: 'M12 4a4 4 0 1 1 0 8a4 4 0 0 1 0-8zM4 20a8 8 0 0 1 16 0',
  users: 'M9 5a3.5 3.5 0 1 1 0 7a3.5 3.5 0 0 1 0-7zM2.5 20a6.5 6.5 0 0 1 13 0M16 5.2a3.5 3.5 0 0 1 0 6.6M18 14.3a6.5 6.5 0 0 1 3.5 5.7',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  ban: 'M12 3a9 9 0 1 1 0 18a9 9 0 0 1 0-18zM5.6 5.6l12.8 12.8',
  key: 'M8 10a4 4 0 1 1 0 4.5M12 12h9M17 12v3M20 12v2M4 12h.01',
};

interface IconProps {
  name: IconName;
  size?: number;
  /** Fills the shape with the current colour (e.g. a selected star). */
  isFilled?: boolean;
}

export function Icon({ name, size = 20, isFilled = false }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={classNames(
        'flex-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]',
        isFilled ? 'fill-current' : 'fill-none',
      )}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
