/**
 * Marca do Pulso TV, igual a public/icon.svg: branco de refletor no escuro, tinta no claro. A cor fica
 * com os times; a diagonal é a mesma que divide os dois no palco.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <clipPath id="logo-tile">
        <rect width="64" height="64" rx="14" />
      </clipPath>
      <g clipPath="url(#logo-tile)">
        <path fill="var(--logo-tile)" d="M0 0h64v64H0z" />
        <path className="logo-cut" fill="var(--logo-cut)" d="M-64 0H41L23 64H-64z" />
      </g>
      <path
        fill="var(--primary-foreground)"
        fillRule="evenodd"
        d="M17 14.5C17 13.1 18.1 12 19.5 12H34c8.8 0 15 5.900 15 14.200S42.800 40.500 34 40.500h-7v9c0 1.400-1.100 2.500-2.500 2.500h-5c-1.400 0-2.500-1.100-2.500-2.500zm11 5.400v12.700c0 1.200 1.300 1.900 2.300 1.300l9.900-6.350c.9-.6.9-1.900 0-2.500l-9.900-6.400c-1-.6-2.300.1-2.300 1.250z"
      />
    </svg>
  );
}
