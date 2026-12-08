const NUMBER = /-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi

/**
 * Splits path data into its closed subpaths, each starting with an absolute move, so the pieces
 * of a logo can be extruded and coloured one by one.
 */
export function subpaths(d: string): string[] {
  const pieces = d
    .trim()
    .split(/(?=[Mm])/)
    .map((piece) => piece.trim())
    .filter(Boolean)
  let start: [number, number] = [0, 0]
  return pieces.map((piece, index) => {
    const command = piece[0]
    const rest = piece.slice(1)
    const end = rest.search(/[a-df-z]/i)
    const head = end < 0 ? rest : rest.slice(0, end)
    const tail = end < 0 ? '' : rest.slice(end)
    const numbers = (head.match(NUMBER) ?? []).map(Number)
    if (numbers.length < 2 || numbers.length % 2 !== 0) throw new Error(`subpaths: cannot read the move at the start of "${piece.slice(0, 24)}"`)
    if (index > 0 && !/z$/i.test(pieces[index - 1])) throw new Error('subpaths: a subpath is left open, so the next relative move has no known start')
    const relative = command === 'm' && index > 0
    start = relative ? [start[0] + numbers[0], start[1] + numbers[1]] : [numbers[0], numbers[1]]
    // After a move, further pairs are line-tos of the same kind (relative or absolute).
    const extra = numbers.slice(2)
    const lines = extra.length ? `${command === 'm' ? 'l' : 'L'}${extra.join(' ')}` : ''
    return `M${start[0]} ${start[1]}${lines}${tail}`
  })
}
