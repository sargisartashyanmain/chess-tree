import { useEffect, useRef, useState } from 'react'
import golosCyr from '@fontsource-variable/golos-text/files/golos-text-cyrillic-wght-normal.woff2?url'
import golosLat from '@fontsource-variable/golos-text/files/golos-text-latin-wght-normal.woff2?url'
import podkovaCyr from '@fontsource-variable/podkova/files/podkova-cyrillic-wght-normal.woff2?url'
import podkovaLat from '@fontsource-variable/podkova/files/podkova-latin-wght-normal.woff2?url'
import { Icon } from './Icon'
import { t } from './i18n'
import { BOARDS, useLook } from './look'
import { usePieces } from './pieces'
import { pieceAt, SQUARES } from './vision'

export interface Card {
  title: string
  /** Крупное число или итог. */
  big: string
  note: string
  facts: [string, string | number][]
  fen: string
  side: 'w' | 'b'
  marks?: string[]
}

const FONTS: [string, string, string][] = [
  ['Podkova Variable', podkovaCyr, 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116'],
  ['Podkova Variable', podkovaLat, 'U+0000-00FF,U+2013-2026'],
  ['Golos Text Variable', golosCyr, 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116'],
  ['Golos Text Variable', golosLat, 'U+0000-00FF,U+2013-2026'],
]
const data = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })

/** Рисует карточку в PNG. Шрифты вкладываем внутрь: картинка не видит шрифтов страницы. */
async function toPng(svg: SVGSVGElement): Promise<Blob> {
  const copy = svg.cloneNode(true) as SVGSVGElement
  const faces = await Promise.all(FONTS.map(async ([name, url, range]) => `@font-face{font-family:'${name}';font-weight:400 900;src:url(${await data(await (await fetch(url)).blob())});unicode-range:${range}}`))
  const style = document.createElementNS('http://www.w3.org/2000/svg', 'style')
  style.textContent = faces.join('')
  copy.prepend(style)
  copy.setAttribute('width', '1200')
  copy.setAttribute('height', '630')
  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 630
  canvas.getContext('2d')!.drawImage(image, 0, 0)
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('png'))), 'image/png'))
}

/** Окно с карточкой: посмотреть, сохранить или отправить. */
export default function ShareCard({ card, onClose }: { card: Card; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const svg = useRef<SVGSVGElement>(null)
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle')
  const pieces = usePieces()
  const [light, dark] = BOARDS[useLook().board].colors
  useEffect(() => dialog.current!.showModal(), [])

  async function save(share: boolean) {
    setState('busy')
    try {
      const file = new File([await toPng(svg.current!)], 'chess-tree.png', { type: 'image/png' })
      if (share) await navigator.share({ files: [file], title: card.title }).catch((e) => { if (e.name !== 'AbortError') throw e })
      else {
        const url = URL.createObjectURL(file)
        const a = document.createElement('a')
        a.href = url
        a.download = file.name
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 1000)
      }
      setState('idle')
    } catch {
      setState('failed')
    }
  }
  const canShare = typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] })
  const cell = 510 / 8
  const place = (s: string) => {
    const x = s.charCodeAt(0) - 97
    const y = 8 - Number(s[1])
    return { x: 630 + (card.side === 'w' ? x : 7 - x) * cell, y: 60 + (card.side === 'w' ? y : 7 - y) * cell }
  }
  const serif = "'Podkova Variable', Georgia, serif"
  return (
    <dialog ref={dialog} className="share-card" aria-label={t('Карточка результата')} onClose={onClose} onClick={(e) => e.target === dialog.current && onClose()}>
      <button className="btn-close" aria-label={t('Закрыть')} onClick={onClose}><Icon name="close" /></button>
      <svg ref={svg} viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg" role="img" aria-label={`${card.title}. ${card.big}. ${card.note}`} fontFamily="'Golos Text Variable', system-ui, sans-serif">
        <rect width="1200" height="630" fill="#14281f" />
        <text x="60" y="92" fontSize="30" fill="#b5c7b9">{card.title}</text>
        <text x="60" y="212" fontSize={card.big.length > 9 ? (card.big.length > 15 ? 58 : 76) : 128} fontWeight="650" fontFamily={serif} fill="#ecd9b4">{card.big}</text>
        <text x="60" y="262" fontSize="28" fill="#f5efe0">{card.note}</text>
        {card.facts.map(([name, value], i) => (
          <g key={name} transform={`translate(60 ${338 + i * 56})`}>
            <text fontSize="28" fill="#b5c7b9">{name}</text>
            <text x="510" fontSize="30" fontWeight="650" textAnchor="end" fill="#f5efe0">{value}</text>
          </g>
        ))}
        <text x="60" y="578" fontSize="24" fill="#a9dc8e">{`${location.host}${location.pathname}`.replace(/\/$/, '')}</text>
        {SQUARES.map((s) => {
          const { x, y } = place(s)
          const code = pieceAt(card.fen, s)
          return (
            <g key={s}>
              <rect x={x} y={y} width={cell + 0.5} height={cell + 0.5} fill={(s.charCodeAt(0) + Number(s[1])) % 2 ? light : dark} />
              {card.marks?.includes(s) && <rect x={x} y={y} width={cell} height={cell} fill="#d6cd4a" fillOpacity="0.72" />}
              {code && <svg x={x} y={y} width={cell} height={cell}>{pieces[code]()}</svg>}
            </g>
          )
        })}
      </svg>
      <div className="hero-links">
        <button className="btn btn-main" disabled={state === 'busy'} onClick={() => save(false)}>{t('Сохранить картинку')}</button>
        {canShare && <button className="btn" disabled={state === 'busy'} onClick={() => save(true)}>{t('Поделиться')}</button>}
      </div>
      {state === 'failed' && <p className="down" role="alert">{t('Картинку не удалось создать. Попробуйте ещё раз.')}</p>}
    </dialog>
  )
}
