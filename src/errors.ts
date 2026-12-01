export function errMsg(e: unknown): string {
  if (!(e instanceof Error)) return 'Erreur';
  return e.message.replace(/^Error invoking remote method '[^']+': Error: /, '');
}
