/** Only paths on this site: a link that says where to go next must not send anyone elsewhere. */
export function safeNext(next: string | null): string {
  return next && /^\/(?![/\\])/.test(next) ? next : "/app";
}
