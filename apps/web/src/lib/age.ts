/** True from the 18th birthday onwards. The server makes the same check; this one only saves a wasted sign-up. */
export function isAdult(born: string, today = new Date()): boolean {
  const [y, m, d] = born.split("-").map(Number);
  if (!y || !m || !d) return false;
  return new Date(Date.UTC(y + 18, m - 1, d)) <= today;
}
