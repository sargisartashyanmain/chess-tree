import { expect, test, type Browser, type Page } from '@playwright/test'

const PROJECT = 'chess-tree-2d82b'
const DOCS = `http://127.0.0.1:8085/v1/projects/${PROJECT}/databases/(default)/documents`
const today = new Date().toLocaleDateString('sv')
const day = (puzzles: number) => ({ puzzles, lessons: 0, endgames: 0, reviews: 0, games: 0, drills: 0, rating: 1300 })
const progress = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('chess-trainer') ?? '{}'))
const saved = (page: Page) => expect(page.locator('.account [role=status]')).toHaveText('Прогресс сохранён в аккаунте.')

/** Новое устройство: своё хранилище и свой прогресс. */
async function device(browser: Browser, own: object) {
  const context = await browser.newContext({ reducedMotion: 'reduce' })
  const page = await context.newPage()
  await page.goto('/')
  await page.evaluate((x) => localStorage.setItem('chess-trainer', JSON.stringify(x)), own)
  await page.goto('/#/me')
  await page.reload()
  return page
}
async function signIn(page: Page, email: string) {
  const [popup] = await Promise.all([page.waitForEvent('popup'), page.getByRole('button', { name: 'Войти через Google' }).click()])
  const old = popup.getByText(email)
  await popup.getByRole('button', { name: /Add new account/ }).waitFor()
  if (await old.count()) await old.first().click()
  else {
    await popup.getByRole('button', { name: /Add new account/ }).click()
    await popup.locator('#email-input').fill(email)
    await popup.locator('#display-name-input').fill('Анна Тест')
    await popup.locator('#sign-in').click()
  }
  await saved(page)
}

test('два устройства, один аккаунт: прогресс складывается, выход очищает устройство, повторный вход ничего не удваивает', async ({ browser }) => {
  const mail = `a${Date.now()}@example.com`
  const phone = await device(browser, { rating: 1300, rated: 5, puzzles: { a: 'ok' }, days: { [today]: day(3) } })
  await signIn(phone, mail)
  expect((await progress(phone)).name).toBe('Анна Тест')
  const laptop = await device(browser, { rating: 1200, rated: 2, puzzles: { b: 'fail' }, days: { [today]: day(2) } })
  await signIn(laptop, mail)
  const both = await progress(laptop)
  expect(both.puzzles).toEqual({ a: 'ok', b: 'fail' })
  expect(both.days[today].puzzles).toBe(5)
  expect(both.rating).toBe(1300)

  await laptop.getByRole('textbox', { name: 'Ваше имя' }).fill('Аня')
  await laptop.getByRole('button', { name: 'Выйти' }).click()
  await expect(laptop.getByRole('button', { name: 'Войти через Google' })).toBeVisible()
  await expect(laptop.locator('.account [role=status]')).toContainText('Прогресс ждёт в аккаунте')
  expect((await progress(laptop)).puzzles).toEqual({})

  // Телефон увидит имя и чужие задачи при следующем открытии.
  await phone.reload()
  await expect(phone.getByRole('textbox', { name: 'Ваше имя' })).toHaveValue('Аня')
  expect((await progress(phone)).days[today].puzzles).toBe(5)
  await signIn(laptop, mail)
  expect((await progress(laptop)).days[today].puzzles).toBe(5)
})

test('ответ базы потерялся по дороге: занятия не считаются дважды', async ({ browser }) => {
  const page = await device(browser, { days: { [today]: day(3) }, rated: 3, rating: 1250 })
  // Запись доходит, а браузер об этом не узнаёт.
  let lost = 0
  await page.route(/documents:commit/, async (route) => {
    if (lost || route.request().method() !== 'POST' || !route.request().postData()?.includes('update')) return route.continue()
    lost++
    await route.fetch()
    await route.abort('connectionreset')
  })
  const [popup] = await Promise.all([page.waitForEvent('popup'), page.getByRole('button', { name: 'Войти через Google' }).click()])
  await popup.getByRole('button', { name: /Add new account/ }).click()
  await popup.locator('#email-input').fill(`b${Date.now()}@example.com`)
  await popup.locator('#sign-in').click()
  await expect.poll(() => lost).toBe(1)
  await expect(page.locator('.account [role=status]')).not.toHaveText('Подключаемся…')
  await expect(page.locator('.account [role=status]')).toHaveText(/не сохранился|сохранён|Нет связи/)
  // Пока связи не было, решили ещё одну задачу.
  await page.evaluate((d) => {
    const x = JSON.parse(localStorage.getItem('chess-trainer')!)
    x.days[d].puzzles++
    localStorage.setItem('chess-trainer', JSON.stringify(x))
  }, today)
  await page.reload()
  await saved(page)
  await page.reload()
  await saved(page)
  expect((await progress(page)).days[today].puzzles).toBe(4)
})

test('удалённый аккаунт не воскресает с другого устройства', async ({ browser, request }) => {
  const mail = `c${Date.now()}@example.com`
  const phone = await device(browser, { puzzles: { a: 'ok' } })
  await signIn(phone, mail)
  const laptop = await device(browser, {})
  await signIn(laptop, mail)
  laptop.on('dialog', (d) => d.accept())
  await laptop.getByText('Об аккаунте').click()
  await laptop.getByRole('button', { name: 'Удалить аккаунт' }).click()
  await expect(laptop.locator('.account [role=status]')).toHaveText('Аккаунт удалён.')
  expect((await progress(laptop)).puzzles).toEqual({ a: 'ok' })
  await phone.reload()
  await expect(phone.getByRole('button', { name: 'Войти через Google' })).toBeVisible()
  expect((await progress(phone)).puzzles).toEqual({ a: 'ok' })
  const all = await (await request.get(`${DOCS}/users`, { headers: { authorization: 'Bearer owner' } })).json()
  expect((all.documents ?? []).filter((d: { fields: { data: { stringValue: string } } }) => d.fields.data.stringValue.includes('"a":"ok"') && !d.fields.data.stringValue.includes('"b":'))).toEqual([])
})

test('правила базы: свой прогресс доступен, чужой и лишнее — нет', async ({ request }) => {
  const person = async () => {
    const r = await request.post('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=x', { data: { returnSecureToken: true } })
    return (await r.json()) as { localId: string; idToken: string }
  }
  const [me, other] = [await person(), await person()]
  const good = { data: { stringValue: '{}' }, seen: { mapValue: { fields: { x: { integerValue: '1' } } } } }
  const write = async (uid: string, token: string | null, fields: object = good, time = true, path = 'users') =>
    (await request.post(`${DOCS}:commit`, {
      headers: token ? { authorization: `Bearer ${token}` } : {},
      data: { writes: [{ update: { name: `projects/${PROJECT}/databases/(default)/documents/${path}/${uid}`, fields }, ...(time && { updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }] }) }] },
    })).status()
  const get = async (uid: string, token: string | null) => (await request.get(`${DOCS}/${uid}`, { headers: token ? { authorization: `Bearer ${token}` } : {} })).status()
  expect(await write(me.localId, me.idToken)).toBe(200)
  expect(await get(`users/${me.localId}`, me.idToken)).toBe(200)
  expect(await get(`users/${me.localId}`, other.idToken)).toBe(403)
  expect(await get(`users/${me.localId}`, null)).toBe(403)
  expect(await get('users', me.idToken)).toBe(403)
  expect(await write(me.localId, other.idToken)).toBe(403)
  expect(await write(me.localId, null)).toBe(403)
  expect(await write(me.localId, me.idToken, { ...good, admin: { booleanValue: true } })).toBe(403)
  expect(await write(me.localId, me.idToken, { ...good, data: { integerValue: '1' } })).toBe(403)
  expect(await write(me.localId, me.idToken, { ...good, data: { stringValue: 'x'.repeat(900_001) } })).toBe(403)
  expect(await write(me.localId, me.idToken, good, false)).toBe(403)
  expect(await write(me.localId, me.idToken, good, true, 'other')).toBe(403)
  expect((await request.delete(`${DOCS}/users/${me.localId}`, { headers: { authorization: `Bearer ${other.idToken}` } })).status()).toBe(403)
  expect((await request.delete(`${DOCS}/users/${me.localId}`, { headers: { authorization: `Bearer ${me.idToken}` } })).status()).toBe(200)
})
