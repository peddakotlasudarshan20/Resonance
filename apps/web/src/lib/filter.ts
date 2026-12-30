const words = (s: string) => s.toLowerCase().split(/[^\p{L}\p{N}+#.]+/u).filter(Boolean);

/**
 * Finds things the way people type them. First whatever contains the whole phrase or all of its words; if nothing does,
 * whatever contains any one of them, so "aws devops course" still leads to AWS and DevOps.
 */
export function matcher(typed: string, everything: readonly string[]): (name: string) => boolean {
  const phrase = typed.trim().toLowerCase();
  if (!phrase) return () => true;
  const parts = words(phrase);
  const all = (name: string) => { const n = name.toLowerCase(); return n.includes(phrase) || (parts.length > 0 && parts.every((p) => n.includes(p))); };
  if (everything.some(all)) return all;
  // Very short words are inside almost everything, so they count only when they stand alone.
  return (name) => { const own = words(name); return parts.some((p) => (p.length > 2 ? own.some((w) => w.startsWith(p)) : own.includes(p))); };
}
