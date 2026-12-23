import { GAME, NOTES } from './opera'
import { t } from './i18n'

/** Великая партия: ходы, пояснения к ним и место, где её сыграли. */
export interface Classic {
  id: 'opera' | 'immortal' | 'evergreen' | 'vienna' | 'century'
  name: string
  who: string
  about: string
  moves: string[]
  notes: Record<number, string>
}
const line = (s: string) => s.split(' ')

export const CLASSICS: Classic[] = [
  { id: 'opera', name: t('Партия в опере'), who: t('Морфи — герцог Брауншвейгский и граф Изуар, Париж, 1858'), about: t('Морфи играл в ложе во время спектакля. Каждый его ход выводит новую фигуру.'), moves: GAME, notes: NOTES },
  {
    id: 'immortal', name: t('Бессмертная партия'), who: t('Андерсен — Кизерицкий, Лондон, 1851'), about: t('Белые отдали обе ладьи, слона и ферзя, а мат поставили тремя лёгкими фигурами.'),
    moves: line('e4 e5 f4 exf4 Bc4 Qh4+ Kf1 b5 Bxb5 Nf6 Nf3 Qh6 d3 Nh5 Nh4 Qg5 Nf5 c6 g4 Nf6 Rg1 cxb5 h4 Qg6 h5 Qg5 Qf3 Ng8 Bxf4 Qf6 Nc3 Bc5 Nd5 Qxb2 Bd6 Bxg1 e5 Qxa1+ Ke2 Na6 Nxg7+ Kd8 Qf6+ Nxf6 Be7#'),
    notes: { 2: t('Королевский гамбит: пешка за открытую линию f.'), 20: t('Белые не спасают слона, а ставят ладью на открытую линию.'), 34: t('Белые оставляют под боем обе ладьи.'), 36: t('Пешка отрезает чёрного ферзя от защиты g7.'), 42: t('Белые отдают ферзя!'), 44: t('Мат. У чёрных целы почти все фигуры, но помочь королю некому.') },
  },
  {
    id: 'evergreen', name: t('Вечнозелёная партия'), who: t('Андерсен — Дюфрень, Берлин, 1852'), about: t('Гамбит Эванса и одна из самых красивых матовых атак в истории.'),
    moves: line('e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 exd4 O-O d3 Qb3 Qf6 e5 Qg6 Re1 Nge7 Ba3 b5 Qxb5 Rb8 Qa4 Bb6 Nbd2 Bb7 Ne4 Qf5 Bxd3 Qh5 Nf6+ gxf6 exf6 Rg8 Rad1 Qxf3 Rxe7+ Nxe7 Qxd7+ Kxd7 Bf5+ Ke8 Bd7+ Kf8 Bxe7#'),
    notes: { 6: t('Гамбит Эванса: пешка за быстрое развитие.'), 32: t('Конь отдан, чтобы вскрыть линию e.'), 36: t('Тихий ход. Белые позволяют взять коня: скоро он не понадобится.'), 40: t('Белые отдают ферзя!'), 42: t('Двойной шах: бить слона или ладью бесполезно.'), 46: t('Мат двумя слонами и пешкой.') },
  },
  {
    id: 'vienna', name: t('Мат за 11 ходов'), who: t('Рети — Тартаковер, Вена, 1910'), about: t('Самая короткая партия здесь. Двойной шах опаснее любого ферзя.'),
    moves: line('e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Qd3 e5 dxe5 Qa5+ Bd2 Qxe5 O-O-O Nxe4 Qd8+ Kxd8 Bg5+ Kc7 Bd8#'),
    notes: { 15: t('Чёрные взяли коня и не заметили удара.'), 16: t('Белые отдают ферзя!'), 18: t('Двойной шах от слона и ладьи: королю остаётся только уйти.'), 20: t('Мат.') },
  },
  {
    id: 'century', name: t('Партия века'), who: t('Доналд Бирн — Фишер, Нью-Йорк, 1956'), about: t('Чёрными играет Бобби Фишер. Ему 13 лет, и он отдаёт ферзя мастеру.'),
    moves: line('Nf3 Nf6 c4 g6 Nc3 Bg7 d4 O-O Bf4 d5 Qb3 dxc4 Qxc4 c6 e4 Nbd7 Rd1 Nb6 Qc5 Bg4 Bg5 Na4 Qa3 Nxc3 bxc3 Nxe4 Bxe7 Qb6 Bc4 Nxc3 Bc5 Rfe8+ Kf1 Be6 Bxb6 Bxc4+ Kg1 Ne2+ Kf1 Nxd4+ Kg1 Ne2+ Kf1 Nc3+ Kg1 axb6 Qb4 Ra4 Qxb6 Nxd1 h3 Rxa2 Kh2 Nxf2 Re1 Rxe1 Qd8+ Bf8 Nxe1 Bd5 Nf3 Ne4 Qb8 b5 h4 h5 Ne5 Kg7 Kg1 Bc5+ Kf1 Ng3+ Ke1 Bb4+ Kd1 Bb3+ Kc1 Ne2+ Kb1 Nc3+ Kc1 Rc2#'),
    notes: { 21: t('Конь на краю доски нападает на ферзя. Брать его нельзя.'), 33: t('Фишер отдаёт ферзя!'), 35: t('Начинается «мельница»: шах за шахом чёрные забирают фигуры.'), 47: t('За ферзя чёрные получили ладью, двух слонов и пешку.'), 81: t('Мат. Ферзь белых так и остался в стороне.') },
  },
]
