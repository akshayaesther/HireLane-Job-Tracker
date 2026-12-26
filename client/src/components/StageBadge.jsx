import { STAGE_STYLES } from '../constants/stages.js';

/** The stage name in its own colour. The name is always written out, so colour is never the only signal. */
export default function StageBadge({ stage, className = '' }) {
  const style = STAGE_STYLES[stage]?.badge ?? STAGE_STYLES.Wishlist.badge;
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${style} ${className}`}>
      {stage}
    </span>
  );
}
