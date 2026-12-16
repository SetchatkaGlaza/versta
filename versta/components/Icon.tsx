// Набор линейных иконок 24×24 (stroke), без внешних зависимостей.
const P: Record<string, string> = {
  logo: 'M4 20 12 4l8 16M7.5 13h9M12 4v16',
  pin: 'M12 21s-7-6.1-7-11.5A7 7 0 0 1 19 9.5C19 14.9 12 21 12 21Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  car: 'M5 16h14M5 16v2.5M19 16v2.5M4 16l1.6-5.2A2 2 0 0 1 7.5 9.4h9a2 2 0 0 1 1.9 1.4L20 16M7.5 13.2h.01M16.5 13.2h.01',
  ruler: 'M3 17 17 3l4 4L7 21l-4-4Zm4-4 2 2m1-5 2 2m1-5 2 2',
  check: 'm5 12.5 4.2 4.2L19 7',
  checkCircle: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-4-9 2.8 2.8L16.5 9',
  phone: 'M5 4h3.5l1.5 4-2.2 1.4a11 11 0 0 0 6.8 6.8L16 14l4 1.5V19a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z',
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6 6 18',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  expand: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  arrowLeft: 'M19 12H5m6-6-6 6 6 6',
  chevL: 'm15 5-7 7 7 7',
  chevR: 'm9 5 7 7-7 7',
  map: 'M9 4 3 6.5v13.5L9 17.5l6 2.5 6-2.5V4l-6 2.5L9 4Zm0 0v13.5m6-11V20',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  filter: 'M4 6h16M7 12h10M10 18h4',
  gas: 'M12 3s5 4.8 5 10a5 5 0 0 1-10 0c0-2.7 1.5-4.4 2.5-5.5 0 2 1 3 2 3 0-3 .5-5.4.5-7.5Z',
  bolt: 'M13 3 5 14h6l-1 7 8-11h-6l1-7Z',
  drop: 'M12 3.5s6 6.4 6 10.5a6 6 0 0 1-12 0c0-4.1 6-10.5 6-10.5Z',
  pipe: 'M4 8h7a3 3 0 0 1 3 3v9M4 12h5a1 1 0 0 1 1 1v7M4 6v8',
  road: 'M8 3 4 21m12-18 4 18M12 4v2.5m0 4v3m0 4V20',
  tree: 'M12 21v-5m0 0-5.5.2L10 11H7.5L12 4l4.5 7H14l3.5 5.2L12 16Z',
  wave: 'M3 15c2 0 2-1.5 4.5-1.5S9.5 15 12 15s2-1.5 4.5-1.5S18.5 15 21 15M3 19c2 0 2-1.5 4.5-1.5S9.5 19 12 19s2-1.5 4.5-1.5S18.5 19 21 19M12 11V3l6 4-6 4',
  home: 'M4 11 12 4l8 7v9H4v-9Zm6 9v-5h4v5',
  calc: 'M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm2 4h8v3H8V7Zm0 7h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01M16 17.5h.01',
  pano: 'M3 8.5C3 7 7 5.5 12 5.5S21 7 21 8.5v7c0 1.5-4 3-9 3s-9-1.5-9-3v-7Zm6 1.5 3 3 2-2 3 3',
  share: 'M8.6 13.5l6.8 4M15.4 6.5l-6.8 4M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm12 7a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  cursor: 'm5 3 14 7-6 2-2 6L5 3Z',
  calendar: 'M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm-1 5h16M8 3v4m8-4v4',
  shield: 'M12 3 5 6v5c0 4.5 3 8.4 7 10 4-1.6 7-5.5 7-10V6l-7-3Z',
  external: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
}

export type IconName = keyof typeof P

export function Icon({ name, size, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={P[name]} />
    </svg>
  )
}

/** Знак «Версты»: верстовой столб — полосатый, как на старых трактах. */
export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
      <rect x="11" y="2" width="10" height="28" rx="2" fill="currentColor" />
      <path d="M11 9h10v4H11zM11 19h10v4H11z" fill="#b8622c" />
      <path d="M8 30h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}
