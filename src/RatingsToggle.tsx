import { setRatingsOn, useRatingsOn } from './ratings'

/** Переключатель оценок: кто-то хочет сначала подумать сам. */
export function RatingsToggle({ label }: { label: string }) {
  const on = useRatingsOn()
  return <label className="switch"><input type="checkbox" checked={on} onChange={(e) => setRatingsOn(e.target.checked)} />{label}</label>
}
