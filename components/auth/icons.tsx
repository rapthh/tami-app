// Dua ikon layar akun yang tidak ada di subset font ikon.
const props = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, className: "size-5" } as const;

export const LockReset = () => (
  <svg {...props}>
    <path d="M4 12a8 8 0 1 0 2.5-5.8L4 8.5M4 4v4.5h4.5" />
    <rect x="9" y="11" width="6" height="5" rx="1" />
    <path d="M10.5 11V9.5a1.5 1.5 0 0 1 3 0V11" />
  </svg>
);

export const MailCheck = () => (
  <svg {...props}>
    <path d="M12 19H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5M3.5 7l8.5 6 8.5-6M15 18l2 2 4-4" />
  </svg>
);
