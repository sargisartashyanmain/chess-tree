import { useEffect, useRef } from 'react'
import type { Move } from 'chess.js'

/** Звуки собираются на лету: файлов нет, поэтому они работают и без интернета. */
const KEY = 'chess-sound'

type Layer = (ctx: BaseAudioContext, out: AudioNode, at: number) => void

/** Стук дерева: короткий низкий тон и щелчок. */
const knock = (freq: number, gain: number, after = 0): Layer => (ctx, out, start) => {
  const at = start + after
  const body = ctx.createOscillator()
  const level = ctx.createGain()
  body.frequency.setValueAtTime(freq * 1.7, at)
  body.frequency.exponentialRampToValueAtTime(freq, at + 0.025)
  level.gain.setValueAtTime(gain, at)
  level.gain.exponentialRampToValueAtTime(0.001, at + 0.11)
  body.connect(level).connect(out)
  body.start(at)
  body.stop(at + 0.12)

  const noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.03), ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3
  const click = ctx.createBufferSource()
  const filter = ctx.createBiquadFilter()
  const loud = ctx.createGain()
  click.buffer = noise
  filter.type = 'bandpass'
  filter.frequency.value = 1900
  loud.gain.value = gain * 0.9
  click.connect(filter).connect(loud).connect(out)
  click.start(at)
}

/** Мягкая нота, похожая на маримбу. */
const note = (freq: number, gain: number, after = 0, length = 0.3): Layer => (ctx, out, start) => {
  const at = start + after
  for (const [ratio, part] of [[1, 1], [4, 0.18]]) {
    const tone = ctx.createOscillator()
    const level = ctx.createGain()
    tone.frequency.value = freq * ratio
    level.gain.setValueAtTime(0.0001, at)
    level.gain.exponentialRampToValueAtTime(gain * part, at + 0.008)
    level.gain.exponentialRampToValueAtTime(0.0001, at + length / Math.sqrt(ratio))
    tone.connect(level).connect(out)
    tone.start(at)
    tone.stop(at + length + 0.02)
  }
}

export const SOUNDS = {
  move: [knock(190, 0.5)],
  capture: [knock(260, 0.4), knock(150, 0.65, 0.05)],
  castle: [knock(190, 0.5), knock(170, 0.5, 0.12)],
  check: [note(784, 0.22, 0.03, 0.25)],
  promotion: [note(587, 0.2, 0.04), note(880, 0.2, 0.13)],
  // Ответ звучит чуть позже, чтобы не слиться со стуком фигуры.
  right: [note(659, 0.26, 0.2), note(988, 0.26, 0.3, 0.4)],
  wrong: [note(208, 0.4, 0, 0.18), note(165, 0.4, 0.12, 0.28)],
  win: [note(523, 0.24, 0.25), note(659, 0.24, 0.36), note(784, 0.24, 0.47), note(1047, 0.28, 0.58, 0.7)],
  draw: [note(440, 0.24, 0.25), note(440, 0.24, 0.45, 0.45)],
  loss: [note(330, 0.3, 0.25), note(262, 0.3, 0.4), note(220, 0.32, 0.55, 0.6)],
  tick: [note(1200, 0.08, 0, 0.05)],
} satisfies Record<string, Layer[]>
export type Sound = keyof typeof SOUNDS

/** Из чего складывается звук хода: стук и, если нужно, нота поверх. */
export function moveSounds(move: Move): Sound[] {
  const base: Sound = move.captured ? 'capture' : move.san.startsWith('O-O') ? 'castle' : 'move'
  if (/[+#]$/.test(move.san)) return [base, 'check']
  return move.promotion ? [base, 'promotion'] : [base]
}

let on = true
try {
  on = localStorage.getItem(KEY) !== 'off'
} catch {
  // Хранилище недоступно: звук просто включён.
}
export const soundOn = () => on
export function setSound(next: boolean) {
  on = next
  unlock()
  try {
    localStorage.setItem(KEY, next ? 'on' : 'off')
  } catch {
    // Выбор забудется после закрытия страницы.
  }
}

let ctx: AudioContext | null = null
function unlock() {
  if (!on || typeof AudioContext === 'undefined') return
  ctx ??= new AudioContext()
  if (ctx.state !== 'running') ctx.resume().catch(() => {})
}
/** Браузер разрешает звук только после первого касания или нажатия клавиши. */
export function startSound() {
  for (const type of ['pointerdown', 'pointerup', 'click', 'keydown']) window.addEventListener(type, unlock, { capture: true, passive: true })
}

export function playSound(name: Sound, delay = 0) {
  if (!on || !ctx) return
  const now = ctx
  const play = () => SOUNDS[name].forEach((layer) => layer(now, now.destination, now.currentTime + delay))
  if (now.state === 'running') play()
  else now.resume().then(play, () => {})
}

/** Звук, когда на странице меняется итог: null — тишина. */
export function useSound(name: Sound | null) {
  useEffect(() => {
    if (name) playSound(name)
  }, [name])
}

/** Стук фигуры при смене позиции. Возвращает функцию «фигуру поставили рукой»: тогда стук без задержки. */
export function useMoveSound(fen: string, lastMove?: Move) {
  const before = useRef(fen)
  const byHand = useRef(false)
  useEffect(() => {
    const previous = before.current
    const delay = byHand.current ? 0 : 0.12
    before.current = fen
    byHand.current = false
    if (previous === fen || !lastMove) return
    // Полный звук у хода вперёд, а при возврате и переходах только стук.
    for (const name of previous === lastMove.before ? moveSounds(lastMove) : (['move'] as const)) playSound(name, delay)
  }, [fen])
  return () => {
    byHand.current = true
  }
}
