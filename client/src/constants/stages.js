export const STAGES = ['Wishlist', 'Applied', 'OA', 'Interview', 'Offer', 'Rejected', 'No response'];

export const SOURCES = ['LinkedIn', 'Naukri', 'Campus', 'Referral', 'Company site', 'Other'];

// Stages that mean "already applied" (same list as the server).
export const POST_APPLIED_STAGES = ['OA', 'Interview', 'Offer', 'Rejected', 'No response'];

// One distinct colour per stage. The accent teal is kept for buttons and links, so no stage uses it.
// The class names are written out in full so Tailwind can find them.
// "No response" also has a dashed border, so it never relies on colour alone.
export const STAGE_STYLES = {
  Wishlist: { badge: 'bg-stone-100 text-stone-700 ring-1 ring-inset ring-stone-300', dot: 'bg-stone-400' },
  Applied: { badge: 'bg-sky-100 text-sky-800 ring-1 ring-inset ring-sky-300', dot: 'bg-sky-500' },
  OA: { badge: 'bg-amber-100 text-amber-900 ring-1 ring-inset ring-amber-300', dot: 'bg-amber-500' },
  Interview: { badge: 'bg-indigo-100 text-indigo-800 ring-1 ring-inset ring-indigo-300', dot: 'bg-indigo-500' },
  Offer: { badge: 'bg-emerald-100 text-emerald-800 ring-1 ring-inset ring-emerald-300', dot: 'bg-emerald-500' },
  Rejected: { badge: 'bg-rose-100 text-rose-800 ring-1 ring-inset ring-rose-300', dot: 'bg-rose-500' },
  'No response': {
    badge: 'bg-white text-stone-600 border border-dashed border-stone-400',
    dot: 'bg-stone-300 ring-1 ring-stone-400',
  },
};
