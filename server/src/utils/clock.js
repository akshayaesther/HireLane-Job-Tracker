// A tiny wrapper around "what time is it now?". Tests can freeze it to check edge cases
// (for example 00:15 IST, when the UTC date is still yesterday). Production never changes it.

let override = null;

export function now() {
  return override ? override() : new Date();
}

/** Tests only: pass a function returning a Date, or null to go back to the real clock. */
export function setClock(fn) {
  override = fn;
}
