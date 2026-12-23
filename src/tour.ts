const KEY = 'chess-tour'
/** Видел ли человек знакомство с сайтом. */
export function tourDone() {
  try {
    return localStorage.getItem(KEY) !== null
  } catch {
    return false
  }
}
export function finishTour() {
  try {
    localStorage.setItem(KEY, '1')
  } catch {
    // Хранилище недоступно: предложим ещё раз.
  }
}
