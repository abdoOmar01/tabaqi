const paths = {
  plan: 'M5 4h14v16H5zM9 2v4M15 2v4M5 10h14M9 14h2M13 14h2',
  shopping: 'M4 7h16l-1.5 9h-13zM8 7l3-4M16 7l-3-4M9 20h.01M15 20h.01',
  scans: 'M4 20V4h16v16zM8 9h8M8 13h5M8 17h3',
  profile: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6',
  swap: 'M4 8h13l-3-3M20 16H7l3 3',
  check: 'M5 12.5l4.5 4.5L19 7.5',
} as const

export const Icon = ({ name }: { name: keyof typeof paths }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={paths[name]} />
  </svg>
)
