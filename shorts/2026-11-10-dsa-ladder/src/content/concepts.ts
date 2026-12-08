// The concepts and, inside each, the patterns in learning order.
// A new concept (linked lists, trees, graphs) is added here and gets its own problem files.
import type { Concept, PatternGroup } from './types.ts'

export const concepts: Concept[] = [
  {
    id: 'arrays',
    name: 'Arrays',
    blurb: 'Fixed-size, index-addressed memory. Most of the patterns that later concepts reuse start here.',
  },
  {
    id: 'arraylist',
    name: 'ArrayList',
    blurb: 'An array that grows. These problems return lists, so you build the answer as you go.',
  },
  {
    id: 'strings',
    name: 'Strings',
    blurb: 'Arrays of characters with their own tools: character counts, windows, parsing and pattern matching.',
  },
]

export const patterns: PatternGroup[] = [
  { id: 'arr-two-pointers', concept: 'arrays', name: 'Two pointers', why: 'Two indexes move through the array so one pass replaces a nested loop.' },
  { id: 'arr-prefix', concept: 'arrays', name: 'Prefix sums', why: 'Precompute running totals so any range sum costs one subtraction.' },
  { id: 'arr-kadane', concept: 'arrays', name: 'Kadane and best-so-far', why: 'Walk once, keeping the best answer that ends here and the best overall.' },
  { id: 'arr-greedy', concept: 'arrays', name: 'Greedy passes', why: 'Make the locally safest choice at each index and prove it never needs undoing.' },
  { id: 'arr-window', concept: 'arrays', name: 'Sliding window', why: 'Grow the right edge, and shrink the left edge only when a rule breaks.' },
  { id: 'arr-inplace', concept: 'arrays', name: 'In-place rearranging', why: 'Change the array itself with constant extra memory.' },
  { id: 'arr-sorting', concept: 'arrays', name: 'Sorting, selection and intervals', why: 'Sort first, then one sweep usually finishes the job.' },
  { id: 'arr-binary-search', concept: 'arrays', name: 'Binary search on arrays', why: 'Halve the search space each step, even when the array is only partly sorted.' },
  { id: 'arr-answer-search', concept: 'arrays', name: 'Binary search on the answer', why: 'When a guess is easy to check, search the range of possible answers instead of the array.' },
  { id: 'arr-matrix', concept: 'arrays', name: '2D arrays', why: 'A matrix is an array of arrays. Index arithmetic is the whole game.' },
  { id: 'arr-merge', concept: 'arrays', name: 'Merging and merge sort', why: 'Combine sorted runs in one pass, then count things while you merge.' },
  { id: 'list-building', concept: 'arraylist', name: 'Building lists', why: 'The answer has no fixed size, so it is collected in a growing list.' },
  { id: 'str-pointers', concept: 'strings', name: 'Two pointers and in-place edits', why: 'Read with one index and write with another, or expand outward from a centre.' },
  { id: 'str-window', concept: 'strings', name: 'Sliding window on strings', why: 'A window plus a table of character counts answers most substring questions in one pass.' },
  { id: 'str-counting', concept: 'strings', name: 'Counting characters', why: 'A count per character is a compact signature of a string.' },
  { id: 'str-greedy', concept: 'strings', name: 'Ordering and greedy scans', why: 'Decide with a custom order or a running counter, and never look back.' },
  { id: 'str-parsing', concept: 'strings', name: 'Parsing and simulation', why: 'Read text character by character and handle every edge the format allows.' },
  { id: 'str-matching', concept: 'strings', name: 'Pattern matching', why: 'Find one string inside another without re-reading characters you have already matched.' },
]
