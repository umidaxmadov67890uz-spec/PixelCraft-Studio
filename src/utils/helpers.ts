export const uid = (): string => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3);

export const clamp = (n: number, min: number, max: number): number => Math.min(max, Math.max(min, n));

export const round = (n: number, digits = 2): number => {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
};

/** Debounce with a cancel handle. */
export function debounce<A extends unknown[]>(fn: (...args: A) => void, ms: number) {
  let t: number | undefined;
  const wrapped = (...args: A) => {
    window.clearTimeout(t);
    t = window.setTimeout(() => fn(...args), ms);
  };
  wrapped.cancel = () => window.clearTimeout(t);
  return wrapped;
}
