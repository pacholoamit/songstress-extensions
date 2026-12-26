// The practice songs the lesson adds up: made up, a length for each.

/** How many there are. */
export const SONGS = 900

/** How long one plays, in seconds: two to six minutes. */
export const secondsOf = (song: number) => 120 + ((song * 37) % 240)
