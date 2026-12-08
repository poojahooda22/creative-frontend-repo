// The problem registry: every problem file, put into learning order.
import { problems as kadaneGreedyWindow } from './problems/arrays-kadane-greedy-window.ts'
import { problems as inplaceSortingMatrix } from './problems/arrays-inplace-sorting-matrix.ts'
import { problems as pointersPrefix } from './problems/arrays-pointers-prefix.ts'
import { problems as searchMerge } from './problems/arrays-search-merge.ts'
import { problems as core } from './problems/core.ts'
import { problems as listsStringsOne } from './problems/lists-strings-one.ts'
import { problems as stringsTwo } from './problems/strings-two.ts'
import { order } from './order.ts'
import { platformCases } from './platform-cases.ts'
import type { Problem } from './types.ts'

// Each problem also gets the examples its linked platforms show, from the generated platform-cases.ts.
const all: Problem[] = [...core, ...pointersPrefix, ...kadaneGreedyWindow, ...inplaceSortingMatrix, ...searchMerge, ...listsStringsOne, ...stringsTwo].map(
  (p): Problem => ({ ...p, platform: platformCases[p.id] }),
)

const rank = new Map(order.map((id, i) => [id, i]))

/** Every problem, in the order a learner should meet them. Problems missing from order.ts go last. */
export const problems: Problem[] = [...all].sort((a, b) => (rank.get(a.id) ?? Number.MAX_SAFE_INTEGER) - (rank.get(b.id) ?? Number.MAX_SAFE_INTEGER))

export const problemById = new Map(problems.map((p) => [p.id, p]))

export { concepts, patterns } from './concepts.ts'
