export const STAGES = ['Wishlist', 'Applied', 'OA', 'Interview', 'Offer', 'Rejected', 'No response'];

export const SOURCES = ['LinkedIn', 'Naukri', 'Campus', 'Referral', 'Company site', 'Other'];

// Stages that mean "I have already applied". Creating an application directly in one of these
// (with an appliedDate) also records an Applied entry first.
export const POST_APPLIED_STAGES = ['OA', 'Interview', 'Offer', 'Rejected', 'No response'];
