// What the greeting says, from the three practice settings: shared by the
// lesson page and the server's command, so both say the same.

/** The greeting, said `times` times, in capitals when `loud`. */
export function greetingOf(greeting: string | undefined, times: number | undefined, loud: boolean | undefined): string {
  const said = Array.from({ length: Math.min(3, Math.max(1, Math.round(times ?? 1))) }, () => greeting?.trim() || 'Hello').join(' ')
  return loud ? said.toUpperCase() : said
}
