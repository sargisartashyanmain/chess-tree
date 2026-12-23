/** Огонёк за дни подряд: искра, свеча, костёр, а через месяц голубое пламя. */
export default function Flame({ days, lit }: { days: number; lit: boolean }) {
  const level = days >= 30 ? 4 : days >= 7 ? 3 : days >= 3 ? 2 : 1
  return (
    <svg className={`flame is-${level}${lit ? '' : ' is-waiting'}`} viewBox="0 0 24 28" aria-hidden="true">
      <g transform={`translate(12 27) scale(${[0.68, 0.82, 1, 1][level - 1]}) translate(-12 -27)`}>
        <path className="flame-out" d="M12 1C13 7 21 10 21 18A9 9 0 0 1 3 18C3 14 5 12 6.500 9.500C7.500 11 8 12 9 12.500C9.500 8 10 4 12 1z" />
        <path className="flame-in" d="M12.500 13C13 16 16.500 17.500 16.500 21A4.500 4.500 0 0 1 7.500 21C7.500 18.500 9 17.500 10 16C10.500 17 11 17.500 11.500 17.500C11.800 16 12 14.500 12.500 13z" />
      </g>
    </svg>
  )
}
