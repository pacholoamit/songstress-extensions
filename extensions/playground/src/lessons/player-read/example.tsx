// #region example
import { songstress } from 'songstress/client'
import { Text, useEffect, usePlayer, useState } from 'songstress/ui'

const at = (seconds: number) => `${Math.round(seconds)} s`

// Each hook tells what happened, however it happened: the app's own
// controls, a remote, a sleep timer. They observe; none blocks anything.
export function useHeard(heard: (event: string) => void) {
  useEffect(() => {
    const { hooks } = songstress
    const listening = [
      hooks.onPlay((song) => heard(`onPlay: ${song.title}`)),
      hooks.onPause((_, state) => heard(`onPause at ${at(state.positionS)}`)),
      hooks.onTrackChange((song) =>
        heard(`onTrackChange: ${song?.title ?? 'nothing'}`)),
      hooks.onSeek((positionS) => heard(`onSeek to ${at(positionS)}`)),
      hooks.onVolumeChange((volume) =>
        heard(`onVolumeChange: ${Math.round(volume * 100)} in 100`)),
      hooks.onShuffleChange((on) => heard(`onShuffleChange: ${on}`)),
      hooks.onRepeatChange((mode) => heard(`onRepeatChange: ${mode}`)),
      // waiting, ended or failed.
      hooks.onPlaybackState((state) => heard(`onPlaybackState: ${state}`)),
    ]
    return () => listening.forEach((one) => one.dispose())
  }, [])
}

// usePlayer keeps what player.getState answered current with the hooks;
// onProgress moves it on about once a second while a song plays.
export function NowPlaying() {
  const player = usePlayer()
  const [progress, setProgress] = useState<number | undefined>(undefined)
  useEffect(() => {
    const ticking = songstress.hooks.onProgress(setProgress)
    return () => ticking.dispose()
  }, [])
  if (!player?.song) return <Text tone="muted">Nothing plays now</Text>
  const how = player.playing ? 'Playing' : 'Paused'
  const where = at(progress ?? player.positionS)
  return <Text>{`${how}: ${player.song.title}, ${where}`}</Text>
}

// The state once, now; not-available while you listen privately.
export const stateNow = () => songstress.player.getState()
// #endregion
