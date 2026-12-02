/**
 * The mark: an Argo float at the surface. Antenna and upper hull above the waterline in ink,
 * the submerged hull in the accent, with the float's collar across it.
 */
export function Logo({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M1.5 11h5M17.5 11h5" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M7 11h10v5.5a5 5 0 0 1-10 0z" fill="var(--accent)" />
      <rect x="7" y="5.75" width="10" height="16" rx="5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M12 1.25v4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <rect x="5.25" y="14.5" width="13.5" height="2.75" rx="1.375" fill="currentColor" />
    </svg>
  );
}
