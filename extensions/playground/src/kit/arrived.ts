// Whether a kept value changed while a lesson is open: what a server's command
// wrote for the member reaching the page. The value at the first read is what
// was there before; any other seen after it has arrived since. The Forms,
// Handlers and On the server lessons each wait for their command so.

import { useEffect, useRef } from 'songstress/ui'

/** Calls `arrived` once the value differs from the one the first read answered. */
export function useArrived(value: unknown, loading: boolean, arrived: () => void): void {
  const before = useRef<string | undefined>(undefined)
  useEffect(() => {
    if (loading) return
    const now = JSON.stringify(value)
    if (before.current === undefined) before.current = now
    else if (now !== before.current) arrived()
  }, [loading, value])
}
