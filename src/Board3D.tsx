import { useEffect, useRef } from 'react'
import {
  AmbientLight, BoxGeometry, BufferGeometry, CanvasTexture, CircleGeometry, Color, DirectionalLight, DoubleSide, ExtrudeGeometry, Group, HemisphereLight,
  LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Raycaster, RingGeometry, Scene, Shape,
  ShapeGeometry, SphereGeometry, SRGBColorSpace,  Vector2, Vector3, WebGLRenderer,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Move } from 'chess.js'
import { SQUARES, pieceAt } from './vision'

export interface Arrow { from: string; to: string; color: string }
interface Props {
  fen: string
  lastMove?: Move
  flipped: boolean
  /** Краска полей: последний ход, выбранная фигура, карта полей. */
  tints: Record<string, { color: string; alpha: number }>
  /** Куда можно пойти: true — там взятие. */
  dots: Record<string, boolean>
  selected: string | null
  arrows: Arrow[]
  mated: string | null
  colors: { light: string; dark: string; onDark: string; texture: string | null; white: string; black: string }
  coords: boolean
  ms: number
  movable: (square: string) => boolean
  onPress: (square: string) => void
  /** Где на картинке центр поля, в процентах: туда ставят значки. */
  onPlace: (place: (square: string) => { left: string; top: string }) => void
  onFail: () => void
}

// ── Фигуры: выточены на станке, как настоящие. Радиус и высота в долях поля. ──
const lathe = (points: [number, number][]) => new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), 36)
const FOOT: [number, number][] = [[0, 0], [0.36, 0], [0.37, 0.05], [0.33, 0.1], [0.34, 0.14], [0.27, 0.19]]
/** Все части приводим к одному виду, иначе их не склеить в одну сетку. */
function join(...parts: BufferGeometry[]) {
  const plain = parts.map((p) => {
    const g = p.index ? p.toNonIndexed() : p
    g.deleteAttribute('uv')
    return g
  })
  return mergeGeometries(plain)
}
const ball = (r: number, y: number) => new SphereGeometry(r, 24, 16).translate(0, y, 0)

function knight() {
  // Голова коня сбоку, мордой вправо.
  const s = new Shape()
  s.moveTo(-0.22, 0.17)
  s.bezierCurveTo(-0.32, 0.42, -0.3, 0.72, -0.08, 0.92)
  s.lineTo(-0.05, 1.06)
  s.lineTo(0.05, 0.94)
  s.bezierCurveTo(0.17, 0.9, 0.24, 0.78, 0.36, 0.66)
  s.bezierCurveTo(0.42, 0.6, 0.38, 0.49, 0.29, 0.5)
  s.bezierCurveTo(0.2, 0.52, 0.14, 0.57, 0.06, 0.56)
  s.bezierCurveTo(0.12, 0.44, 0.22, 0.34, 0.22, 0.17)
  const head = new ExtrudeGeometry(s, { depth: 0.13, bevelEnabled: true, bevelThickness: 0.055, bevelSize: 0.045, bevelSegments: 4, curveSegments: 14 }).translate(0, 0, -0.065)
  return join(lathe(FOOT.concat([[0, 0.2]])), head)
}
const BUILD: Record<string, () => BufferGeometry> = {
  P: () => join(lathe([[0, 0], [0.29, 0], [0.3, 0.05], [0.26, 0.1], [0.27, 0.13], [0.17, 0.2], [0.1, 0.36], [0.09, 0.44], [0.18, 0.47], [0.18, 0.5], [0, 0.52]]), ball(0.155, 0.62)),
  R: () => join(lathe([...FOOT, [0.2, 0.3], [0.18, 0.56], [0.26, 0.62], [0.27, 0.76], [0.19, 0.76], [0.19, 0.69], [0, 0.69]]), ...Array.from({ length: 6 }, (_, i) => new BoxGeometry(0.1, 0.09, 0.13).translate(0, 0.79, 0.22).rotateY((i * Math.PI) / 3))),
  N: knight,
  B: () => join(lathe([...FOOT, [0.15, 0.32], [0.11, 0.56], [0.2, 0.6], [0.2, 0.63], [0.12, 0.66], [0.17, 0.76], [0.14, 0.88], [0.05, 0.98], [0, 1]]), ball(0.05, 1.03)),
  Q: () => join(lathe([...FOOT, [0.17, 0.34], [0.12, 0.7], [0.22, 0.75], [0.22, 0.78], [0.13, 0.82], [0.22, 1.02], [0.17, 1.02], [0.12, 0.97], [0, 1]]), ...Array.from({ length: 8 }, (_, i) => new SphereGeometry(0.037, 10, 8).translate(0, 1.05, 0.2).rotateY((i * Math.PI) / 4)), ball(0.065, 1.07)),
  K: () => join(lathe([...FOOT, [0.18, 0.34], [0.13, 0.74], [0.23, 0.79], [0.23, 0.82], [0.14, 0.86], [0.21, 1.06], [0.19, 1.1], [0, 1.15]]), new BoxGeometry(0.06, 0.24, 0.06).translate(0, 1.25, 0), new BoxGeometry(0.18, 0.06, 0.06).translate(0, 1.27, 0)),
}
const shapes = new Map<string, BufferGeometry>()
const shapeOf = (type: string) => {
  let g = shapes.get(type)
  if (!g) shapes.set(type, (g = BUILD[type]()))
  return g
}

const spot = (square: string) => new Vector3(square.charCodeAt(0) - 97 - 3.5, 0, 4.5 - Number(square[1]))
const squareAt = (v: Vector3) => {
  const [x, y] = [Math.floor(v.x + 4), Math.floor(4 - v.z) + 1]
  return x >= 0 && x < 8 && y >= 1 && y <= 8 ? `${'abcdefgh'[x]}${y}` : null
}
const ease = (x: number) => 1 - (1 - x) ** 3

/** Сцена живёт отдельно от React: он только говорит, что изменилось. Кадры рисуются, лишь когда есть что показать. */
function makeStage(canvas: HTMLCanvasElement, box: HTMLElement) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  renderer.outputColorSpace = SRGBColorSpace
  const scene = new Scene()
  const camera = new PerspectiveCamera(31, 1, 1, 60)
  scene.add(new HemisphereLight('#fff6e6', '#5b4a3a', 1.7), new AmbientLight('#ffffff', 0.35))
  const sun = new DirectionalLight('#fff1d8', 2.6)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 })
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.02
  scene.add(sun)

  const board = new Group()
  const marks = new Group()
  const men = new Group()
  scene.add(board, marks, men)
  const material = { w: new MeshStandardMaterial({ roughness: 0.42, metalness: 0.02 }), b: new MeshStandardMaterial({ roughness: 0.38, metalness: 0.04 }) }
  let actors = new Map<string, Mesh>()
  let frame = 0
  let tweens: { began: number; ms: number; step: (x: number) => void; end?: () => void }[] = []

  function draw(now = performance.now()) {
    frame = 0
    tweens = tweens.filter((w) => {
      const x = w.ms <= 0 ? 1 : Math.min(1, Math.max(0, (now - w.began) / w.ms))
      w.step(ease(x))
      if (x === 1) w.end?.()
      return x < 1
    })
    renderer.render(scene, camera)
    if (tweens.length) frame = requestAnimationFrame(draw)
  }
  const wake = () => { if (!frame) frame = requestAnimationFrame(draw) }
  const tween = (ms: number, step: (x: number) => void, end?: () => void) => {
    tweens.push({ began: performance.now(), ms, step, end })
    wake()
  }
  const clear = (g: Group) => {
    g.traverse((o) => {
      if (!(o instanceof Mesh)) return
      o.geometry.dispose()
      for (const m of [o.material].flat()) { m.map?.dispose(); m.dispose() }
    })
    g.clear()
  }

  return {
    camera, wake, renderer,
    resize() {
      const size = box.clientWidth
      if (!size) return
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
      renderer.setSize(size, size, false)
      wake()
    },
    look(flipped: boolean) {
      const k = flipped ? -1 : 1
      camera.position.set(0, 14.8, 12.2 * k)
      camera.lookAt(0, 0, 0.3 * k)
      camera.updateMatrixWorld()
      sun.position.set(-5 * k, 11, 3 * k)
      wake()
    },
    paint(c: Props['colors'], coords: boolean, flipped: boolean) {
      clear(board)
      material.w.color.set(c.white)
      material.b.color.set(c.black)
      const wood = new Color(c.dark).lerp(new Color('#1a0f08'), 0.45)
      const frameMesh = new Mesh(new BoxGeometry(9.1, 0.42, 9.1).translate(0, -0.235, 0), new MeshStandardMaterial({ color: wood, roughness: 0.6 }))
      frameMesh.receiveShadow = true
      board.add(frameMesh)
      // Поля рисуем на холсте: рисунок дерева полупрозрачный и ложится поверх цвета, как на плоской доске.
      const cloth = document.createElement('canvas')
      cloth.width = cloth.height = 1024
      const pen = cloth.getContext('2d')!
      for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) {
        pen.fillStyle = (x + y) % 2 ? c.dark : c.light
        pen.fillRect(x * 128, y * 128, 128, 128)
      }
      const map = new CanvasTexture(cloth)
      map.colorSpace = SRGBColorSpace
      map.anisotropy = renderer.capabilities.getMaxAnisotropy()
      if (c.texture) {
        const image = new Image()
        image.onload = () => {
          pen.drawImage(image, 0, 0, 1024, 1024)
          map.needsUpdate = true
          wake()
        }
        image.src = c.texture
      }
      const top = new Mesh(new PlaneGeometry(8, 8).rotateX(-Math.PI / 2), new MeshStandardMaterial({ map, roughness: 0.6 }))
      top.receiveShadow = true
      board.add(top)
      if (coords) for (let i = 0; i < 8; i++) for (const file of [true, false]) {
        const label = document.createElement('canvas')
        label.width = label.height = 64
        const ctx = label.getContext('2d')!
        ctx.font = '600 44px "Golos Text Variable", system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = c.light
        ctx.fillText(file ? 'abcdefgh'[i] : String(8 - i), 32, 34)
        const map = new CanvasTexture(label)
        map.colorSpace = SRGBColorSpace
        const mesh = new Mesh(new PlaneGeometry(0.42, 0.42), new MeshBasicMaterial({ map, transparent: true }))
        const k = flipped ? -1 : 1
        mesh.rotation.set(-Math.PI / 2, 0, flipped ? Math.PI : 0)
        mesh.position.set(file ? i - 3.5 : -4.27 * k, -0.02, file ? 4.27 * k : i - 3.5)
        board.add(mesh)
      }
      wake()
    },
    mark({ tints, dots, arrows }: Pick<Props, 'tints' | 'dots' | 'arrows'>) {
      clear(marks)
      const flat = (g: BufferGeometry, color: string, opacity: number, y: number) => {
        const m = new Mesh(g.rotateX(-Math.PI / 2), new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: DoubleSide }))
        m.position.y = y
        m.renderOrder = Math.round(y * 1000)
        marks.add(m)
        return m
      }
      for (const [s, { color, alpha }] of Object.entries(tints)) flat(new PlaneGeometry(1, 1), color, alpha, 0.004).position.add(spot(s))
      for (const [s, take] of Object.entries(dots)) flat(take ? new RingGeometry(0.4, 0.47, 40) : new CircleGeometry(0.16, 28), '#20362a', 0.85, 0.008).position.add(spot(s))
      for (const { from, to, color } of arrows) {
        const [a, b] = [spot(from), spot(to)]
        const len = a.distanceTo(b)
        const s = new Shape()
        const outline: [number, number][] = [[0.3, 0.09], [len - 0.5, 0.09], [len - 0.5, 0.26], [len - 0.06, 0], [len - 0.5, -0.26], [len - 0.5, -0.09], [0.3, -0.09]]
        outline.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)))
        const m = flat(new ShapeGeometry(s), color, 0.88, 0.014)
        m.position.add(a)
        m.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x)
      }
      wake()
    },
    /** Расставляет фигуры. Ту, что ходила, ведёт по доске, взятую убирает. */
    set(fen: string, last: Move | undefined, ms: number, selected: string | null, mated: string | null) {
      const next = new Map<string, Mesh>()
      const old = new Map(actors)
      const want = SQUARES.flatMap((s) => { const code = pieceAt(fen, s); return code ? [[s, code] as const] : [] })
      const take = (from: string, code: string) => {
        const m = old.get(from)
        if (m?.userData.code !== code) return null
        old.delete(from)
        return m
      }
      const left: (readonly [string, string])[] = []
      for (const [s, code] of want) {
        const m = take(s, code)
        if (m) next.set(s, m)
        else left.push([s, code])
      }
      for (const [s, code] of left) {
        // Откуда фигура пришла: сначала верим последнему ходу, потом ищем такую же среди оставшихся.
        const from = last && last.to === s && old.get(last.from)?.userData.code === code ? last.from : [...old].find(([, m]) => m.userData.code === code)?.[0]
        let m = from ? take(from, code) : null
        if (!m) {
          m = new Mesh(shapeOf(code[1]), material[code[0] as 'w' | 'b'])
          m.userData.code = code
          m.castShadow = m.receiveShadow = true
          if (code[1] === 'N') m.rotation.y = code[0] === 'w' ? 0.12 : -0.4
          m.position.copy(spot(s))
          men.add(m)
        }
        next.set(s, m)
      }
      for (const m of old.values()) tween(ms * 0.7, (x) => m.scale.setScalar(1 - x * 0.999), () => men.remove(m))
      for (const [s, m] of next) {
        const to = spot(s)
        const lift = s === selected ? 0.22 : 0
        const [a, tilt] = [m.position.clone(), m.rotation.z]
        const fall = s === mated ? 1.45 : 0
        const jump = m.userData.code[1] === 'N' && Math.hypot(a.x - to.x, a.z - to.z) > 0.5 ? 0.9 : 0
        if (a.distanceTo(new Vector3(to.x, lift, to.z)) < 0.001 && tilt === fall) continue
        tween(fall ? Math.max(ms, 1) * 3 : ms, (x) => {
          // Новый ход мог начаться раньше, чем закончился этот.
          if (m.userData.goal !== s) return
          m.position.set(a.x + (to.x - a.x) * x, a.y + (lift - a.y) * x + Math.sin(Math.PI * x) * jump, a.z + (to.z - a.z) * x)
          m.rotation.z = tilt + (fall - tilt) * x
        })
        m.userData.goal = s
      }
      actors = next
      wake()
    },
    pick(e: { clientX: number; clientY: number }) {
      const r = canvas.getBoundingClientRect()
      const ray = new Raycaster()
      ray.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera)
      const ground = () => {
        const { origin, direction } = ray.ray
        return squareAt(origin.clone().addScaledVector(direction, -origin.y / direction.y))
      }
      const hit = ray.intersectObjects(men.children, false)[0]
      return { ground: ground(), piece: hit ? [...actors].find(([, m]) => m === hit.object)?.[0] ?? null : null }
    },
    project(square: string) {
      const v = spot(square).setY(0.02).project(camera)
      return [(v.x + 1) * 50, (1 - v.y) * 50] as const
    },
    close() {
      cancelAnimationFrame(frame)
      clear(board)
      clear(marks)
      material.w.dispose()
      material.b.dispose()
      renderer.dispose()
    },
  }
}

export default function Board3D(props: Props) {
  const { fen, lastMove, flipped, tints, dots, selected, arrows, mated, colors, coords, ms } = props
  const canvas = useRef<HTMLCanvasElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const stage = useRef<ReturnType<typeof makeStage> | null>(null)
  const latest = useRef(props)
  latest.current = props

  useEffect(() => {
    let s: ReturnType<typeof makeStage>
    try {
      s = makeStage(canvas.current!, box.current!)
    } catch {
      return latest.current.onFail()
    }
    stage.current = s
    const lost = (e: Event) => { e.preventDefault(); latest.current.onFail() }
    canvas.current!.addEventListener('webglcontextlost', lost)
    const el = canvas.current!
    s.resize()
    const watch = new ResizeObserver(s.resize)
    watch.observe(box.current!)
    return () => {
      watch.disconnect()
      el.removeEventListener('webglcontextlost', lost)
      s.close()
      stage.current = null
    }
  }, [])

  const { light, dark, texture, white, black } = colors
  useEffect(() => {
    const s = stage.current
    if (!s) return
    s.look(flipped)
    s.paint(colors, coords, flipped)
    latest.current.onPlace((square) => {
      const [x, y] = s.project(square)
      // Значки шириной в восьмую часть доски ставим центром на поле.
      return { left: `${x - 6.25}%`, top: `${y - 6.25}%` }
    })
  }, [flipped, light, dark, texture, white, black, coords])
  useEffect(() => stage.current?.set(fen, lastMove, ms, selected, mated), [fen, selected, mated, ms])
  const key = JSON.stringify([tints, dots, arrows])
  useEffect(() => stage.current?.mark({ tints, dots, arrows }), [key])

  const from = useRef<string | null>(null)
  /** Высокая фигура закрывает поле за собой: если туда можно пойти, верим полю. */
  function find(e: { clientX: number; clientY: number }) {
    const { ground, piece } = stage.current!.pick(e)
    if (selected && ground && ground in dots) return ground
    if (selected && piece && piece in dots) return piece
    if (piece && ground && !latest.current.movable(piece) && latest.current.movable(ground)) return ground
    return piece ?? ground
  }
  return (
    <div ref={box} className="board3d">
      <canvas
        ref={canvas}
        onPointerDown={(e) => {
          if (e.button !== 0 || !stage.current) return
          const square = find(e)
          if (!square) return
          from.current = square
          props.onPress(square)
        }}
        onPointerUp={(e) => {
          const began = from.current
          from.current = null
          if (!began || !selected || !stage.current) return
          // Перетащили: отпускаем над другим полем.
          const square = find(e)
          if (square && square !== began && square in dots) props.onPress(square)
        }}
        onPointerMove={(e) => {
          if (e.pointerType !== 'mouse' || !stage.current) return
          const square = find(e)
          e.currentTarget.style.cursor = square && (square in dots || props.movable(square)) ? 'pointer' : 'default'
        }}
      />
    </div>
  )
}
