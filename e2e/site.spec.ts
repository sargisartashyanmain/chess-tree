import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { Chess } from 'chess.js'
import puzzles from '../src/data/puzzles.json' with { type: 'json' }

/** Ошибки страницы проваливают любую проверку. */
test.beforeEach(({ page }) => {
  page.on('pageerror', (e) => { throw e })
})
const square = (page: Page, s: string) => page.locator(`#board-square-${s}`)
async function move(page: Page, from: string, to: string) {
  await square(page, from).click()
  await square(page, to).click()
}
const verdict = (page: Page) => page.locator('.verdict strong')

test('урок листается до конца и засчитывается', async ({ page }) => {
  await page.goto('/#/gambits/evans')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Гамбит Эванса')
  const next = page.locator('.controls .btn-main')
  for (let i = 0; i < 60 && !(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('chess-trainer') ?? '{}').lessons ?? {}).length)); i++) await next.click()
  await page.goto('/#/stats')
  await expect(page.locator('.facts')).toContainText('Изучено вариантов и примеров1')
})

test('планы в уроке: стрелка исчезает, когда ход сделан, карта полей включается', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#/gambits/evans')
  await page.getByRole('button', { name: 'Мой план', exact: true }).click()
  await page.getByRole('button', { name: 'План соперника' }).click()
  const pawn = page.getByRole('list', { name: 'Мой план' }).getByRole('listitem').filter({ hasText: 'c3' })
  await expect(pawn).not.toContainText('сделано')
  const arrows = await page.locator('.plan-layer .is-mine').count()
  for (let i = 0; i < 9; i++) await page.locator('.controls .btn-main').click()
  await expect(pawn).toContainText('сделано')
  expect(await page.locator('.plan-layer .is-mine').count()).toBeLessThan(arrows)
  await page.getByRole('button', { name: 'Карта полей' }).click()
  await expect(page.locator('.heat-mark').first()).toBeVisible()
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(violations.map((v) => `${v.id} ${v.nodes[0].target}`)).toEqual([])
  // В упражнениях подсказок нет, даже если карту оставили включённой.
  await page.goto('/#/vision/coords')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.locator('.heat-mark')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Карта полей' })).toHaveCount(0)
})

test('задача решается, рейтинг растёт, приходит награда', async ({ page }) => {
  const puzzle = puzzles.find((p) => p.moves.split(' ').length === 1)!
  await page.goto(`/#/puzzles/${puzzle.id}`)
  const chess = new Chess(puzzle.before)
  chess.move(puzzle.last)
  await expect(verdict(page)).toHaveText(chess.turn() === 'w' ? 'Ход белых' : 'Ход чёрных')
  // Сначала соперник делает свой ход.
  await expect(page.locator('.board .sr-only').first()).not.toBeEmpty()
  await move(page, puzzle.moves.slice(0, 2), puzzle.moves.slice(2, 4))
  if (puzzle.moves[4]) await page.locator('.promotion button').first().click()
  await expect(verdict(page)).toHaveText('Верно')
  await expect(page.locator('.meta .up')).toContainText('+')
  await expect(page.getByRole('status').filter({ hasText: 'Первый шаг' })).toBeVisible()
})

test('партия с компьютером: ответ, сдача и разбор с задачами из ошибок', async ({ page }) => {
  await page.goto('/#/play')
  await page.getByRole('button', { name: /Лиза/ }).click()
  await page.getByRole('button', { name: 'Начать партию' }).click()
  await move(page, 'f2', 'f3')
  await expect(verdict(page)).toHaveText('Ваш ход')
  // Ферзь отдан даром: это грубая ошибка при любом ответе соперника.
  await page.evaluate(() => localStorage.setItem('chess-game', JSON.stringify({ level: 2, side: 'w', opening: '', path: '/e2e4/e7e5/d1h5/b8c6' })))
  await page.reload()
  await page.getByRole('button', { name: 'Продолжить партию' }).click()
  await move(page, 'h5', 'h7')
  await expect(verdict(page)).toHaveText('Ваш ход')
  page.on('dialog', (d) => d.accept())
  await page.getByRole('button', { name: 'Сдаться' }).click()
  // Во время партии сайт ничего не оценивает.
  await expect(page.locator('.board-mark, .move-note')).toHaveCount(0)
  const over = page.getByRole('dialog')
  await expect(over).toContainText('Поражение')
  await over.getByRole('button', { name: 'Разобрать партию' }).click()
  // Пока движок считает, ни значков, ни точности не видно.
  await expect(page.locator('.review-wait')).toBeVisible()
  await expect(page.locator('main .badge, .accuracy')).toHaveCount(0)
  await expect(page.locator('.accuracy')).toContainText('Ваша точность', { timeout: 40_000 })
  await page.getByRole('button', { name: 'Смотреть по ходам' }).click()
  await expect(page.locator('.coach-says')).not.toBeEmpty()
  await expect(page.locator('.scales p')).not.toBeEmpty()
  await page.getByRole('button', { name: 'К началу' }).click()
  await page.getByRole('link', { name: 'Потренировать' }).click()
  await expect(page.getByText('В партии здесь была ошибка')).toBeVisible()
  await page.getByRole('button', { name: 'Решение' }).click()
  await expect(verdict(page)).toHaveText('Решение показано')
})

test('поиск открывается с клавиатуры и ведёт на страницу', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.keyboard.press('Control+k')
  await page.getByRole('combobox', { name: 'Поиск' }).fill('rfhj')
  await expect(page.locator('.search [role=option]').first()).toContainText('Каро')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/caro-black/)
})

test('доска работает с клавиатуры', async ({ page }) => {
  await page.goto('/#/board')
  const board = page.getByRole('application')
  await expect(board).toBeVisible()
  await page.locator('.back').focus()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Объёмная доска' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Карта полей' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(board).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  await expect(board).toContainText('e4, пусто, можно пойти')
  await page.keyboard.press('Enter')
  await expect(verdict(page)).toHaveText('Ход чёрных')
  await expect(board).toContainText('пешка e2 – e4')
})

test('шахи и взятия: найденные ходы засчитываются', async ({ page }) => {
  await page.goto('/#/vision/checks')
  await page.getByRole('button', { name: 'Начать' }).click()
  await expect(verdict(page)).toHaveText(/Ход/)
  // Читаем позицию с доски и сами находим все шахи и взятия.
  const placed = await page.locator('[data-square]').evaluateAll((all) => all.map((s) => [s.getAttribute('data-square')!, s.querySelector('[data-piece]')?.getAttribute('data-piece') ?? '']))
  const at = Object.fromEntries(placed)
  const rows = [8, 7, 6, 5, 4, 3, 2, 1].map((r) => [...'abcdefgh'].map((f) => { const c = at[f + r]; return !c ? '1' : c[0] === 'w' ? c[1] : c[1].toLowerCase() }).join(''))
  const side = (await verdict(page).textContent()) === 'Ход белых' ? 'w' : 'b'
  const fen = `${rows.join('/').replace(/1+/g, (x) => String(x.length))} ${side} - - 0 1`
  const good = new Chess(fen).moves({ verbose: true }).filter((m) => !m.promotion && (m.captured || /[+#]/.test(m.san)))
  expect(good.length).toBeGreaterThan(0)
  await move(page, good[0].from, good[0].to)
  await expect(page.locator('.meta')).toContainText('Найдено 1')
})

test('вслепую: верные ответы засчитываются', async ({ page }) => {
  // Случайность одна и та же после каждой загрузки: ошибка показывает ответ, а в следующий раз мы его уже знаем.
  await page.addInitScript(() => { let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647 })
  const known: string[] = []
  for (let i = 0; i < 5; i++) {
    await page.goto('about:blank')
    await page.goto('/#/vision/blind')
    await page.getByRole('button', { name: 'Начать' }).click()
    for (const answer of known) await page.locator('.piece-choice').getByRole('button', { name: answer, exact: true }).click()
    await expect(page.locator('.meta')).toContainText(`Верно ${known.length}`)
    const square = (await verdict(page).textContent())!.match(/[a-h][1-8]/)![0]
    await page.locator('.piece-choice').getByRole('button', { name: 'Пусто', exact: true }).click()
    const text = (await verdict(page).textContent())!
    if (!text.startsWith('На ')) known.push('Пусто')
    else {
      expect(text).toContain(square)
      known.push(text.split(': ').slice(1).join(': '))
    }
  }
  expect(known).toHaveLength(5)
})

test('друг входит по ссылке: ход, фраза и сдача', async ({ browser, page }) => {
  // Нужен внешний сервис PeerJS, поэтому публикацию сайта эта проверка не держит.
  test.skip(Boolean(process.env.CI), 'зависит от чужого сервера')
  await page.goto('/#/friend')
  await page.getByRole('button', { name: 'Белые' }).click()
  await expect(page.locator('select').last()).toBeEnabled()
  await page.locator('.setup select').selectOption('evans')
  await page.getByRole('button', { name: 'Создать ссылку' }).click()
  await expect(page.getByAltText(/QR/)).toBeVisible()
  const link = await page.locator('.invite input').inputValue()
  await expect(page.getByText('Ждём соперника')).toBeVisible()
  const friend = await (await browser.newContext()).newPage()
  await friend.goto(link)
  await friend.getByRole('button', { name: 'Присоединиться' }).click()
  await expect(verdict(friend)).toHaveText('Ваш ход')
  await friend.getByText('Сказать').click()
  await friend.getByRole('button', { name: 'Привет!' }).click()
  await expect(page.locator('.talk-said')).toContainText('Привет!')
  await move(friend, 'c5', 'b4')
  await expect(verdict(page)).toHaveText('Ваш ход')
  page.on('dialog', (d) => d.accept())
  await page.getByRole('button', { name: 'Сдаться' }).click()
  await expect(verdict(friend)).toHaveText('Вы победили')
  await expect(friend.locator('.score')).toContainText('1 : 0')
  await friend.getByRole('dialog').getByRole('button', { name: 'Реванш' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Реванш' }).click()
  await expect(friend.locator('.score')).toContainText('1 : 0')
  await expect(verdict(page)).toHaveText('Ваш ход')
})

test('знакомство с сайтом: Росток показывает разделы и ведёт к тесту', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Показать сайт за полминуты' }).click()
  const tour = page.getByRole('dialog')
  for (const name of ['Здесь уроки', 'Здесь задачи', 'Здесь играют', 'Здесь ваш путь']) {
    await expect(tour.getByRole('heading')).toHaveText(name)
    await expect(tour.locator('.tour-spot')).toBeVisible()
    await tour.getByRole('button', { name: 'Дальше' }).click()
  }
  await expect(tour.getByRole('heading')).toHaveText('Вот и всё')
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(violations.map((v) => v.id)).toEqual([])
  await page.keyboard.press('Escape')
  await expect(tour).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Показать сайт за полминуты' })).toHaveCount(0)
})

test('объёмная доска: ход мышью и с клавиатуры, карандаш возвращает плоскую', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#/board')
  await page.getByRole('button', { name: 'Объёмная доска' }).click()
  const canvas = page.locator('.board3d canvas')
  await expect(canvas).toBeVisible()
  await page.waitForTimeout(500)
  const box = (await canvas.boundingBox())!
  const at = (x: number, y: number) => page.mouse.click(box.x + box.width * x, box.y + box.height * y)
  await at(0.553, 0.645)
  await at(0.558, 0.51)
  const board = page.getByRole('application')
  await expect(board).toContainText('пешка e2 – e4')
  await page.getByRole('button', { name: 'Карта полей' }).focus()
  await page.keyboard.press('Tab')
  await expect(board).toContainText('e2, пусто')
  await expect(page.locator('.board-cursor')).toBeVisible()
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(violations.map((v) => `${v.id} ${v.nodes[0].target}`)).toEqual([])
  await page.getByRole('button', { name: 'Рисовать на доске' }).click()
  await expect(canvas).toHaveCount(0)
})

test('великая партия досмотрена: наклейка в альбоме, имя и история недели', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#/classics/vienna')
  await page.getByRole('slider', { name: 'Ход партии' }).press('End')
  await expect(page.getByRole('link', { name: 'Наклейка в альбоме' })).toBeVisible()
  await page.getByRole('link', { name: 'Наклейка в альбоме' }).click()
  await page.getByRole('button', { name: /Великие партии/ }).click()
  await expect(page.locator('.album .is-got')).toContainText(/Мат\sза\s11\sходов/)
  await page.getByRole('textbox', { name: 'Ваше имя' }).fill('Анна')
  await page.reload()
  await expect(page.getByRole('textbox', { name: 'Ваше имя' })).toHaveValue('Анна')
  await page.getByRole('link', { name: 'Моя неделя' }).click()
  const story = page.getByRole('dialog', { name: 'Моя неделя' })
  await expect(story).toBeVisible()
  await story.getByRole('button', { name: 'Закрыть' }).click()
  await expect(page).toHaveURL(/#\/me$/)
})

const PAGES = ['', 'roadmap', 'gambits', 'gambits/evans', 'gambits/evans/map', 'puzzles', 'puzzles/blitz', 'play', 'friend', 'games', 'own', 'vision', 'vision/coords', 'repertoire', 'review', 'board', 'stats', 'settings', 'test', 'me', 'privacy', 'me/story', 'classics', 'classics/opera']
for (const theme of ['dark', 'light', 'night', 'book', 'marble']) for (const half of [0, 1])
  test(`доступность страниц, тема ${theme}, часть ${half + 1}`, async ({ page }) => {
    test.setTimeout(180_000)
    // Полупрозрачный текст посреди появления — не ошибка контраста.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.addInitScript((x) => localStorage.setItem('chess-look', JSON.stringify({ theme: x })), theme)
    const bad: string[] = []
    for (const p of PAGES.filter((_, i) => i % 2 === half)) {
      await page.goto(`/#/${p}`)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await page.waitForTimeout(300)
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
      for (const v of violations) bad.push(`${p || 'home'}: ${v.id} ${v.nodes.slice(0, 3).map((n) => `${n.target} ${(n.any[0]?.message ?? n.failureSummary ?? '').slice(0, 140)}`).join(' | ')}`)
    }
    expect(bad).toEqual([])
  })

test('на телефоне ничего не вылезает за край', async ({ page }) => {
  test.setTimeout(120_000)
  // Без плавного перехода: иначе измерим прошлую страницу.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 360, height: 740 })
  // Длинная серия и большой рейтинг занимают в шапке больше всего места.
  await page.addInitScript(() => {
    const days = Object.fromEntries(Array.from({ length: 120 }, (_, i) => [new Date(Date.now() - i * 864e5).toLocaleDateString('sv'), { puzzles: 1, lessons: 0, endgames: 0, reviews: 0, games: 0, drills: 0, rating: 2100 }]))
    localStorage.setItem('chess-trainer', JSON.stringify({ rating: 2100, rated: 50, days }))
  })
  const wide: string[] = []
  for (const p of PAGES) {
    await page.goto(`/#/${p}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const width = await page.evaluate(() => document.documentElement.scrollWidth)
    if (width > 360) wide.push(`${p}: ${width}`)
    await expect(page.locator('.top-flame')).toHaveText('120')
  }
  expect(wide).toEqual([])
})
