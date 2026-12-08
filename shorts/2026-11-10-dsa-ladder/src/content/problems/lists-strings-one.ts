// ArrayList problems, where the answer is a list built step by step, followed by the first strings problems:
// two pointers, sliding windows over character counts, and counts used as a signature.
import type { Problem } from '../types.ts'

export const problems: Problem[] = [
  {
    id: 'lc118',
    title: 'Pascal\'s Triangle',
    difficulty: 'Easy',
    concept: 'arraylist',
    pattern: 'list-building',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/pascals-triangle/' }],
    statement: [
      'Given a whole number `numRows`, return the first `numRows` rows of Pascal\'s triangle.',
      'The top row holds the single number 1. Every later row is one number longer than the row above it. It starts and ends with 1, and each number in between is the sum of two numbers in the row above: the one at the same position and the one just before it.',
      'Return a list of rows from the top down, each row written left to right.',
    ],
    examples: [
      {
        args: [5],
        expected: [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1], [1, 4, 6, 4, 1]],
        explain: 'In the last row, 4 is 1 + 3 and 6 is 3 + 3, both read from the row above.',
      },
      { args: [1], expected: [[1]], explain: 'Only the top row.' },
    ],
    constraints: ['1 <= numRows <= 30'],
    signature: { name: 'generate', params: [{ name: 'numRows', type: 'int' }], returns: 'List<List<Integer>>' },
    tests: [
      { args: [2], expected: [[1], [1, 1]], note: 'two rows: no inner number yet' },
      { args: [3], expected: [[1], [1, 1], [1, 2, 1]], note: 'the first inner number' },
      { args: [4], expected: [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1]], note: 'a row with two equal numbers in the middle' },
      {
        args: [6],
        expected: [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1], [1, 4, 6, 4, 1], [1, 5, 10, 10, 5, 1]],
        note: 'the middle number of one row feeds two numbers of the next',
      },
      {
        args: [10],
        expected: [
          [1],
          [1, 1],
          [1, 2, 1],
          [1, 3, 3, 1],
          [1, 4, 6, 4, 1],
          [1, 5, 10, 10, 5, 1],
          [1, 6, 15, 20, 15, 6, 1],
          [1, 7, 21, 35, 35, 21, 7, 1],
          [1, 8, 28, 56, 70, 56, 28, 8, 1],
          [1, 9, 36, 84, 126, 126, 84, 36, 9, 1],
        ],
        note: 'ten rows: values above 100',
      },
    ],
    scale: [{ label: 'numRows = 30, the largest allowed', make: () => [30] }],
    target: { time: 'O(numRows^2)', space: 'O(1) extra, not counting the output' },
    ladder: [
      {
        name: 'Work out every number from the top',
        time: 'O(2^numRows)',
        space: 'O(numRows) for the call stack',
        idea: 'Write a function for one number: it is 1 at either end of a row, and otherwise the sum of two numbers in the row above, found by calling the same function again. Nothing is remembered, so the same numbers are worked out again and again.',
      },
      {
        name: 'Build each row from the row above',
        time: 'O(numRows^2)',
        space: 'O(1) extra, not counting the output',
        idea: 'Keep the finished rows in the list. A new row starts and ends with 1, and each inner number is read from two neighbours in the previous row, which is already stored.',
      },
    ],
    hints: [
      'Each row is a new ArrayList. Which two numbers in the previous row make up each inner number?',
      'Count rows from 0. Row r has r + 1 numbers. The first and the last are always 1, so only positions 1 to r - 1 need a sum.',
      'The previous row is already in your result list. Fetch it with get(r - 1); you never need a row further back.',
    ],
    why: 'A number in the triangle depends only on two numbers in the row directly above it. When the rows are built from the top down, that row is always finished and stored, so each number costs one addition. The triangle has numRows * (numRows + 1) / 2 numbers and none of them is computed twice.',
    solutions: {
      java: String.raw`class Solution {
    public List<List<Integer>> generate(int numRows) {
        List<List<Integer>> res = new ArrayList<>();
        for (int r = 0; r < numRows; r++) {
            List<Integer> row = new ArrayList<>();
            for (int i = 0; i <= r; i++) {
                if (i == 0 || i == r) {
                    row.add(1);                                  // both ends of every row
                } else {
                    List<Integer> above = res.get(r - 1);        // the row built one step ago
                    row.add(above.get(i - 1) + above.get(i));    // the two numbers above this position
                }
            }
            res.add(row);
        }
        return res;
    }
}`,
      js: String.raw`function generate(numRows) {
  const res = [];
  for (let r = 0; r < numRows; r++) {
    const row = [];
    for (let i = 0; i <= r; i++) {
      if (i === 0 || i === r) {
        row.push(1);                          // both ends of every row
      } else {
        const above = res[r - 1];             // the row built one step ago
        row.push(above[i - 1] + above[i]);    // the two numbers above this position
      }
    }
    res.push(row);
  }
  return res;
}`,
    },
    slow: String.raw`function generate(numRows) {
  // One number of the triangle, found by asking for the two numbers above it, all the way to the top.
  function value(r, i) {
    if (i === 0 || i === r) return 1;
    return value(r - 1, i - 1) + value(r - 1, i);
  }
  const res = [];
  for (let r = 0; r < numRows; r++) {
    const row = [];
    for (let i = 0; i <= r; i++) row.push(value(r, i));
    res.push(row);
  }
  return res;
}`,
  },

  {
    id: 'lc54',
    title: 'Spiral Matrix',
    difficulty: 'Medium',
    concept: 'arraylist',
    pattern: 'list-building',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/spiral-matrix/' }],
    statement: [
      'Given a `matrix` with m rows and n columns, return all of its numbers in spiral order.',
      'The walk starts at the top left corner. It goes right along the top row, down the last column, left along the bottom row and up the first column. Then it does the same on the part of the matrix that is left, moving inward until every number has been visited once.',
      'Return one list with the numbers in the order they are visited.',
    ],
    examples: [
      {
        args: [
          [
            [1, 2, 3],
            [4, 5, 6],
            [7, 8, 9],
          ],
        ],
        expected: [1, 2, 3, 6, 9, 8, 7, 4, 5],
        explain: 'The outer ring is walked first, then the single number 5 in the middle.',
      },
      {
        args: [
          [
            [1, 2, 3, 4],
            [5, 6, 7, 8],
            [9, 10, 11, 12],
          ],
        ],
        expected: [1, 2, 3, 4, 8, 12, 11, 10, 9, 5, 6, 7],
        explain: 'After the outer ring only 6 and 7 are left. That short row is walked once, left to right.',
      },
    ],
    constraints: ['1 <= m, n <= 400, where m = matrix.length and n = matrix[0].length', '-100 <= matrix[i][j] <= 100'],
    signature: { name: 'spiralOrder', params: [{ name: 'matrix', type: 'int[][]' }], returns: 'List<Integer>' },
    tests: [
      { args: [[[7]]], expected: [7], note: 'one cell' },
      { args: [[[1, 2, 3, 4]]], expected: [1, 2, 3, 4], note: 'a single row' },
      { args: [[[1], [2], [3]]], expected: [1, 2, 3], note: 'a single column' },
      {
        args: [
          [
            [1, 2, 3],
            [4, 5, 6],
          ],
        ],
        expected: [1, 2, 3, 6, 5, 4],
        note: 'two rows: nothing is left for the walk up the first column',
      },
      {
        args: [
          [
            [1, 2],
            [3, 4],
            [5, 6],
          ],
        ],
        expected: [1, 2, 4, 6, 5, 3],
        note: 'two columns, more rows than columns',
      },
      {
        args: [
          [
            [1, 2, 3, 4, 5],
            [6, 7, 8, 9, 10],
            [11, 12, 13, 14, 15],
          ],
        ],
        expected: [1, 2, 3, 4, 5, 10, 15, 14, 13, 12, 11, 6, 7, 8, 9],
        note: 'the inner part is a single row and must not be walked back',
      },
      {
        args: [
          [
            [1, 2, 3],
            [4, 5, 6],
            [7, 8, 9],
            [10, 11, 12],
            [13, 14, 15],
          ],
        ],
        expected: [1, 2, 3, 6, 9, 12, 15, 14, 13, 10, 7, 4, 5, 8, 11],
        note: 'the inner part is a single column and must not be walked back',
      },
      {
        args: [
          [
            [1, 2, 3, 4],
            [5, 6, 7, 8],
            [9, 10, 11, 12],
            [13, 14, 15, 16],
          ],
        ],
        expected: [1, 2, 3, 4, 8, 12, 16, 15, 14, 13, 9, 5, 6, 7, 11, 10],
        note: 'an even square: two full rings and no centre cell',
      },
      {
        args: [
          [
            [-1, 0, -1],
            [0, 5, 0],
            [-1, 0, -1],
          ],
        ],
        expected: [-1, 0, -1, 0, -1, 0, -1, 0, 5],
        note: 'negative numbers and repeated values',
      },
    ],
    scale: [
      { label: '301 rows by 400 columns: the walk ends on a single row', make: (g) => [g.matrix(301, 400, -100, 100)] },
      { label: '400 rows by 301 columns: the walk ends on a single column', make: (g) => [g.matrix(400, 301, -100, 100)] },
    ],
    target: { time: 'O(m * n)', space: 'O(1) extra, not counting the output' },
    ladder: [
      {
        name: 'Walk and mark visited cells',
        time: 'O(m * n)',
        space: 'O(m * n)',
        idea: 'Walk in the current direction and turn right whenever the next cell is outside the matrix or already visited. A second matrix of true and false values remembers the visited cells.',
      },
      {
        name: 'Four boundaries that move inward',
        time: 'O(m * n)',
        space: 'O(1) extra, not counting the output',
        idea: 'Keep the first and last row and the first and last column that still hold unvisited numbers. Walk one edge, then move its boundary inward. No visited marks are needed.',
      },
    ],
    hints: [
      'Keep four boundaries: top, bottom, left, right. After you walk one edge, which boundary moves?',
      'After the top row and the right column, check that a row is still left before you walk the bottom row, and that a column is still left before you walk the left column. Without those checks a single row or column is read twice.',
    ],
    why: 'The four boundaries always enclose exactly the numbers that have not been output yet. Walking one edge outputs a full row or column of that rectangle, and moving the boundary removes it, so the rectangle shrinks and no number is visited twice. The two extra checks cover a rectangle that becomes empty in the middle of a round, which happens when a single row or column is left.',
    solutions: {
      java: String.raw`class Solution {
    public List<Integer> spiralOrder(int[][] matrix) {
        List<Integer> res = new ArrayList<>();
        int top = 0, bottom = matrix.length - 1;
        int left = 0, right = matrix[0].length - 1;
        while (top <= bottom && left <= right) {
            for (int c = left; c <= right; c++) res.add(matrix[top][c]);         // top row, left to right
            top++;
            for (int r = top; r <= bottom; r++) res.add(matrix[r][right]);       // last column, downwards
            right--;
            if (top <= bottom) {                                                 // a row is still left
                for (int c = right; c >= left; c--) res.add(matrix[bottom][c]);  // bottom row, right to left
                bottom--;
            }
            if (left <= right) {                                                 // a column is still left
                for (int r = bottom; r >= top; r--) res.add(matrix[r][left]);    // first column, upwards
                left++;
            }
        }
        return res;
    }
}`,
      js: String.raw`function spiralOrder(matrix) {
  const res = [];
  let top = 0, bottom = matrix.length - 1;
  let left = 0, right = matrix[0].length - 1;
  while (top <= bottom && left <= right) {
    for (let c = left; c <= right; c++) res.push(matrix[top][c]);         // top row, left to right
    top++;
    for (let r = top; r <= bottom; r++) res.push(matrix[r][right]);       // last column, downwards
    right--;
    if (top <= bottom) {                                                  // a row is still left
      for (let c = right; c >= left; c--) res.push(matrix[bottom][c]);    // bottom row, right to left
      bottom--;
    }
    if (left <= right) {                                                  // a column is still left
      for (let r = bottom; r >= top; r--) res.push(matrix[r][left]);      // first column, upwards
      left++;
    }
  }
  return res;
}`,
    },
  },

  {
    id: 'lc229',
    title: 'Majority Element II',
    difficulty: 'Medium',
    concept: 'arraylist',
    pattern: 'list-building',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/majority-element-ii/' }],
    statement: [
      'Given an array of integers `nums` with n numbers, return every value that appears more than n / 3 times.',
      'The division is not rounded. In an array of 8 numbers, n / 3 is about 2.67, so a value must appear at least 3 times.',
      'List each such value once. The values can be returned in any order, and the list is empty when no value appears often enough. The goal is one or two passes over the array with constant extra memory.',
    ],
    examples: [
      { args: [[3, 2, 3]], expected: [3], explain: 'n is 3, so a value must appear more than once. Only 3 does.' },
      { args: [[1, 2]], expected: [1, 2], explain: 'n / 3 is below 1, so appearing once is enough.' },
      { args: [[1, 1, 1, 3, 3, 2, 2, 2]], expected: [1, 2], explain: 'n is 8. The values 1 and 2 appear 3 times each; 3 appears only twice.' },
    ],
    constraints: ['1 <= nums.length <= 200000', '-1000000000 <= nums[i] <= 1000000000'],
    signature: { name: 'majorityElement', params: [{ name: 'nums', type: 'int[]' }], returns: 'List<Integer>' },
    compare: 'anyOrder',
    tests: [
      { args: [[1]], expected: [1], note: 'one item' },
      { args: [[0, 0, 0]], expected: [0], note: 'zeros only: the value must be listed once, not twice' },
      { args: [[1, 2, 3]], expected: [], note: 'three different values, none above n / 3' },
      { args: [[1, 1, 2, 2, 3, 3]], expected: [], note: 'exactly n / 3 times is not enough' },
      { args: [[2, 1, 1, 3, 1, 4, 5, 6]], expected: [1], note: 'a value that is still held at the end without being frequent' },
      { args: [[1, 2, 2, 3, 2]], expected: [2], note: 'a value that is already one candidate must not take the other slot' },
      { args: [[1, 2, 1, 2, 1, 2, 3]], expected: [1, 2], note: 'two answers with a third value mixed in' },
      {
        args: [[-1000000000, 1000000000, -1000000000, 1000000000, 5]],
        expected: [-1000000000, 1000000000],
        note: 'two answers at the value limits',
      },
      { args: [[4, 4, 4, 4, 1, 2, 3, 5, 6, 7, 8]], expected: [4], note: 'the frequent value comes first and is then almost voted out' },
    ],
    scale: [
      {
        label: 'n = 200,000: two values fill 70,000 cells each, the rest is random',
        make: (g) => {
          const nums = g.ints(60000, 1000, 1000000000)
          for (let i = 0; i < 70000; i++) nums.push(7, -7)
          return [g.shuffle(nums)]
        },
      },
      {
        label: 'n = 199,998: one value appears exactly n / 3 times, another appears once more',
        make: (g) => {
          const nums = g.ints(66665, 1000, 1000000000)
          for (let i = 0; i < 66666; i++) nums.push(-5, 5)
          nums.push(5)
          return [g.shuffle(nums)]
        },
      },
      { label: 'n = 200,000 random values, no answer', make: (g) => [g.ints(200000, -1000000000, 1000000000)] },
    ],
    target: { time: 'O(n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Count each value with a second loop',
        time: 'O(n^2)',
        space: 'O(1)',
        idea: 'For every position, scan the whole array to count how often its value appears. Skip a value that is already in the answer.',
      },
      {
        name: 'Count in a HashMap',
        time: 'O(n)',
        space: 'O(n)',
        idea: 'One pass fills a map from value to count, and a pass over the map keeps the values whose count is above n / 3. Fast, but the map can grow as large as the array.',
      },
      {
        name: 'Two candidates with counters',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'At most two values can pass n / 3, so hold two candidates, each with a counter. A number that matches neither candidate lowers both counters. A second pass counts the two survivors for real.',
      },
    ],
    hints: [
      'At most how many numbers can appear more than n/3 times? Can you keep that many candidates with counters?',
      'When a number matches neither candidate and both counters are above zero, lower both counters. That cancels three different values against each other.',
      'Whatever is left at the end is only a candidate. Count both candidates again in a second pass before you add them to the list.',
    ],
    why: 'Throwing away three different values at once can never remove a true answer: its count drops by at most one while the length drops by three, so it still fills more than a third of what is left. Lowering both counters when a third value arrives is exactly such a removal. Every true answer is therefore still a candidate at the end. A candidate is not always an answer, which is why the second pass counts again.',
    solutions: {
      java: String.raw`class Solution {
    public List<Integer> majorityElement(int[] nums) {
        int cand1 = 0, cand2 = 0, count1 = 0, count2 = 0;
        for (int x : nums) {
            if (count1 > 0 && x == cand1) {
                count1++;
            } else if (count2 > 0 && x == cand2) {
                count2++;
            } else if (count1 == 0) {
                cand1 = x;                   // a free slot: x becomes a candidate
                count1 = 1;
            } else if (count2 == 0) {
                cand2 = x;
                count2 = 1;
            } else {
                count1--;                    // x and one copy of each candidate cancel out
                count2--;
            }
        }
        // The survivors are only candidates, so count them for real.
        count1 = 0;
        count2 = 0;
        for (int x : nums) {
            if (x == cand1) count1++;
            else if (x == cand2) count2++;
        }
        List<Integer> res = new ArrayList<>();
        int n = nums.length;
        if (count1 * 3 > n) res.add(cand1);  // more than n / 3 times, without dividing
        if (count2 * 3 > n) res.add(cand2);
        return res;
    }
}`,
      js: String.raw`function majorityElement(nums) {
  let cand1 = 0, cand2 = 0, count1 = 0, count2 = 0;
  for (const x of nums) {
    if (count1 > 0 && x === cand1) {
      count1++;
    } else if (count2 > 0 && x === cand2) {
      count2++;
    } else if (count1 === 0) {
      cand1 = x;                   // a free slot: x becomes a candidate
      count1 = 1;
    } else if (count2 === 0) {
      cand2 = x;
      count2 = 1;
    } else {
      count1--;                    // x and one copy of each candidate cancel out
      count2--;
    }
  }
  // The survivors are only candidates, so count them for real.
  count1 = 0;
  count2 = 0;
  for (const x of nums) {
    if (x === cand1) count1++;
    else if (x === cand2) count2++;
  }
  const res = [];
  const n = nums.length;
  if (count1 * 3 > n) res.push(cand1);  // more than n / 3 times, without dividing
  if (count2 * 3 > n) res.push(cand2);
  return res;
}`,
    },
    slow: String.raw`function majorityElement(nums) {
  const res = [];
  const n = nums.length;
  for (let i = 0; i < n; i++) {
    if (res.includes(nums[i])) continue;
    let count = 0;
    for (let j = 0; j < n; j++) {
      if (nums[j] === nums[i]) count++;
    }
    if (count * 3 > n) res.push(nums[i]);
  }
  return res;
}`,
  },

  {
    id: 'lc442',
    title: 'Find All Duplicates in an Array',
    difficulty: 'Medium',
    concept: 'arraylist',
    pattern: 'list-building',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/find-all-duplicates-in-an-array/' }],
    statement: [
      'The array `nums` holds n numbers, and every number is between 1 and n. Each value appears once or twice. Return all the values that appear twice.',
      'The values can be returned in any order. Return an empty list when nothing is repeated.',
      'The goal is linear time with constant extra memory besides the returned list. You may change `nums` while you work: the judge reads only the list you return.',
    ],
    examples: [
      { args: [[4, 3, 2, 7, 8, 2, 3, 1]], expected: [2, 3], explain: 'There are 8 numbers, all between 1 and 8. Only 2 and 3 appear twice.' },
      { args: [[1, 1, 2]], expected: [1] },
      { args: [[1]], expected: [], explain: 'One number cannot be repeated.' },
    ],
    constraints: ['1 <= nums.length <= 200000', '1 <= nums[i] <= nums.length', 'Each value appears once or twice'],
    signature: { name: 'findDuplicates', params: [{ name: 'nums', type: 'int[]' }], returns: 'List<Integer>' },
    compare: 'anyOrder',
    tests: [
      { args: [[1, 1]], expected: [1], note: 'smallest input with a repeat' },
      { args: [[2, 2]], expected: [2], note: 'the value n twice: it points at the last cell' },
      { args: [[1, 2, 3, 4, 5]], expected: [], note: 'no repeats, already sorted' },
      { args: [[5, 4, 3, 2, 1]], expected: [], note: 'no repeats, reversed' },
      { args: [[3, 3, 1, 1, 2, 2]], expected: [1, 2, 3], note: 'every value appears twice' },
      { args: [[2, 1, 2, 1]], expected: [1, 2], note: 'a cell is read after it was marked: its sign must be ignored' },
      { args: [[10, 2, 5, 10, 9, 1, 1, 4, 3, 7]], expected: [1, 10], note: 'the smallest and the largest value are both repeated' },
      { args: [[4, 6, 2, 6, 1, 4]], expected: [4, 6], note: 'repeats far apart, some values missing' },
    ],
    scale: [
      {
        label: 'n = 200,000: 50,000 values appear twice',
        make: (g) => {
          const p = g.perm(200000)
          const twice = p.slice(0, 50000)
          return [g.shuffle(twice.concat(twice, p.slice(50000, 150000)))]
        },
      },
      { label: 'n = 200,000: no value is repeated', make: (g) => [g.perm(200000)] },
      {
        label: 'n = 200,000: every value appears twice',
        make: (g) => {
          const half = g.perm(200000).slice(0, 100000)
          return [g.shuffle(half.concat(half))]
        },
      },
    ],
    target: { time: 'O(n)', space: 'O(1) extra, not counting the output' },
    ladder: [
      {
        name: 'Compare every pair',
        time: 'O(n^2)',
        space: 'O(1)',
        idea: 'For each position, look at every later position for the same value.',
      },
      {
        name: 'Sort, then compare neighbours',
        time: 'O(n log n)',
        space: 'O(1) extra',
        idea: 'After sorting, the two copies of a repeated value sit next to each other, so one pass over neighbours finds them.',
      },
      {
        name: 'A table of seen values',
        time: 'O(n)',
        space: 'O(n)',
        idea: 'Keep one true or false cell per value from 1 to n. A value that is already marked when you reach it is a repeat.',
      },
      {
        name: 'Use the sign of nums as the table',
        time: 'O(n)',
        space: 'O(1) extra, not counting the output',
        idea: 'Value v owns index v - 1. Make the number at that index negative to mark v as seen. If it is already negative, v is a repeat. The array itself is the table.',
      },
    ],
    hints: [
      'Every value is between 1 and n, so value v can point at index v - 1. What could you store at that index to remember that v has been seen?',
      'Make the number at index v - 1 negative. If it is already negative when you get there, v has been seen before.',
      'A cell you read may already have been made negative by another value. Take its absolute value before you use it as a pointer.',
    ],
    why: 'Because every value lies between 1 and n, each value owns exactly one index, v - 1. The sign of the cell at that index records whether v has been met, while the size of the number in the cell stays readable, so nothing is lost. A value finds its cell already negative on its second visit and never on its first, and no value appears three times, so each repeated value is reported exactly once.',
    solutions: {
      java: String.raw`class Solution {
    public List<Integer> findDuplicates(int[] nums) {
        List<Integer> res = new ArrayList<>();
        for (int i = 0; i < nums.length; i++) {
            int index = Math.abs(nums[i]) - 1;    // the cell owned by this value; its own sign may be flipped
            if (nums[index] < 0) {
                res.add(index + 1);               // already marked: this is the second visit
            } else {
                nums[index] = -nums[index];       // first visit: mark the value as seen
            }
        }
        return res;
    }
}`,
      js: String.raw`function findDuplicates(nums) {
  const res = [];
  for (let i = 0; i < nums.length; i++) {
    const index = Math.abs(nums[i]) - 1;    // the cell owned by this value; its own sign may be flipped
    if (nums[index] < 0) {
      res.push(index + 1);                  // already marked: this is the second visit
    } else {
      nums[index] = -nums[index];           // first visit: mark the value as seen
    }
  }
  return res;
}`,
    },
    slow: String.raw`function findDuplicates(nums) {
  const res = [];
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      if (nums[i] === nums[j]) {
        res.push(nums[i]);
        break;
      }
    }
  }
  return res;
}`,
  },

  {
    id: 'lc78',
    title: 'Subsets',
    difficulty: 'Medium',
    concept: 'arraylist',
    pattern: 'list-building',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/subsets/' }],
    statement: [
      'Given an array `nums` of different integers, return every subset of it: every way to pick some of the numbers, including none of them and all of them.',
      'An array of n numbers has 2^n subsets. The result must hold each of them exactly once.',
      'The subsets can be returned in any order, and the numbers inside a subset can be in any order too.',
    ],
    examples: [
      {
        args: [[1, 2, 3]],
        expected: [[], [1], [2], [1, 2], [3], [1, 3], [2, 3], [1, 2, 3]],
        explain: 'Three numbers give 2^3 = 8 subsets. The empty list is one of them.',
      },
      { args: [[0]], expected: [[], [0]] },
    ],
    constraints: ['1 <= nums.length <= 14', '-10 <= nums[i] <= 10', 'All the numbers in nums are different'],
    signature: { name: 'subsets', params: [{ name: 'nums', type: 'int[]' }], returns: 'List<List<Integer>>' },
    compare: 'anyOrderNested',
    tests: [
      { args: [[5]], expected: [[], [5]], note: 'one number' },
      { args: [[1, 2]], expected: [[], [1], [2], [1, 2]], note: 'two numbers' },
      { args: [[-1, 0]], expected: [[], [-1], [0], [-1, 0]], note: 'a negative number and zero' },
      { args: [[3, 1, 2]], expected: [[], [3], [1], [3, 1], [2], [3, 2], [1, 2], [3, 1, 2]], note: 'unsorted input' },
      { args: [[-10, 10]], expected: [[], [-10], [10], [-10, 10]], note: 'values at both limits' },
      {
        args: [[4, 5, 6, 7]],
        expected: [
          [],
          [4],
          [5],
          [4, 5],
          [6],
          [4, 6],
          [5, 6],
          [4, 5, 6],
          [7],
          [4, 7],
          [5, 7],
          [4, 5, 7],
          [6, 7],
          [4, 6, 7],
          [5, 6, 7],
          [4, 5, 6, 7],
        ],
        note: 'four numbers: sixteen subsets',
      },
    ],
    scale: [
      {
        label: '14 different numbers: 16,384 subsets',
        make: (g) => [g.shuffle(Array.from({ length: 21 }, (_, i) => i - 10)).slice(0, 14)],
      },
    ],
    target: { time: 'O(n * 2^n)', space: 'O(1) extra, not counting the output' },
    ladder: [
      {
        name: 'Backtracking',
        time: 'O(n * 2^n)',
        space: 'O(n) for the call stack, not counting the output',
        idea: 'The usual textbook answer is a recursive search that takes or skips each number in turn. It is correct, but it needs recursion, and this problem can be solved without it.',
      },
      {
        name: 'Bit masks',
        time: 'O(n * 2^n)',
        space: 'O(1) extra, not counting the output',
        idea: 'Another known answer counts from 0 to 2^n - 1 and reads each bit of the counter as take or skip. It is correct too, but it leans on bit operations.',
      },
      {
        name: 'Double the list for each number',
        time: 'O(n * 2^n)',
        space: 'O(1) extra, not counting the output',
        idea: 'Start with a list that holds only the empty subset. For each number, go through the subsets collected so far and add a copy of each one with that number appended. Two plain loops and an ArrayList are enough.',
      },
    ],
    hints: [
      'Start with a list that holds one empty subset. When the next number arrives, what happens to every subset you already have?',
      'Each existing subset stays, and it also gets a twin that contains the new number. Build the twin as a new ArrayList, or the two will share one list.',
      'Read the size of the result before the inner loop starts. The list grows while you add to it, and the new entries must not be visited in the same round.',
    ],
    why: 'After the first k numbers have been handled, the list holds every subset of those k numbers exactly once. A subset of the first k + 1 numbers either leaves the new number out, and is already in the list, or contains it, and is then an old subset with the new number added. Appending one copy of every old subset with the new number therefore gives all of them with no repeats, and the list doubles n times to reach 2^n subsets.',
    solutions: {
      java: String.raw`class Solution {
    public List<List<Integer>> subsets(int[] nums) {
        List<List<Integer>> res = new ArrayList<>();
        res.add(new ArrayList<>());                              // the empty subset
        for (int x : nums) {
            int size = res.size();                               // only the subsets that existed before x
            for (int i = 0; i < size; i++) {
                List<Integer> twin = new ArrayList<>(res.get(i));    // a copy, so the original stays as it is
                twin.add(x);
                res.add(twin);
            }
        }
        return res;
    }
}`,
      js: String.raw`function subsets(nums) {
  const res = [[]];                    // the empty subset
  for (const x of nums) {
    const size = res.length;           // only the subsets that existed before x
    for (let i = 0; i < size; i++) {
      const twin = res[i].slice();     // a copy, so the original stays as it is
      twin.push(x);
      res.push(twin);
    }
  }
  return res;
}`,
    },
  },

  {
    id: 'lc347',
    title: 'Top K Frequent Elements',
    difficulty: 'Medium',
    concept: 'arraylist',
    pattern: 'list-building',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/top-k-frequent-elements/' }],
    needs: 'HashMap',
    statement: [
      'Given an array of integers `nums` and a number `k`, return the `k` values that appear most often.',
      'The values can be returned in any order. Every test has exactly one right set of values: no value outside the answer appears as often as a value inside it.',
      'Sorting the different values by how often they appear works. The goal is to do better, in time that grows in step with the length of the array.',
    ],
    examples: [
      { args: [[1, 1, 1, 2, 2, 3], 2], expected: [1, 2], explain: 'The value 1 appears three times and 2 appears twice. 3 appears once and is left out.' },
      { args: [[7], 1], expected: [7] },
      { args: [[4, 6, 6, -1, 6, 4], 1], expected: [6], explain: '6 appears three times, more than any other value.' },
    ],
    constraints: [
      '1 <= nums.length <= 200000',
      '-1000000 <= nums[i] <= 1000000',
      '1 <= k <= the number of different values in nums',
      'The answer is unique',
    ],
    signature: {
      name: 'topKFrequent',
      params: [
        { name: 'nums', type: 'int[]' },
        { name: 'k', type: 'int' },
      ],
      returns: 'int[]',
    },
    compare: 'anyOrder',
    tests: [
      { args: [[1, 2], 2], expected: [1, 2], note: 'k equals the number of different values' },
      { args: [[4, 4, 4, 4], 1], expected: [4], note: 'one value fills the array: its count equals n' },
      { args: [[-5, -5, -5, 3, 3, -2], 2], expected: [-5, 3], note: 'negative values' },
      { args: [[3, 0, 1, 0], 1], expected: [0], note: 'zero is the most frequent value' },
      { args: [[1, 2, 2, 3, 3, 3, 4, 4, 4, 4], 3], expected: [4, 3, 2], note: 'counts 1, 2, 3 and 4: one value per count' },
      { args: [[5, 5, 6, 6, 7, 7, 7, 8], 3], expected: [7, 5, 6], note: 'two values share a count and both belong to the answer' },
      {
        args: [[1000000, -1000000, 1000000, -1000000, 1000000, 1], 2],
        expected: [1000000, -1000000],
        note: 'values at both limits',
      },
      { args: [[1, 2, 1, 3, 1, 2, 4, 1, 2, 3], 2], expected: [1, 2], note: 'copies spread across the array' },
    ],
    scale: [
      {
        label: 'n = 200,000: 100 frequent values among 50,000 rare ones, k = 100',
        make: (g) => {
          const values = g.shuffle(g.increasing(50100, -1000000, 39))
          const nums: number[] = []
          values.forEach((v, i) => {
            const copies = i < 100 ? 500 : 3
            for (let c = 0; c < copies; c++) nums.push(v)
          })
          return [g.shuffle(nums), 100]
        },
      },
      {
        label: 'n = 125,250: 500 values with counts from 1 to 500, k = 50',
        make: (g) => {
          const values = g.shuffle(g.increasing(500, -1000, 4))
          const nums: number[] = []
          values.forEach((v, i) => {
            for (let c = 0; c <= i; c++) nums.push(v)
          })
          return [g.shuffle(nums), 50]
        },
      },
    ],
    target: { time: 'O(n)', space: 'O(n)' },
    ladder: [
      {
        name: 'Count each value with a second loop',
        time: 'O(n^2)',
        space: 'O(n)',
        idea: 'For every position, scan the whole array to count that value. Then pick the highest count k times.',
      },
      {
        name: 'HashMap of counts, then sort',
        time: 'O(n log n)',
        space: 'O(n)',
        idea: 'One pass fills a map from value to count. Sort the different values by count, highest first, and take the first k.',
      },
      {
        name: 'HashMap of counts, then a heap of size k',
        time: 'O(n log k)',
        space: 'O(n)',
        idea: 'Keep only the k best values seen so far in a min-heap ordered by count, and drop the smallest whenever the heap grows past k.',
      },
      {
        name: 'HashMap of counts, then buckets by count',
        time: 'O(n)',
        space: 'O(n)',
        idea: 'No value appears more than n times, so make one list for every count from 1 to n and put each value into the list for its count. Read the lists from count n downward until k values are collected.',
      },
    ],
    hints: [
      'First count how often each value appears. A HashMap from value to count does that in one pass.',
      'No value can appear more than n times. What if you had one list for every possible count, and put each value into the list for its count?',
      'Walk the lists from count n down to count 1 and collect values until you have k.',
    ],
    why: 'A count is a whole number between 1 and n, so the counts themselves can be used as indexes and no comparison sort is needed. Reading the buckets from the highest index down meets the values in order of falling count, so the first k values met are the k most frequent. Filling the buckets touches each different value once and the walk touches each bucket once, so the work stays linear in n.',
    solutions: {
      java: String.raw`class Solution {
    public int[] topKFrequent(int[] nums, int k) {
        Map<Integer, Integer> count = new HashMap<>();
        for (int x : nums) count.put(x, count.getOrDefault(x, 0) + 1);

        // buckets.get(c) lists every value that appears exactly c times
        List<List<Integer>> buckets = new ArrayList<>();
        for (int c = 0; c <= nums.length; c++) buckets.add(new ArrayList<>());
        for (Map.Entry<Integer, Integer> entry : count.entrySet()) {
            buckets.get(entry.getValue()).add(entry.getKey());
        }

        int[] res = new int[k];
        int filled = 0;
        for (int c = nums.length; c >= 1 && filled < k; c--) {    // highest count first
            for (int value : buckets.get(c)) {
                if (filled < k) res[filled++] = value;
            }
        }
        return res;
    }
}`,
      js: String.raw`function topKFrequent(nums, k) {
  const count = new Map();
  for (const x of nums) count.set(x, (count.get(x) || 0) + 1);

  // buckets[c] lists every value that appears exactly c times
  const buckets = [];
  for (let c = 0; c <= nums.length; c++) buckets.push([]);
  for (const [value, c] of count) buckets[c].push(value);

  const res = [];
  for (let c = nums.length; c >= 1 && res.length < k; c--) {    // highest count first
    for (const value of buckets[c]) {
      if (res.length < k) res.push(value);
    }
  }
  return res;
}`,
    },
    slow: String.raw`function topKFrequent(nums, k) {
  const n = nums.length;
  const values = [];
  const counts = [];
  for (let i = 0; i < n; i++) {
    let count = 0;
    let first = true;
    for (let j = 0; j < n; j++) {
      if (nums[j] !== nums[i]) continue;
      if (j < i) first = false;
      count++;
    }
    if (first) {
      values.push(nums[i]);
      counts.push(count);
    }
  }
  const res = [];
  for (let round = 0; round < k; round++) {
    let best = 0;
    for (let v = 1; v < values.length; v++) {
      if (counts[v] > counts[best]) best = v;
    }
    res.push(values[best]);
    counts[best] = -1;
  }
  return res;
}`,
  },

  {
    id: 'lc151',
    title: 'Reverse Words in a String',
    difficulty: 'Medium',
    concept: 'strings',
    pattern: 'str-pointers',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/reverse-words-in-a-string/' }],
    statement: [
      'The string `s` holds words separated by spaces. A word is a run of characters that are not spaces. Return a string with the same words in reverse order.',
      'There can be spaces before the first word, after the last word, and more than one space between two words. The result must have exactly one space between words and no space at either end.',
      'The characters inside each word keep their order.',
    ],
    examples: [
      { args: ['red green blue'], expected: 'blue green red' },
      { args: ['  good morning  '], expected: 'morning good', explain: 'The spaces at both ends are dropped.' },
      { args: ['one   two three'], expected: 'three two one', explain: 'The three spaces after the first word become one.' },
    ],
    constraints: ['1 <= s.length <= 200000', 's holds letters, digits and spaces', 's has at least one word'],
    signature: { name: 'reverseWords', params: [{ name: 's', type: 'String' }], returns: 'String' },
    tests: [
      { args: ['a'], expected: 'a', note: 'one letter' },
      { args: ['word'], expected: 'word', note: 'one word: nothing to reverse' },
      { args: ['   lead'], expected: 'lead', note: 'leading spaces only' },
      { args: ['trail   '], expected: 'trail', note: 'trailing spaces only' },
      { args: ['one  two   three'], expected: 'three two one', note: 'repeated spaces between words' },
      { args: ['  x  y  '], expected: 'y x', note: 'spaces everywhere around one-letter words' },
      { args: ['Java 21 and ES2022'], expected: 'ES2022 and 21 Java', note: 'digits and capital letters stay as they are' },
      { args: ['ab ab ab'], expected: 'ab ab ab', note: 'equal words' },
      { args: [' a'], expected: 'a', note: 'one space before a single letter' },
    ],
    scale: [
      { label: 'n = 199,999: 100,000 one-letter words', make: (g) => [g.str(100000).split('').join(' ')] },
      { label: 'n = 200,000: short words with runs of spaces between them', make: (g) => [g.str(200000, 'abcdefg   ')] },
      { label: 'n = 200,000: two long words', make: () => ['a'.repeat(99999) + '  ' + 'b'.repeat(99999)] },
    ],
    target: { time: 'O(n)', space: 'O(n) for the output' },
    ladder: [
      {
        name: 'Put each word in front of the answer',
        time: 'O(n^2)',
        space: 'O(n)',
        idea: 'Read the words from left to right and build the answer as word + " " + answer. A String cannot be changed, so every step copies everything built so far.',
      },
      {
        name: 'Split, reverse, join',
        time: 'O(n)',
        space: 'O(n)',
        idea: 'Let the library cut the text at runs of spaces, walk the list of words backwards and join them with single spaces. Short to write, but it hides the scanning and builds a list of every word first.',
      },
      {
        name: 'Scan from the end with one index',
        time: 'O(n)',
        space: 'O(n) for the output',
        idea: 'Walk the string from right to left. Skip spaces, note where a word ends, walk on to where it starts and append that piece to a StringBuilder. The words come out in reverse order with no splitting.',
      },
    ],
    hints: [
      'Start from the end of the string. How do you find where the last word ends and where it begins?',
      'Use one index. Skip spaces to land on the last character of a word, remember that position, then keep moving left until you reach a space or the start of the string.',
      'Append each word to a StringBuilder, with one space before every word except the first. Leading, trailing and repeated spaces then need no special case.',
    ],
    why: 'Scanning from the right meets the words in exactly the order the answer needs, so each word can be appended as soon as its two ends are known. Spaces are only skipped and never copied, so the answer gets a single space between words however many the input had. The index only moves left, so each character is read once.',
    solutions: {
      java: String.raw`class Solution {
    public String reverseWords(String s) {
        StringBuilder sb = new StringBuilder();
        int i = s.length() - 1;
        while (i >= 0) {
            while (i >= 0 && s.charAt(i) == ' ') i--;       // skip the spaces to the right of a word
            if (i < 0) break;
            int end = i;                                    // last character of the word
            while (i >= 0 && s.charAt(i) != ' ') i--;       // stop just before its first character
            if (sb.length() > 0) sb.append(' ');
            sb.append(s, i + 1, end + 1);
        }
        return sb.toString();
    }
}`,
      js: String.raw`function reverseWords(s) {
  const words = [];
  let i = s.length - 1;
  while (i >= 0) {
    while (i >= 0 && s[i] === ' ') i--;       // skip the spaces to the right of a word
    if (i < 0) break;
    const end = i;                            // last character of the word
    while (i >= 0 && s[i] !== ' ') i--;       // stop just before its first character
    words.push(s.slice(i + 1, end + 1));
  }
  return words.join(' ');
}`,
    },
    slow: String.raw`function reverseWords(s) {
  // The answer is held one character per cell, and each word is put in front of it by building a new array.
  // This is the cost of word + " " + answer on a String that cannot be changed.
  let answer = [];
  let i = 0;
  while (i < s.length) {
    if (s[i] === ' ') {
      i++;
      continue;
    }
    let j = i;
    while (j < s.length && s[j] !== ' ') j++;
    const next = [];
    for (let c = i; c < j; c++) next.push(s[c]);
    if (answer.length > 0) next.push(' ');
    for (let c = 0; c < answer.length; c++) next.push(answer[c]);
    answer = next;
    i = j;
  }
  return answer.join('');
}`,
  },

  {
    id: 'lc424',
    title: 'Longest Repeating Character Replacement',
    difficulty: 'Medium',
    concept: 'strings',
    pattern: 'str-window',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/longest-repeating-character-replacement/' }],
    statement: [
      'The string `s` holds only uppercase English letters. You may choose at most `k` positions and change the letter at each of them to any other uppercase letter.',
      'Return the length of the longest substring made of one repeated letter that you can get this way.',
      'A substring is a run of neighbouring characters. You do not have to use all `k` changes.',
    ],
    examples: [
      { args: ['ABAB', 2], expected: 4, explain: 'Change both A letters to B, or both B letters to A. The whole string is then one letter.' },
      {
        args: ['AABABBA', 1],
        expected: 4,
        explain: 'Changing the B at index 2 gives AAAABBA, which holds AAAA. Changing the A at index 3 instead gives BBBB, which is just as long.',
      },
    ],
    constraints: ['1 <= s.length <= 200000', 's holds only uppercase English letters', '0 <= k <= s.length'],
    signature: {
      name: 'characterReplacement',
      params: [
        { name: 's', type: 'String' },
        { name: 'k', type: 'int' },
      ],
      returns: 'int',
    },
    tests: [
      { args: ['A', 0], expected: 1, note: 'one letter, no changes' },
      { args: ['ABCDE', 0], expected: 1, note: 'no changes allowed and no repeats' },
      { args: ['ABAA', 0], expected: 2, note: 'no changes allowed: the longest run that already exists' },
      { args: ['AAAA', 2], expected: 4, note: 'already one letter: the answer cannot pass the length of s' },
      { args: ['ABCDE', 1], expected: 2, note: 'all letters different, one change' },
      { args: ['ABCDE', 5], expected: 5, note: 'k as large as the string' },
      { args: ['AXAXAXA', 1], expected: 3, note: 'the most common letter overall is spread too thin' },
      { args: ['AABCABBB', 2], expected: 6, note: 'the best window ends at the last letter and keeps B' },
      { args: ['BAAAB', 2], expected: 5, note: 'changes on both sides of a run' },
    ],
    scale: [
      { label: 'n = 200,000 letters from A and B, k = 50,000', make: (g) => [g.str(200000, 'AB'), 50000] },
      { label: 'n = 200,000 letters from A to Z, k = 2,000', make: (g) => [g.str(200000, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'), 2000] },
      { label: 'n = 200,000, one letter repeated, k = 0', make: () => ['Q'.repeat(200000), 0] },
    ],
    target: { time: 'O(n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Grow a substring from every start',
        time: 'O(n^2)',
        space: 'O(1)',
        idea: 'Fix a start and extend the end one letter at a time, keeping 26 counts. The substring can be repaired while its length minus its highest count is at most k.',
      },
      {
        name: 'Sliding window with the exact highest count',
        time: 'O(26 * n)',
        space: 'O(1)',
        idea: 'Keep one window and its 26 counts. After each step to the right, find the highest count again, and move the left edge while the window needs more than k changes.',
      },
      {
        name: 'Sliding window with the record count',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'Only a window with more copies of one letter than any window before it can beat the best length. So keep the highest count ever reached and never lower it. The window then never shrinks: it grows or slides.',
      },
    ],
    hints: [
      'Look at one window. How many letters must change to make it a single repeated letter? The answer depends on its length and on one count.',
      'Keep 26 counts for the window. The window is fine while its length minus its highest count is at most k. When it is not, move the left edge.',
      'You do not need the exact highest count after the left edge moves. A longer answer needs a count higher than any you have seen so far.',
    ],
    why: 'A window can be turned into one repeated letter when its length minus the count of its most common letter is at most k. A longer answer needs some window that holds more copies of one letter than any window before it, so the code may keep the record count instead of the exact count for the present window. The record never lets the window grow past record + k, and each time the record rises, the window that raised it really can be repaired, so the reported length is always reachable.',
    solutions: {
      java: String.raw`class Solution {
    public int characterReplacement(String s, int k) {
        int[] count = new int[26];
        int left = 0, record = 0, best = 0;
        for (int right = 0; right < s.length(); right++) {
            int enter = s.charAt(right) - 'A';
            count[enter]++;
            record = Math.max(record, count[enter]);     // most copies of one letter any window has held
            // letters to change = window length - copies of the letter that is kept
            while (right - left + 1 - record > k) {
                count[s.charAt(left) - 'A']--;
                left++;
            }
            best = Math.max(best, right - left + 1);
        }
        return best;
    }
}`,
      js: String.raw`function characterReplacement(s, k) {
  const count = new Array(26).fill(0);
  let left = 0, record = 0, best = 0;
  for (let right = 0; right < s.length; right++) {
    const enter = s.charCodeAt(right) - 65;
    count[enter]++;
    record = Math.max(record, count[enter]);     // most copies of one letter any window has held
    // letters to change = window length - copies of the letter that is kept
    while (right - left + 1 - record > k) {
      count[s.charCodeAt(left) - 65]--;
      left++;
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
    },
    slow: String.raw`function characterReplacement(s, k) {
  let best = 0;
  for (let start = 0; start < s.length; start++) {
    const count = new Array(26).fill(0);
    let top = 0;
    for (let end = start; end < s.length; end++) {
      const c = s.charCodeAt(end) - 65;
      count[c]++;
      if (count[c] > top) top = count[c];
      if (end - start + 1 - top > k) break;
      best = Math.max(best, end - start + 1);
    }
  }
  return best;
}`,
  },

  {
    id: 'lc567',
    title: 'Permutation in String',
    difficulty: 'Medium',
    concept: 'strings',
    pattern: 'str-window',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/permutation-in-string/' }],
    statement: [
      'Given two strings `s1` and `s2`, return true when `s2` contains a rearrangement of `s1` as a substring, and false otherwise.',
      'Put another way: is there a run of neighbouring characters in `s2`, exactly as long as `s1`, that uses the same letters as `s1`, each the same number of times?',
    ],
    examples: [
      { args: ['ab', 'cdbaxy'], expected: true, explain: 'The substring "ba" at index 2 is a rearrangement of "ab".' },
      { args: ['ab', 'cdbxay'], expected: false, explain: 'Both letters appear in s2, but never next to each other.' },
    ],
    constraints: ['1 <= s1.length, s2.length <= 200000', 's1 and s2 hold only lowercase English letters'],
    signature: {
      name: 'checkInclusion',
      params: [
        { name: 's1', type: 'String' },
        { name: 's2', type: 'String' },
      ],
      returns: 'boolean',
    },
    tests: [
      { args: ['a', 'a'], expected: true, note: 'one letter each, the same' },
      { args: ['a', 'b'], expected: false, note: 'one letter each, different' },
      { args: ['abc', 'ab'], expected: false, note: 's1 is longer than s2' },
      { args: ['abc', 'cba'], expected: true, note: 'equal lengths: the whole of s2' },
      { args: ['abc', 'bacxyz'], expected: true, note: 'the match is the first window' },
      { args: ['adc', 'dcda'], expected: true, note: 'the match is the last window' },
      { args: ['abc', 'xbcaz'], expected: true, note: 'a match in the middle' },
      { args: ['aab', 'abbabb'], expected: false, note: 'the right letters with the wrong counts' },
      { args: ['aa', 'aba'], expected: false, note: 'two copies are needed next to each other' },
    ],
    scale: [
      {
        label: 's1 has 50,000 letters and s2 has 200,000: the only match is the last window',
        make: (g) => {
          const body = g.str(49999, 'abcdefghij')
          const tail = g.shuffle(body.split('')).join('') + 'z'
          return ['z' + body, g.str(150000, 'abcdefghij') + tail]
        },
      },
      {
        label: 's1 has 100,000 letters and s2 has 200,000: every window is one letter off',
        make: () => ['a'.repeat(50001) + 'b'.repeat(49999), 'ab'.repeat(100000)],
      },
    ],
    target: { time: 'O(m + n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Sort every window',
        time: 'O(n * m log m)',
        space: 'O(m)',
        idea: 'Call the lengths m for s1 and n for s2. Sort the letters of s1 once. Then sort each run of m letters in s2 and compare the two sorted strings.',
      },
      {
        name: 'Count every window again',
        time: 'O(n * m)',
        space: 'O(1)',
        idea: 'Two strings are rearrangements of each other when their 26 letter counts are equal. Count each window of s2 from scratch and compare with the counts of s1.',
      },
      {
        name: 'Slide the counts',
        time: 'O(m + n)',
        space: 'O(1)',
        idea: 'The next window differs from the present one by a single letter that enters and a single letter that leaves. Update those two counts and compare the 26 counts again.',
      },
    ],
    hints: [
      'A rearrangement of s1 is exactly as long as s1 and has the same count of every letter. What does that tell you about the size of the window?',
      'Keep 26 counts for s1 and 26 for the current window of s2. When the window moves one step to the right, which two counts change?',
    ],
    why: 'A substring is a rearrangement of s1 exactly when it has the same length and the same 26 letter counts. Every candidate is therefore a window of fixed length m, and the counts of one window are the counts of the window before it with one letter added and one removed. Checking all n - m + 1 windows this way misses none, and each step costs a fixed amount of work.',
    solutions: {
      java: String.raw`class Solution {
    public boolean checkInclusion(String s1, String s2) {
        int m = s1.length(), n = s2.length();
        if (m > n) return false;
        int[] need = new int[26];
        int[] have = new int[26];
        for (int i = 0; i < m; i++) {
            need[s1.charAt(i) - 'a']++;
            have[s2.charAt(i) - 'a']++;              // the first window
        }
        if (Arrays.equals(need, have)) return true;
        for (int right = m; right < n; right++) {
            have[s2.charAt(right) - 'a']++;          // one letter enters on the right
            have[s2.charAt(right - m) - 'a']--;      // one letter leaves on the left
            if (Arrays.equals(need, have)) return true;
        }
        return false;
    }
}`,
      js: String.raw`function checkInclusion(s1, s2) {
  const m = s1.length, n = s2.length;
  if (m > n) return false;
  const need = new Array(26).fill(0);
  const have = new Array(26).fill(0);
  for (let i = 0; i < m; i++) {
    need[s1.charCodeAt(i) - 97]++;
    have[s2.charCodeAt(i) - 97]++;            // the first window
  }
  const same = () => {
    for (let c = 0; c < 26; c++) {
      if (need[c] !== have[c]) return false;
    }
    return true;
  };
  if (same()) return true;
  for (let right = m; right < n; right++) {
    have[s2.charCodeAt(right) - 97]++;        // one letter enters on the right
    have[s2.charCodeAt(right - m) - 97]--;    // one letter leaves on the left
    if (same()) return true;
  }
  return false;
}`,
    },
    slow: String.raw`function checkInclusion(s1, s2) {
  const m = s1.length, n = s2.length;
  const need = new Array(26).fill(0);
  for (let i = 0; i < m; i++) need[s1.charCodeAt(i) - 97]++;
  for (let start = 0; start + m <= n; start++) {
    const have = new Array(26).fill(0);
    for (let i = start; i < start + m; i++) have[s2.charCodeAt(i) - 97]++;
    let same = true;
    for (let c = 0; c < 26; c++) {
      if (have[c] !== need[c]) same = false;
    }
    if (same) return true;
  }
  return false;
}`,
  },

  {
    id: 'lc438',
    title: 'Find All Anagrams in a String',
    difficulty: 'Medium',
    concept: 'strings',
    pattern: 'str-window',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/find-all-anagrams-in-a-string/' }],
    statement: [
      'Given two strings `s` and `p`, return the start index of every substring of `s` that is an anagram of `p`.',
      'An anagram of `p` uses the same letters as `p`, each the same number of times, in any order. Matching substrings may overlap.',
      'Return the indexes in increasing order. Return an empty list when nothing matches.',
    ],
    examples: [
      { args: ['bcaxxacb', 'abc'], expected: [0, 5], explain: '"bca" starts at index 0 and "acb" starts at index 5.' },
      { args: ['abab', 'ab'], expected: [0, 1, 2], explain: 'The windows "ab", "ba" and "ab" overlap, and all three count.' },
    ],
    constraints: ['1 <= s.length, p.length <= 200000', 's and p hold only lowercase English letters'],
    signature: {
      name: 'findAnagrams',
      params: [
        { name: 's', type: 'String' },
        { name: 'p', type: 'String' },
      ],
      returns: 'List<Integer>',
    },
    tests: [
      { args: ['a', 'a'], expected: [0], note: 'one letter each, the same' },
      { args: ['a', 'b'], expected: [], note: 'no match' },
      { args: ['ab', 'abc'], expected: [], note: 'p is longer than s' },
      { args: ['listen', 'silent'], expected: [0], note: 'p is as long as s' },
      { args: ['aaaa', 'aa'], expected: [0, 1, 2], note: 'overlapping matches of one repeated letter' },
      { args: ['bcaxcab', 'abc'], expected: [0, 4], note: 'the first and the last window match' },
      { args: ['aabb', 'ab'], expected: [1], note: 'the right letters with the wrong counts on both sides' },
      { args: ['xyzzy', 'zy'], expected: [1, 3], note: 'two matches with a miss between them' },
      { args: ['abacbabc', 'abc'], expected: [1, 2, 3, 5], note: 'a run of matches, a miss, then one more' },
    ],
    scale: [
      {
        label: 's has 200,000 letters from a and b, p is a shuffle of its first 100,000',
        make: (g) => {
          const s = g.str(200000, 'ab')
          return [s, g.shuffle(s.slice(0, 100000).split('')).join('')]
        },
      },
      {
        label: 's is ab repeated 100,000 times, p is ab repeated 25,000 times: all 150,001 windows match',
        make: () => ['ab'.repeat(100000), 'ab'.repeat(25000)],
      },
    ],
    target: { time: 'O(m + n)', space: 'O(1) extra, not counting the output' },
    ladder: [
      {
        name: 'Count every window again',
        time: 'O(n * m)',
        space: 'O(1)',
        idea: 'Call the lengths n for s and m for p. For each start index, count the m letters of that window from scratch and compare the 26 counts with those of p.',
      },
      {
        name: 'Slide the counts, compare all 26',
        time: 'O(m + 26 * n)',
        space: 'O(1)',
        idea: 'Move the window one step at a time and update only the count of the letter that enters and the count of the letter that leaves. After each step compare all 26 counts.',
      },
      {
        name: 'Slide the counts, track one number',
        time: 'O(m + n)',
        space: 'O(1) extra, not counting the output',
        idea: 'Store, for each letter, the count in the window minus the count in p, and keep one number: how many letters have a difference that is not zero. A step changes two differences, so that number is updated in constant time. The window is an anagram when it is 0.',
      },
    ],
    hints: [
      'An anagram of p is exactly as long as p. So every candidate is a window of p.length letters.',
      'Slide the window one step at a time. Only two counts change: the letter that enters and the letter that leaves.',
      'Instead of comparing 26 counts after every step, keep one number: how many letters have a different count in the window than in p.',
    ],
    why: 'A window is an anagram of p exactly when, for every letter, the count in the window minus the count in p is zero. Sliding the window changes only two of those differences, so the number of letters that disagree can be kept up to date in constant time per step. The window visits the start indexes in increasing order, so the list comes out sorted with no extra work.',
    solutions: {
      java: String.raw`class Solution {
    public List<Integer> findAnagrams(String s, String p) {
        List<Integer> res = new ArrayList<>();
        int n = s.length(), m = p.length();
        if (m > n) return res;
        int[] diff = new int[26];                    // count in the window minus count in p
        for (int i = 0; i < m; i++) {
            diff[s.charAt(i) - 'a']++;
            diff[p.charAt(i) - 'a']--;
        }
        int off = 0;                                 // letters whose two counts differ
        for (int d : diff) {
            if (d != 0) off++;
        }
        if (off == 0) res.add(0);
        for (int right = m; right < n; right++) {
            off += shift(diff, s.charAt(right) - 'a', 1);         // one letter enters on the right
            off += shift(diff, s.charAt(right - m) - 'a', -1);    // one letter leaves on the left
            if (off == 0) res.add(right - m + 1);
        }
        return res;
    }

    // Changes one difference and returns how the number of letters that are off changes: -1, 0 or 1.
    private int shift(int[] diff, int letter, int by) {
        int before = diff[letter] == 0 ? 0 : 1;
        diff[letter] += by;
        int after = diff[letter] == 0 ? 0 : 1;
        return after - before;
    }
}`,
      js: String.raw`function findAnagrams(s, p) {
  const res = [];
  const n = s.length, m = p.length;
  if (m > n) return res;
  const diff = new Array(26).fill(0);          // count in the window minus count in p
  for (let i = 0; i < m; i++) {
    diff[s.charCodeAt(i) - 97]++;
    diff[p.charCodeAt(i) - 97]--;
  }
  let off = 0;                                 // letters whose two counts differ
  for (const d of diff) {
    if (d !== 0) off++;
  }
  // Changes one difference and returns how the number of letters that are off changes: -1, 0 or 1.
  const shift = (letter, by) => {
    const before = diff[letter] === 0 ? 0 : 1;
    diff[letter] += by;
    const after = diff[letter] === 0 ? 0 : 1;
    return after - before;
  };
  if (off === 0) res.push(0);
  for (let right = m; right < n; right++) {
    off += shift(s.charCodeAt(right) - 97, 1);         // one letter enters on the right
    off += shift(s.charCodeAt(right - m) - 97, -1);    // one letter leaves on the left
    if (off === 0) res.push(right - m + 1);
  }
  return res;
}`,
    },
    slow: String.raw`function findAnagrams(s, p) {
  const n = s.length, m = p.length;
  const need = new Array(26).fill(0);
  for (let i = 0; i < m; i++) need[p.charCodeAt(i) - 97]++;
  const res = [];
  for (let start = 0; start + m <= n; start++) {
    const have = new Array(26).fill(0);
    for (let i = start; i < start + m; i++) have[s.charCodeAt(i) - 97]++;
    let same = true;
    for (let c = 0; c < 26; c++) {
      if (have[c] !== need[c]) same = false;
    }
    if (same) res.push(start);
  }
  return res;
}`,
  },

  {
    id: 'lc76',
    title: 'Minimum Window Substring',
    difficulty: 'Hard',
    concept: 'strings',
    pattern: 'str-window',
    links: [
      { site: 'LeetCode', url: 'https://leetcode.com/problems/minimum-window-substring/' },
      {
        site: 'GeeksforGeeks',
        url: 'https://www.geeksforgeeks.org/problems/smallest-window-in-a-string-containing-all-the-characters-of-another-string-1587115621/1',
      },
    ],
    statement: [
      'Given two strings `s` and `t`, return the shortest substring of `s` that contains every character of `t`. Repeats count: if `t` holds the letter a twice, the substring needs at least two of them.',
      'Capital and small letters are different characters. The substring may hold other characters as well, and the characters of `t` can appear in it in any order.',
      'Return the empty string "" when no substring of `s` works. When several substrings share the shortest length, any one of them is accepted.',
    ],
    examples: [
      {
        args: ['SUNDAYBAKERY', 'KAY'],
        expected: 'YBAK',
        explain: '"YBAK" holds K, A and Y. Every other window that holds all three is longer.',
      },
      { args: ['aXbXa', 'ab'], expected: 'aXb', explain: '"bXa" is just as short and is also accepted.' },
      { args: ['abc', 'cc'], expected: '', explain: 't needs the letter c twice and s has it once.' },
    ],
    constraints: ['1 <= s.length, t.length <= 200000', 's and t hold only English letters, capital and small'],
    signature: {
      name: 'minWindow',
      params: [
        { name: 's', type: 'String' },
        { name: 't', type: 'String' },
      ],
      returns: 'String',
    },
    check: (args, actual, expected) => {
      const s = args[0] as string
      const t = args[1] as string
      const want = (expected as string).length
      if (typeof actual !== 'string') return 'Return a string.'
      if (want === 0) return actual === '' ? true : 'No substring of s holds every character of t, so the answer is the empty string.'
      if (actual.length !== want) return `The shortest window here has ${want} characters. Yours has ${actual.length}.`
      if (!s.includes(actual)) return 'That text is not a substring of s.'
      const need = new Map<string, number>()
      for (const c of t) need.set(c, (need.get(c) ?? 0) + 1)
      for (const c of actual) need.set(c, (need.get(c) ?? 0) - 1)
      for (const [c, missing] of need) {
        if (missing > 0) return `That window does not hold enough copies of the character ${c}.`
      }
      return true
    },
    tests: [
      { args: ['a', 'a'], expected: 'a', note: 'one letter each' },
      { args: ['a', 'b'], expected: '', note: 'the needed letter is not in s' },
      { args: ['ab', 'abc'], expected: '', note: 't is longer than s' },
      { args: ['aa', 'aa'], expected: 'aa', note: 'a letter needed twice: the whole string' },
      { args: ['bba', 'ab'], expected: 'ba', note: 'the shortest window is at the very end' },
      { args: ['aAbB', 'ab'], expected: 'aAb', note: 'capital and small letters are different characters' },
      { args: ['abbbbca', 'abc'], expected: 'bca', note: 'spare copies on the left are dropped once a later copy arrives' },
      { args: ['aabaaca', 'aaa'], expected: 'aaba', note: 'three windows share the shortest length' },
      { args: ['abcabdebac', 'cda'], expected: 'cabd', note: 'a window in the middle beats a later one' },
    ],
    scale: [
      {
        label: 's has 200,000 letters and t has 50,000: the window is long',
        make: (g) => [g.str(200000, 'abcdefghij'), g.str(50000, 'abcdefghij')],
      },
      {
        label: 's has 200,000 letters, t asks for one more a than s holds',
        make: (g) => {
          const s = g.str(200000, 'abc')
          return [s, 'a'.repeat(s.split('a').length)]
        },
      },
      {
        label: 's has 200,000 letters, t is two rare capital letters',
        make: (g) => [g.str(200000, 'abcdefghijklmnopqrstuvwx'.repeat(400) + 'YZ'), 'YZ'],
      },
    ],
    target: { time: 'O(m + n)', space: 'O(k) for an alphabet of k characters' },
    ladder: [
      {
        name: 'Check every substring',
        time: 'O(n^3)',
        space: 'O(k)',
        idea: 'Call the lengths n for s and m for t. For every start and every end, count the characters of the substring and compare them with what t needs.',
      },
      {
        name: 'Grow from each start',
        time: 'O(n^2)',
        space: 'O(k)',
        idea: 'From each start, extend the end only until the window holds everything t needs. The counts are kept while the end moves, but every new start throws them away.',
      },
      {
        name: 'Sliding window with a missing count',
        time: 'O(m + n)',
        space: 'O(k) for an alphabet of k characters',
        idea: 'Move the right edge until nothing is missing, then move the left edge for as long as the window stays complete. One number, how many characters of t are still missing, says when the window is complete.',
      },
    ],
    hints: [
      'Grow the window to the right until it holds everything t needs. After that, what is the only way to make it shorter?',
      'Keep, for each character, how many copies the window still needs, and one number for how many characters are missing in total. The window is complete when that number is 0.',
      'Let a count go below zero when the window holds spare copies. When a character leaves on the left, the window breaks only if its count rises above zero.',
    ],
    why: 'For each position of the right edge, the left edge is pushed forward until the window is about to lose a character it needs, so the last window recorded there is the shortest complete window that ends at that position. Moving the right edge can only let the left edge go further right, never back, so both edges cross the string once. The shortest window overall ends somewhere, so it is one of the windows recorded.',
    solutions: {
      java: String.raw`class Solution {
    public String minWindow(String s, String t) {
        int[] need = new int[128];               // need[c] > 0: the window still lacks that many copies of c
        for (int i = 0; i < t.length(); i++) need[t.charAt(i)]++;
        int missing = t.length();                // characters of t that are not in the window yet
        int bestStart = 0, bestLen = Integer.MAX_VALUE;
        int left = 0;
        for (int right = 0; right < s.length(); right++) {
            char enter = s.charAt(right);
            if (need[enter] > 0) missing--;      // this copy was still needed
            need[enter]--;                       // below zero means the window holds spare copies
            while (missing == 0) {               // complete: record it, then try to shorten it
                if (right - left + 1 < bestLen) {
                    bestLen = right - left + 1;
                    bestStart = left;
                }
                char leave = s.charAt(left);
                need[leave]++;
                if (need[leave] > 0) missing++;  // no spare copy was left, so the window is incomplete again
                left++;
            }
        }
        return bestLen == Integer.MAX_VALUE ? "" : s.substring(bestStart, bestStart + bestLen);
    }
}`,
      js: String.raw`function minWindow(s, t) {
  const need = new Array(128).fill(0);     // need[c] > 0: the window still lacks that many copies of c
  for (let i = 0; i < t.length; i++) need[t.charCodeAt(i)]++;
  let missing = t.length;                  // characters of t that are not in the window yet
  let bestStart = 0, bestLen = Infinity;
  let left = 0;
  for (let right = 0; right < s.length; right++) {
    const enter = s.charCodeAt(right);
    if (need[enter] > 0) missing--;        // this copy was still needed
    need[enter]--;                         // below zero means the window holds spare copies
    while (missing === 0) {                // complete: record it, then try to shorten it
      if (right - left + 1 < bestLen) {
        bestLen = right - left + 1;
        bestStart = left;
      }
      const leave = s.charCodeAt(left);
      need[leave]++;
      if (need[leave] > 0) missing++;      // no spare copy was left, so the window is incomplete again
      left++;
    }
  }
  return bestLen === Infinity ? '' : s.substring(bestStart, bestStart + bestLen);
}`,
    },
    slow: String.raw`function minWindow(s, t) {
  const need = new Array(128).fill(0);
  for (let i = 0; i < t.length; i++) need[t.charCodeAt(i)]++;
  let bestStart = 0, bestLen = Infinity;
  for (let start = 0; start < s.length; start++) {
    const lack = need.slice();
    let missing = t.length;
    for (let end = start; end < s.length; end++) {
      const c = s.charCodeAt(end);
      if (lack[c] > 0) missing--;
      lack[c]--;
      if (missing === 0) {
        if (end - start + 1 < bestLen) {
          bestLen = end - start + 1;
          bestStart = start;
        }
        break;
      }
    }
  }
  return bestLen === Infinity ? '' : s.substring(bestStart, bestStart + bestLen);
}`,
  },

  {
    id: 'lc49',
    title: 'Group Anagrams',
    difficulty: 'Medium',
    concept: 'strings',
    pattern: 'str-counting',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/group-anagrams/' }],
    needs: 'HashMap',
    statement: [
      'Given an array of strings `strs`, put the words that are anagrams of each other into the same group and return the list of groups.',
      'Two words are anagrams when one can be rearranged into the other: the same letters, each the same number of times. Every word of the input lands in exactly one group, and a word that appears twice in the input appears twice in its group.',
      'The groups can be returned in any order, and so can the words inside each group.',
    ],
    examples: [
      {
        args: [['pots', 'stop', 'tar', 'tops', 'rat', 'cab']],
        expected: [['pots', 'stop', 'tops'], ['tar', 'rat'], ['cab']],
        explain: '"pots", "stop" and "tops" share the letters o, p, s and t. "cab" has no partner and forms a group alone.',
      },
      { args: [['']], expected: [['']], explain: 'The empty string is a word too. Here it forms a group alone.' },
    ],
    constraints: [
      '1 <= strs.length <= 20000',
      '0 <= strs[i].length <= 100',
      'strs[i] holds only lowercase English letters',
      'All the words together hold at most 200000 letters',
    ],
    signature: { name: 'groupAnagrams', params: [{ name: 'strs', type: 'String[]' }], returns: 'List<List<String>>' },
    compare: 'anyOrderNested',
    tests: [
      { args: [['a']], expected: [['a']], note: 'one word' },
      { args: [['', '']], expected: [['', '']], note: 'two empty strings belong together' },
      { args: [['ab', 'ba', 'ab']], expected: [['ab', 'ba', 'ab']], note: 'the same word twice stays twice' },
      { args: [['abc', 'def', 'ghi']], expected: [['abc'], ['def'], ['ghi']], note: 'no two words match' },
      { args: [['ab', 'a', 'b', '']], expected: [['ab'], ['a'], ['b'], ['']], note: 'words of different lengths never match' },
      {
        args: [['aab', 'aba', 'baa', 'abb', 'bab', 'bba']],
        expected: [
          ['aab', 'aba', 'baa'],
          ['abb', 'bab', 'bba'],
        ],
        note: 'the same letters with different counts',
      },
      {
        args: [['bdddddddddd', 'bbbbbbbbbbc']],
        expected: [['bdddddddddd'], ['bbbbbbbbbbc']],
        note: 'counts 1 and 10 against 10 and 1: a key without separators mixes them up',
      },
      { args: [['ad', 'bc']], expected: [['ad'], ['bc']], note: 'equal sums of letter codes are not enough' },
      {
        args: [['listen', 'cat', 'google', 'silent', 'act', 'enlist', 'gogole', 'tac']],
        expected: [
          ['listen', 'silent', 'enlist'],
          ['cat', 'act', 'tac'],
          ['google', 'gogole'],
        ],
        note: 'three groups mixed together',
      },
    ],
    scale: [
      {
        label: '20,000 words of 8 letters in about 10,000 groups of two',
        make: (g) => {
          const words: string[] = []
          for (let i = 0; i < 10000; i++) {
            const letters = g.str(8).split('')
            words.push(g.shuffle(letters).join(''), g.shuffle(letters).join(''))
          }
          return [g.shuffle(words)]
        },
      },
      {
        label: '20,000 words of 10 letters from a and b: eleven large groups',
        make: (g) => {
          const words: string[] = []
          for (let i = 0; i < 20000; i++) words.push(g.str(10, 'ab'))
          return [words]
        },
      },
      {
        label: '2,000 words of 100 letters: 500 groups of four',
        make: (g) => {
          const words: string[] = []
          for (let i = 0; i < 500; i++) {
            const letters = g.str(100).split('')
            for (let copy = 0; copy < 4; copy++) words.push(g.shuffle(letters).join(''))
          }
          return [g.shuffle(words)]
        },
      },
    ],
    target: { time: 'O(n * L)', space: 'O(n * L)' },
    ladder: [
      {
        name: 'Compare each word with every group',
        time: 'O(n^2 * L)',
        space: 'O(n * L)',
        idea: 'Call the number of words n and the length of the longest word L. Keep a list of groups. Test each word against the first word of every group by comparing letter counts, and start a new group when none fits.',
      },
      {
        name: 'Sorted letters as the key',
        time: 'O(n * L log L)',
        space: 'O(n * L)',
        idea: 'All anagrams of a word turn into the same string when their letters are sorted. Use that string as a HashMap key and collect the words under it.',
      },
      {
        name: 'Letter counts as the key',
        time: 'O(n * L)',
        space: 'O(n * L)',
        idea: 'Count the 26 letters of the word and write the counts into a key. Nothing is sorted, so a word costs its length plus 26 steps.',
      },
    ],
    hints: [
      'Two words belong together when something about them is identical. What can you compute from a word that comes out the same for every anagram of it?',
      'Sorted letters work, and so do the 26 letter counts. Use that signature as a HashMap key, with a list of words as the value.',
      'If you join the counts into a string, put a separator between them. Without one, the counts 1 and 10 read the same as 10 and 1.',
    ],
    why: 'Two words are anagrams exactly when their 26 letter counts are equal, so the counts form a signature that all members of a group share and no word outside the group has. Using the signature as a HashMap key sends each word straight to its group without comparing it with any other word. Building a signature costs the length of the word plus 26, so the total work is linear in the size of the input.',
    solutions: {
      java: String.raw`class Solution {
    public List<List<String>> groupAnagrams(String[] strs) {
        Map<String, List<String>> groups = new HashMap<>();
        for (String word : strs) {
            int[] count = new int[26];
            for (int i = 0; i < word.length(); i++) count[word.charAt(i) - 'a']++;
            StringBuilder sb = new StringBuilder();
            for (int c : count) sb.append(c).append('#');    // the separator keeps 1,10 apart from 10,1
            String key = sb.toString();                      // the same for every anagram of this word
            if (!groups.containsKey(key)) groups.put(key, new ArrayList<>());
            groups.get(key).add(word);
        }
        return new ArrayList<>(groups.values());
    }
}`,
      js: String.raw`function groupAnagrams(strs) {
  const groups = new Map();
  for (const word of strs) {
    const count = new Array(26).fill(0);
    for (let i = 0; i < word.length; i++) count[word.charCodeAt(i) - 97]++;
    const key = count.join('#');                 // the separator keeps 1,10 apart from 10,1
    if (!groups.has(key)) groups.set(key, []);   // the key is the same for every anagram of this word
    groups.get(key).push(word);
  }
  return Array.from(groups.values());
}`,
    },
    slow: String.raw`function groupAnagrams(strs) {
  const sameLetters = (a, b) => {
    if (a.length !== b.length) return false;
    const count = new Array(26).fill(0);
    for (let i = 0; i < a.length; i++) {
      count[a.charCodeAt(i) - 97]++;
      count[b.charCodeAt(i) - 97]--;
    }
    for (let c = 0; c < 26; c++) {
      if (count[c] !== 0) return false;
    }
    return true;
  };
  const groups = [];
  for (const word of strs) {
    let placed = false;
    for (const group of groups) {
      if (sameLetters(group[0], word)) {
        group.push(word);
        placed = true;
        break;
      }
    }
    if (!placed) groups.push([word]);
  }
  return groups;
}`,
  },

  {
    id: 'hr-sherlock-valid-string',
    title: 'Sherlock and the Valid String',
    difficulty: 'Medium',
    concept: 'strings',
    pattern: 'str-counting',
    links: [{ site: 'HackerRank', url: 'https://www.hackerrank.com/challenges/sherlock-and-valid-string/problem' }],
    statement: [
      'A string is valid when every letter that appears in it appears the same number of times. It is also valid when deleting exactly one character, at one position, leaves a string with that property.',
      'Given a string `s` of lowercase letters, return the text "YES" when it is valid and "NO" when it is not.',
    ],
    examples: [
      { args: ['abc'], expected: 'YES', explain: 'Every letter appears once.' },
      { args: ['abcc'], expected: 'YES', explain: 'Delete one c and every letter appears once.' },
      { args: ['aabbcd'], expected: 'NO', explain: 'a and b appear twice, c and d once. One deletion cannot make the four counts equal.' },
    ],
    constraints: ['1 <= s.length <= 200000', 's holds only lowercase English letters'],
    signature: { name: 'isValid', params: [{ name: 's', type: 'String' }], returns: 'String' },
    tests: [
      { args: ['a'], expected: 'YES', note: 'one letter' },
      { args: ['abcabc'], expected: 'YES', note: 'all counts already equal' },
      { args: ['aabbc'], expected: 'YES', note: 'removing the single odd character leaves equal counts' },
      { args: ['abbbccc'], expected: 'YES', note: 'the single character can sit far below the other counts' },
      { args: ['aabbccc'], expected: 'YES', note: 'one count is higher by exactly one' },
      { args: ['aabbcccc'], expected: 'NO', note: 'one count is higher by two' },
      { args: ['aabbbcccddd'], expected: 'NO', note: 'highest and lowest differ by one, but three letters hold the highest' },
      { args: ['abbccc'], expected: 'NO', note: 'three different counts' },
      { args: ['aaaabbbbcc'], expected: 'NO', note: 'the lowest count is 2, so one deletion cannot remove that letter' },
    ],
    scale: [
      {
        label: 'n = 200,000: 25 letters, one count two above the rest and one two below',
        make: (g) => {
          const parts = 'abcdefghijklmnopqrstuvwxy'.split('').map((c, i) => c.repeat(i === 0 ? 8002 : i === 1 ? 7998 : 8000))
          return [g.shuffle(parts.join('').split('')).join('')]
        },
      },
      {
        label: 'n = 199,981: twenty letters 9,999 times each and one letter once',
        make: (g) => {
          const parts = 'abcdefghijklmnopqrst'.split('').map((c) => c.repeat(9999))
          return [g.shuffle((parts.join('') + 'z').split('')).join('')]
        },
      },
      {
        label: 'n = 199,981: nineteen letters 9,999 times each and one letter 10,000 times',
        make: (g) => {
          const parts = 'abcdefghijklmnopqrst'.split('').map((c, i) => c.repeat(i === 0 ? 10000 : 9999))
          return [g.shuffle(parts.join('').split('')).join('')]
        },
      },
    ],
    target: { time: 'O(n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Delete each position in turn',
        time: 'O(n^2)',
        space: 'O(1)',
        idea: 'Check whether the counts are already equal. If not, leave out one position at a time, count the 26 letters again and check again.',
      },
      {
        name: 'Take one copy from each letter in turn',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'Count the letters once. A deletion only lowers one count by one, so try that on each of the 26 counts and test whether the counts that are left are all equal.',
      },
      {
        name: 'Read the answer from the lowest and highest count',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'Count the letters once, then find the lowest count, the highest count and how many letters hold each. Only two shapes can be repaired: one letter that appears once, or one letter exactly one above all the others.',
      },
    ],
    hints: [
      'Only the 26 letter counts matter, not the order of the letters. Count first.',
      'If the counts are not all equal, deleting one character lowers exactly one count by one. Which shapes of counts can that repair?',
      'Find the lowest and the highest count and how many letters hold each. A letter that appears once can vanish. A letter exactly one above the rest can step down.',
    ],
    why: 'Deleting a character lowers one count by one and changes nothing else, so only two repairs exist: a letter that appears once disappears, or a letter that is one above the rest comes down to their level. In both cases every other letter must already share a single count. The lowest count, the highest count and the number of letters holding each describe exactly those shapes, and any other shape needs at least two deletions.',
    solutions: {
      java: String.raw`class Solution {
    public String isValid(String s) {
        int[] count = new int[26];
        for (int i = 0; i < s.length(); i++) count[s.charAt(i) - 'a']++;
        int min = Integer.MAX_VALUE, max = 0, letters = 0;
        for (int c : count) {
            if (c == 0) continue;                    // letters that do not appear take no part
            letters++;
            min = Math.min(min, c);
            max = Math.max(max, c);
        }
        if (min == max) return "YES";                // every count is already equal
        int atMin = 0, atMax = 0;
        for (int c : count) {
            if (c == min) atMin++;
            if (c == max) atMax++;
        }
        // One letter appears once and all the others agree: delete that letter.
        if (min == 1 && atMin == 1 && atMax == letters - 1) return "YES";
        // One letter is exactly one above all the others: delete one copy of it.
        if (max == min + 1 && atMax == 1 && atMin == letters - 1) return "YES";
        return "NO";
    }
}`,
      js: String.raw`function isValid(s) {
  const count = new Array(26).fill(0);
  for (let i = 0; i < s.length; i++) count[s.charCodeAt(i) - 97]++;
  let min = Infinity, max = 0, letters = 0;
  for (const c of count) {
    if (c === 0) continue;                   // letters that do not appear take no part
    letters++;
    min = Math.min(min, c);
    max = Math.max(max, c);
  }
  if (min === max) return 'YES';             // every count is already equal
  let atMin = 0, atMax = 0;
  for (const c of count) {
    if (c === min) atMin++;
    if (c === max) atMax++;
  }
  // One letter appears once and all the others agree: delete that letter.
  if (min === 1 && atMin === 1 && atMax === letters - 1) return 'YES';
  // One letter is exactly one above all the others: delete one copy of it.
  if (max === min + 1 && atMax === 1 && atMin === letters - 1) return 'YES';
  return 'NO';
}`,
    },
    slow: String.raw`function isValid(s) {
  // True when, with one position left out, every letter that still appears does so equally often.
  const allEqual = (skip) => {
    const count = new Array(26).fill(0);
    for (let i = 0; i < s.length; i++) {
      if (i !== skip) count[s.charCodeAt(i) - 97]++;
    }
    let shared = 0;
    for (let c = 0; c < 26; c++) {
      if (count[c] === 0) continue;
      if (shared === 0) shared = count[c];
      else if (count[c] !== shared) return false;
    }
    return true;
  };
  if (allEqual(-1)) return 'YES';
  for (let skip = 0; skip < s.length; skip++) {
    if (allEqual(skip)) return 'YES';
  }
  return 'NO';
}`,
  },
]
