const PATHS = {
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  flip: 'M7 4v14M3.500 14.500L7 18l3.500-3.500M17 20V6M13.500 9.500L17 6l3.500 3.500',
  gambits: 'M12 21V11M12 11c0-4-6-3-6-8M12 11c0-4 6-3 6-8M9.500 18.500L12 21l2.500-2.500',
  middlegame: 'M4 4l12 12M20 4L8 16M5 15l4 4M19 15l-4 4M4 20l2.500-2.500M20 20l-2.500-2.500',
  endgame: 'M12 2.500v5M9.500 5h5M12 8c-6-2-10 5-5.500 9.500h11C22 13 18 6 12 8zM6.500 21h11',
  puzzles: 'M12 3a9 9 0 1 0 9 9M12 8a4 4 0 1 0 4 4M12 12l8-8M17 3.500V7h3.500',
  pencil: 'M4 20l1-4L16.500 4.500l3 3L8 19zM14 7l3 3',
  map: 'M4 12h4M8 12c5 0 3-7 8-7h4M8 12h12M8 12c5 0 3 7 8 7h4',
  roadmap: 'M12 3v18M12 6h7M12 12H5M12 18h7',
  close: 'M6 6l12 12M18 6L6 18',
  play: 'M9 11a3 3 0 1 1 6 0M8 21h8l-1.500-7h-5zM6 21h12M9 14h6',
  friend: 'M8.500 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7M2.500 20c0-4 2.500-6 6-6s6 2 6 6M16 4.500a3.500 3.500 0 0 1 0 6.500M17.500 14.500c2.500.6 4 2.400 4 5.500',
  games: 'M5 4h14v16H5zM9 9h6M9 13h6M9 17h3',
  clock: 'M12 5a8 8 0 1 0 0 16 8 8 0 0 0 0-16M12 9v4l3 2M9 2h6',
  tree: 'M12 21V8M12 13c-5 0-6-2-6-5M12 11c5 0 6-2 6-5M12 8V3',
  sound: 'M4 9.500v5h3.500l5 4v-13l-5 4zM16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11',
  mute: 'M4 9.500v5h3.500l5 4v-13l-5 4zM16 9.500l5 5M21 9.500l-5 5',
  check: 'M5 12.500l4.500 4.500L19 7.500',
  board: 'M4 4h16v16H4zM12 4v16M4 12h16',
}
export type IconName = keyof typeof PATHS

export const Icon = ({ name }: { name: IconName }) => (
  <svg className="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>
)
