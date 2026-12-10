// Arrays, part four: binary search on an array, binary search on the answer, and merging with merge sort.
import type { Problem } from '../types.ts'

export const problems: Problem[] = [
  {
    id: 'lc34',
    title: 'Find First and Last Position of Element in Sorted Array',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-binary-search',
    links: [
      { site: 'LeetCode', url: 'https://leetcode.com/problems/find-first-and-last-position-of-element-in-sorted-array/' },
      { site: 'GeeksforGeeks', url: 'https://www.geeksforgeeks.org/problems/first-and-last-occurrences-of-x3116/1' },
    ],
    statement: [
      'The array `nums` is sorted in ascending order and may hold the same value several times. Given a number `target`, return a two-item array `[first, last]`: the index of the first copy of `target` and the index of its last copy.',
      'If `target` is not in the array, return `[-1, -1]`. When it appears exactly once, both indexes are the same.',
      'Reading every item takes O(n). The goal is O(log n), even when the whole array is one long run of `target`.',
    ],
    examples: [
      { args: [[5, 7, 7, 8, 8, 10], 8], expected: [3, 4], explain: 'The two copies of 8 sit at indexes 3 and 4.' },
      { args: [[5, 7, 7, 8, 8, 10], 6], expected: [-1, -1], explain: '6 would belong between 5 and 7, but it is not there.' },
      { args: [[], 0], expected: [-1, -1], explain: 'An empty array holds nothing.' },
    ],
    constraints: [
      '0 <= nums.length <= 100000',
      '-1000000000 <= nums[i] <= 1000000000',
      'nums is sorted in ascending order',
      '-1000000000 <= target <= 1000000000',
    ],
    signature: {
      name: 'searchRange',
      params: [
        { name: 'nums', type: 'int[]' },
        { name: 'target', type: 'int' },
      ],
      returns: 'int[]',
    },
    tests: [
      { args: [[1], 1], expected: [0, 0], note: 'one item, and it is the target' },
      { args: [[1], 0], expected: [-1, -1], note: 'one item, and the target is smaller than it' },
      { args: [[2, 2, 2, 2, 2], 2], expected: [0, 4], note: 'every item is the target' },
      { args: [[1, 2, 3, 4, 5], 1], expected: [0, 0], note: 'target at the first index' },
      { args: [[1, 2, 3, 4, 5], 5], expected: [4, 4], note: 'target at the last index' },
      { args: [[1, 3, 5, 7], 4], expected: [-1, -1], note: 'target falls in a gap between two values' },
      { args: [[1, 3, 5, 7], 9], expected: [-1, -1], note: 'target is larger than every value' },
      { args: [[1, 2, 2, 2, 3, 3, 4], 2], expected: [1, 3], note: 'a run of three in the middle' },
      {
        args: [[-1000000000, -3, -3, 0, 1000000000, 1000000000], 1000000000],
        expected: [4, 5],
        note: 'values at both ends of the allowed range',
      },
    ],
    scale: [
      {
        label: 'n = 100,000 with about 2,000 different values, target present',
        make: (g) => {
          const nums = g.sorted(100000, -1000, 1000)
          return [nums, g.pick(nums)]
        },
      },
      { label: 'n = 100,000, every item is the target', make: () => [new Array<number>(100000).fill(7), 7] },
    ],
    target: { time: 'O(log n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Scan the whole array',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'Walk from left to right and remember the first and the last index that hold the target. It never uses the fact that the array is sorted.',
      },
      {
        name: 'Binary search, then walk outward',
        time: 'O(log n + k) for k copies',
        space: 'O(1)',
        idea: 'Find any copy with an ordinary binary search, then step left and right while the neighbours still match. Quick for a few copies, but linear again when most of the array is the target.',
      },
      {
        name: 'Two boundary searches',
        time: 'O(log n)',
        space: 'O(1)',
        idea: 'Binary search for the first index whose value is at least the target. Run the same search for the first index whose value is greater than the target; the last copy is the index just before it.',
      },
    ],
    hints: [
      "When you find the target, don't stop. Which way do you keep searching to find the first one?",
      'Another way to see it: the first copy is the first index whose value is at least `target`. Where does the last copy sit compared with the first value that is greater than `target`?',
    ],
    why: 'Because the array is sorted, every index before the first copy of the target holds a smaller value and every index from it onward holds a value at least as large. That boundary can be found by halving without ever needing to land on the target itself, so a long run of equal values costs nothing extra. The same search for the first value greater than the target marks the other end, and if the first boundary does not hold the target, it is not in the array.',
    solutions: {
      java: String.raw`class Solution {
    public int[] searchRange(int[] nums, int target) {
        int first = firstAtLeast(nums, target);
        if (first == nums.length || nums[first] != target) return new int[] {-1, -1};
        // The last copy sits just before the first value above target. target + 1 cannot overflow: target <= 10^9.
        int last = firstAtLeast(nums, target + 1) - 1;
        return new int[] {first, last};
    }

    // First index whose value is >= key, or nums.length when every value is smaller.
    private int firstAtLeast(int[] nums, int key) {
        int lo = 0, hi = nums.length;
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (nums[mid] < key) {
                lo = mid + 1;   // mid and everything before it is too small
            } else {
                hi = mid;       // mid may be the answer, so it stays in range
            }
        }
        return lo;
    }
}`,
      js: String.raw`function searchRange(nums, target) {
  // First index whose value is >= key, or nums.length when every value is smaller.
  const firstAtLeast = (key) => {
    let lo = 0, hi = nums.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (nums[mid] < key) {
        lo = mid + 1;   // mid and everything before it is too small
      } else {
        hi = mid;       // mid may be the answer, so it stays in range
      }
    }
    return lo;
  };
  const first = firstAtLeast(target);
  if (first === nums.length || nums[first] !== target) return [-1, -1];
  // The last copy sits just before the first value above target.
  return [first, firstAtLeast(target + 1) - 1];
}`,
    },
  },

  {
    id: 'lc153',
    title: 'Find Minimum in Rotated Sorted Array',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-binary-search',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/' }],
    statement: [
      'An array of different integers was sorted in ascending order and then rotated: some items were taken off the front, in order, and put on the back. Rotating `[0, 1, 2, 4, 5, 6, 7]` by four items gives `[4, 5, 6, 7, 0, 1, 2]`.',
      'Given the rotated array `nums`, return its smallest value. The rotation may be by zero items, which leaves the array fully sorted.',
      'Looking at every item takes O(n). The goal is O(log n).',
    ],
    examples: [
      { args: [[3, 4, 5, 1, 2]], expected: 1, explain: 'The sorted array [1, 2, 3, 4, 5] was rotated by two items.' },
      { args: [[4, 5, 6, 7, 0, 1, 2]], expected: 0 },
      { args: [[11, 13, 15, 17]], expected: 11, explain: 'Not rotated, so the first value is the smallest.' },
    ],
    constraints: [
      '1 <= nums.length <= 100000',
      '-1000000 <= nums[i] <= 1000000',
      'all values in nums are different',
      'nums is an ascending array rotated by some number of items, possibly zero',
    ],
    signature: { name: 'findMin', params: [{ name: 'nums', type: 'int[]' }], returns: 'int' },
    tests: [
      { args: [[1]], expected: 1, note: 'one item' },
      { args: [[2, 1]], expected: 1, note: 'two items, rotated' },
      { args: [[1, 2]], expected: 1, note: 'two items, not rotated' },
      { args: [[2, 3, 4, 5, 1]], expected: 1, note: 'the smallest value is last' },
      { args: [[5, 1, 2, 3, 4]], expected: 1, note: 'the smallest value is second' },
      { args: [[1, 2, 3, 4, 5, 6]], expected: 1, note: 'not rotated: the smallest value is first' },
      { args: [[3, 1, 2]], expected: 1, note: 'three items, the drop is in the left half' },
      { args: [[-3, -2, -1, -5, -4]], expected: -5, note: 'negative values' },
      { args: [[1000000, -1000000]], expected: -1000000, note: 'values at both ends of the allowed range' },
    ],
    scale: [
      {
        label: 'n = 100,000 different values, rotated at a random point',
        make: (g) => {
          const sorted = g.increasing(100000, -1000000, 20)
          const cut = g.int(1, sorted.length - 1)
          return [[...sorted.slice(cut), ...sorted.slice(0, cut)]]
        },
      },
      { label: 'n = 100,000 different values, not rotated', make: (g) => [g.increasing(100000, -1000000, 20)] },
    ],
    target: { time: 'O(log n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Scan for the smallest',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'Look at every value and keep the smallest. It works on any array and ignores the order this one still has.',
      },
      {
        name: 'Scan for the drop',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'Walk until a value is smaller than the one before it. That value is the minimum, and if there is no drop the first value is. It can stop early, but the worst case still reads everything.',
      },
      {
        name: 'Binary search against the right end',
        time: 'O(log n)',
        space: 'O(1)',
        idea: 'Compare the middle value with the last value of the range. If the middle is larger, the drop is to its right. Otherwise the minimum is the middle or to its left. Halve until one index is left.',
      },
    ],
    hints: [
      'Compare the middle with the right end. Which half must contain the drop?',
      'When the middle value is smaller than the right end, the middle could itself be the minimum. So which index has to stay inside the range?',
      'Why the right end and not the left? Try both on an array that is not rotated at all.',
    ],
    why: 'The range always contains the minimum. If the middle value is greater than the last value of the range, the values wrap around somewhere after the middle, so the minimum lies strictly to its right. Otherwise the stretch from the middle to the end is in ascending order, so nothing after the middle can be smaller than it, and the minimum is the middle or something before it. Either way the range at least halves, and the one index left at the end holds the minimum.',
    solutions: {
      java: String.raw`class Solution {
    public int findMin(int[] nums) {
        int lo = 0, hi = nums.length - 1;
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (nums[mid] > nums[hi]) {
                lo = mid + 1;   // the values wrap after mid, so the minimum is to its right
            } else {
                hi = mid;       // mid..hi is in order: mid may be the minimum, nothing after it can be
            }
        }
        return nums[lo];
    }
}`,
      js: String.raw`function findMin(nums) {
  let lo = 0, hi = nums.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (nums[mid] > nums[hi]) {
      lo = mid + 1;   // the values wrap after mid, so the minimum is to its right
    } else {
      hi = mid;       // mid..hi is in order: mid may be the minimum, nothing after it can be
    }
  }
  return nums[lo];
}`,
    },
  },

  {
    id: 'lc33',
    title: 'Search in Rotated Sorted Array',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-binary-search',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/search-in-rotated-sorted-array/' }],
    statement: [
      'An array of different integers was sorted in ascending order and then rotated, so it reads like `[4, 5, 6, 7, 0, 1, 2]`: two ascending runs, where every value in the first run is larger than every value in the second. The rotation may also be by zero items.',
      'Given the rotated array `nums` and a number `target`, return the index of `target` in `nums`, or -1 if it is not there.',
      'The goal is O(log n).',
    ],
    examples: [
      { args: [[4, 5, 6, 7, 0, 1, 2], 0], expected: 4 },
      { args: [[4, 5, 6, 7, 0, 1, 2], 3], expected: -1, explain: '3 is not in the array.' },
      { args: [[1], 0], expected: -1 },
    ],
    constraints: [
      '1 <= nums.length <= 100000',
      '-1000000 <= nums[i] <= 1000000',
      'all values in nums are different',
      'nums is an ascending array rotated by some number of items, possibly zero',
      '-1000000 <= target <= 1000000',
    ],
    signature: {
      name: 'search',
      params: [
        { name: 'nums', type: 'int[]' },
        { name: 'target', type: 'int' },
      ],
      returns: 'int',
    },
    tests: [
      { args: [[1], 1], expected: 0, note: 'one item, and it is the target' },
      { args: [[3, 1], 1], expected: 1, note: 'two items, rotated' },
      { args: [[1, 3], 3], expected: 1, note: 'two items, not rotated' },
      { args: [[5, 1, 3], 5], expected: 0, note: 'the target is first and the sorted half is on the right' },
      { args: [[4, 5, 6, 7, 8, 1, 2, 3], 8], expected: 4, note: 'the largest value, just before the drop' },
      { args: [[4, 5, 6, 7, 8, 1, 2, 3], 1], expected: 5, note: 'the smallest value, just after the drop' },
      { args: [[1, 2, 3, 4, 5, 6, 7], 6], expected: 5, note: 'not rotated at all' },
      { args: [[6, 7, 1, 2, 3, 4, 5], 8], expected: -1, note: 'larger than every value' },
      { args: [[-4, -1, 0, 3, -9, -7], -7], expected: 5, note: 'negative values, target at the last index' },
    ],
    scale: [
      {
        label: 'n = 100,000 different values rotated at a random point, target present',
        make: (g) => {
          const sorted = g.increasing(100000, -1000000, 20)
          const cut = g.int(1, sorted.length - 1)
          const nums = [...sorted.slice(cut), ...sorted.slice(0, cut)]
          return [nums, g.pick(nums)]
        },
      },
      {
        label: 'n = 100,000 different even values rotated at a random point, target odd and so absent',
        make: (g) => {
          const sorted = g.increasing(100000, -250000, 5).map((x) => 2 * x)
          const cut = g.int(1, sorted.length - 1)
          return [[...sorted.slice(cut), ...sorted.slice(0, cut)], 2 * g.int(-250000, 0) + 1]
        },
      },
    ],
    target: { time: 'O(log n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Scan every item',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'Compare each value with the target. The order of the array is not used at all.',
      },
      {
        name: 'Find the rotation point first',
        time: 'O(log n), two searches',
        space: 'O(1)',
        idea: 'Binary search for the smallest value, as in Find Minimum in Rotated Sorted Array. That splits the array into two ascending runs. Run an ordinary binary search in the run whose values can include the target.',
      },
      {
        name: 'One search that follows the sorted half',
        time: 'O(log n)',
        space: 'O(1)',
        idea: 'At each middle, find which half is in order by comparing end values. If the target lies between the ends of that half, search there. Otherwise search the other half.',
      },
    ],
    hints: [
      'At any middle point, one half is properly sorted. Is the target inside that sorted half?',
      'Compare `nums[lo]` with `nums[mid]`. If the first is not larger, the left half has no drop. What do you know when it is larger?',
      'Checking whether the target is inside a sorted half takes two comparisons, one against each end of that half.',
    ],
    why: 'A rotated ascending array has at most one drop, so when the range is cut at the middle, at least one of the two halves has no drop and is in plain ascending order. Comparing the end values of a half shows whether it is that one. A sorted half answers the question exactly: the target can only be inside it if it lies between its first and last values. So every step either moves into the sorted half or rules it out completely, and the range halves each time.',
    solutions: {
      java: String.raw`class Solution {
    public int search(int[] nums, int target) {
        int lo = 0, hi = nums.length - 1;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            if (nums[mid] == target) return mid;
            if (nums[lo] <= nums[mid]) {
                // lo..mid has no drop, so its two ends say whether the target is inside
                if (nums[lo] <= target && target < nums[mid]) hi = mid - 1;
                else lo = mid + 1;
            } else {
                // the drop is in lo..mid, so mid..hi is the half in order
                if (nums[mid] < target && target <= nums[hi]) lo = mid + 1;
                else hi = mid - 1;
            }
        }
        return -1;
    }
}`,
      js: String.raw`function search(nums, target) {
  let lo = 0, hi = nums.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (nums[mid] === target) return mid;
    if (nums[lo] <= nums[mid]) {
      // lo..mid has no drop, so its two ends say whether the target is inside
      if (nums[lo] <= target && target < nums[mid]) hi = mid - 1;
      else lo = mid + 1;
    } else {
      // the drop is in lo..mid, so mid..hi is the half in order
      if (nums[mid] < target && target <= nums[hi]) lo = mid + 1;
      else hi = mid - 1;
    }
  }
  return -1;
}`,
    },
  },

  {
    id: 'lc162',
    title: 'Find Peak Element',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-binary-search',
    links: [
      { site: 'LeetCode', url: 'https://leetcode.com/problems/find-peak-element/' },
      { site: 'GeeksforGeeks', url: 'https://www.geeksforgeeks.org/problems/peak-element/1' },
    ],
    statement: [
      'A peak is an item that is strictly greater than both of its neighbours. In the array `nums` no two neighbouring items are equal. Return the index of a peak.',
      'The positions just outside the array count as lower than every value. So the first item only has to beat the second, the last item only has to beat the one before it, and a single item is always a peak.',
      'When there are several peaks, the index of any one of them is accepted. The goal is O(log n), which means finding a peak without reading most of the array.',
    ],
    examples: [
      { args: [[1, 2, 3, 1]], expected: 2, explain: 'The value 3 at index 2 is greater than 2 and 1.' },
      {
        args: [[1, 2, 1, 3, 5, 6, 4]],
        expected: 5,
        explain: 'Index 5 holds 6, which beats 5 and 4. Index 1 is a peak as well, and returning 1 is also accepted.',
      },
    ],
    constraints: ['1 <= nums.length <= 100000', '-2^31 <= nums[i] <= 2^31 - 1', 'nums[i] != nums[i + 1] for every valid i'],
    signature: { name: 'findPeakElement', params: [{ name: 'nums', type: 'int[]' }], returns: 'int' },
    check: (args, actual) => {
      const nums = args[0] as number[]
      if (typeof actual !== 'number' || !Number.isInteger(actual)) return 'Return an index: a whole number.'
      if (actual < 0 || actual >= nums.length) return `Index ${actual} is outside the array. Valid indexes are 0 to ${nums.length - 1}.`
      if (actual > 0 && nums[actual - 1] >= nums[actual]) return `Index ${actual} is not a peak: the item before it is not smaller.`
      if (actual < nums.length - 1 && nums[actual + 1] >= nums[actual]) return `Index ${actual} is not a peak: the item after it is not smaller.`
      return true
    },
    tests: [
      { args: [[7]], expected: 0, note: 'one item is a peak by itself' },
      { args: [[1, 2]], expected: 1, note: 'two items, rising' },
      { args: [[2, 1]], expected: 0, note: 'two items, falling' },
      { args: [[1, 2, 3, 4, 5]], expected: 4, note: 'rising all the way: the last index' },
      { args: [[5, 4, 3, 2, 1]], expected: 0, note: 'falling all the way: the first index' },
      { args: [[1, 3, 2, 4, 1]], expected: 3, note: 'two peaks, at indexes 1 and 3' },
      { args: [[1, 2, 1, 2, 1, 2, 1]], expected: 1, note: 'three peaks in a zigzag' },
      { args: [[-2147483648]], expected: 0, note: 'the lowest int, alone, is still a peak' },
      { args: [[-2147483648, 2147483647, -2147483648]], expected: 1, note: 'values at both int limits' },
    ],
    scale: [
      { label: 'n = 100,000, the numbers 1 to 100,000 in random order', make: (g) => [g.perm(100000)] },
      { label: 'n = 100,000, rising all the way', make: (g) => [g.increasing(100000, -1000000, 20)] },
    ],
    target: { time: 'O(log n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Take the largest value',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'The largest item beats both of its neighbours, so its index is a peak. Simple, but it reads the whole array to answer a question about one spot.',
      },
      {
        name: 'Stop at the first descent',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'Walk right while the next item is larger. The first index whose next item is smaller is a peak, because the walk rose into it. It often stops early, but a rising array still costs a full pass.',
      },
      {
        name: 'Binary search on the slope',
        time: 'O(log n)',
        space: 'O(1)',
        idea: 'Compare the middle item with the one after it. If the array rises there, a peak exists to the right of the middle. If it falls, a peak is the middle or to its left. Halve until one index is left.',
      },
    ],
    hints: [
      'You do not need the highest peak, only some peak. If `nums[mid] < nums[mid + 1]`, must there be a peak somewhere to the right of `mid`? Why?',
      'Walking uphill from any index has to end at a peak, because the outside of the array counts as lower than everything. So always move toward the higher neighbour.',
    ],
    why: 'The range keeps one fact true: the item just before it is lower than its first item, and the item just after it is lower than its last item, with the outside of the array counting as lower than everything. Any range like that holds a peak, because its largest item beats both of its neighbours. Comparing the middle item with the next one shows which half keeps the fact true, so the range halves until the one index left is a peak.',
    solutions: {
      java: String.raw`class Solution {
    public int findPeakElement(int[] nums) {
        int lo = 0, hi = nums.length - 1;
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (nums[mid] < nums[mid + 1]) {
                lo = mid + 1;   // rising at mid: a peak lies to the right of mid
            } else {
                hi = mid;       // falling at mid: mid is a peak, or one lies to its left
            }
        }
        return lo;
    }
}`,
      js: String.raw`function findPeakElement(nums) {
  let lo = 0, hi = nums.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (nums[mid] < nums[mid + 1]) {
      lo = mid + 1;   // rising at mid: a peak lies to the right of mid
    } else {
      hi = mid;       // falling at mid: mid is a peak, or one lies to its left
    }
  }
  return lo;
}`,
    },
  },

  {
    id: 'lc4',
    title: 'Median of Two Sorted Arrays',
    difficulty: 'Hard',
    concept: 'arrays',
    pattern: 'arr-binary-search',
    links: [
      { site: 'LeetCode', url: 'https://leetcode.com/problems/median-of-two-sorted-arrays/' },
      { site: 'GeeksforGeeks', url: 'https://www.geeksforgeeks.org/problems/median-of-2-sorted-arrays-of-different-sizes/1' },
    ],
    statement: [
      'Given two arrays `nums1` and `nums2`, each sorted in ascending order, return the median of all their numbers taken together.',
      'The median is the middle value of the combined sorted list. When the combined count is even there are two middle values and the median is their average, so the answer can end in .5. The function returns a `double`.',
      'One of the arrays may be empty, but not both. Merging the two arrays and reading the middle takes O(m + n) for lengths m and n. The goal is O(log(min(m, n))), which means never building the merged list.',
    ],
    examples: [
      { args: [[1, 3], [2]], expected: 2, explain: 'Together the numbers are [1, 2, 3]. The middle one is 2.' },
      {
        args: [
          [1, 2],
          [3, 4],
        ],
        expected: 2.5,
        explain: 'Together the numbers are [1, 2, 3, 4]. The two middle ones are 2 and 3, and their average is 2.5.',
      },
    ],
    constraints: [
      '0 <= nums1.length <= 100000',
      '0 <= nums2.length <= 100000',
      '1 <= nums1.length + nums2.length',
      '-1000000 <= nums1[i], nums2[i] <= 1000000',
      'both arrays are sorted in ascending order',
    ],
    signature: {
      name: 'findMedianSortedArrays',
      params: [
        { name: 'nums1', type: 'int[]' },
        { name: 'nums2', type: 'int[]' },
      ],
      returns: 'double',
    },
    compare: 'approx',
    tests: [
      { args: [[], [1]], expected: 1, note: 'the first array is empty' },
      { args: [[2], []], expected: 2, note: 'the second array is empty' },
      { args: [[1], [2]], expected: 1.5, note: 'one number each' },
      {
        args: [
          [1, 2, 3, 4],
          [5, 6, 7, 8, 9],
        ],
        expected: 5,
        note: 'every value of the first array is below every value of the second',
      },
      {
        args: [
          [5, 6, 7],
          [1, 2],
        ],
        expected: 5,
        note: 'the second array lies entirely below the first',
      },
      {
        args: [
          [1, 3, 5, 7],
          [2, 4, 6, 8],
        ],
        expected: 4.5,
        note: 'values interleave, even total',
      },
      {
        args: [
          [2, 2, 4, 4],
          [2, 2, 2, 4, 4],
        ],
        expected: 2,
        note: 'repeated values on both sides of the cut',
      },
      { args: [[3], [1, 2, 4, 5, 6]], expected: 3.5, note: 'a single number that lands in the middle of the other array' },
      {
        args: [
          [-1000000, 1000000],
          [-1000000, 1000000],
        ],
        expected: 0,
        note: 'values at both ends of the allowed range',
      },
    ],
    scale: [
      {
        label: 'm = 100,000 and n = 100,000, values mixed together',
        make: (g) => [g.sorted(100000, -1000000, 1000000), g.sorted(100000, -1000000, 1000000)],
      },
      {
        label: 'm = 100,000 and n = 100,000, every value of the first array below the second',
        make: (g) => [g.sorted(100000, -1000000, -1), g.sorted(100000, 1, 1000000)],
      },
      { label: 'm = 5 and n = 100,000', make: (g) => [g.sorted(5, -1000000, 1000000), g.sorted(100000, -1000000, 1000000)] },
    ],
    target: { time: 'O(log(min(m, n)))', space: 'O(1)' },
    ladder: [
      {
        name: 'Merge into a new array',
        time: 'O(m + n)',
        space: 'O(m + n)',
        idea: 'Merge the two arrays with two pointers, as merge sort does, and read the middle of the result.',
      },
      {
        name: 'Walk to the middle without storing',
        time: 'O(m + n)',
        space: 'O(1)',
        idea: 'Run the same two-pointer walk but only count steps, remembering the last two values passed. Stop at the middle. The memory is gone, the time is not.',
      },
      {
        name: 'Binary search on the cut',
        time: 'O(log(min(m, n)))',
        space: 'O(1)',
        idea: 'Cut the shorter array at some index. The cut in the other array is then forced, because the left side must hold half of all the numbers. Binary search for the cut where everything on the left is at most everything on the right.',
      },
    ],
    hints: [
      'Binary search on a cut in the shorter array. What must be true of the four numbers around the two cuts?',
      'The left side must hold `(m + n + 1) / 2` numbers. If `i` of them come from the shorter array, how many come from the other one? Treat a missing neighbour at either end as minus or plus infinity.',
      'If the number just left of the first cut is bigger than the number just right of the second cut, the first cut is too far right. Which way does it have to move?',
    ],
    why: 'The median depends only on one split of all the numbers into a left part and a right part of fixed sizes, with every left value at most every right value. Taking the first i numbers of the shorter array for the left part fixes how many the other array gives, and because both arrays are sorted, only the numbers next to the two cuts need comparing. Moving the cut in the shorter array to the right raises its left neighbour and lowers the right neighbour in the other array, so being too far right is a one-way condition and binary search finds the valid cut.',
    solutions: {
      java: String.raw`class Solution {
    public double findMedianSortedArrays(int[] nums1, int[] nums2) {
        if (nums1.length > nums2.length) return findMedianSortedArrays(nums2, nums1);   // search the shorter array
        int m = nums1.length, n = nums2.length;
        int half = (m + n + 1) / 2;          // how many numbers the left part holds
        int lo = 0, hi = m;
        while (lo <= hi) {
            int i = lo + (hi - lo) / 2;      // the left part takes the first i numbers of nums1
            int j = half - i;                // and the first j numbers of nums2
            int left1 = i == 0 ? Integer.MIN_VALUE : nums1[i - 1];
            int right1 = i == m ? Integer.MAX_VALUE : nums1[i];
            int left2 = j == 0 ? Integer.MIN_VALUE : nums2[j - 1];
            int right2 = j == n ? Integer.MAX_VALUE : nums2[j];
            if (left1 > right2) {
                hi = i - 1;                  // too many taken from nums1
            } else if (left2 > right1) {
                lo = i + 1;                  // too few taken from nums1
            } else {
                // every left value <= every right value: the median sits at the cut
                int maxLeft = Math.max(left1, left2);
                if ((m + n) % 2 == 1) return maxLeft;
                return (maxLeft + Math.min(right1, right2)) / 2.0;
            }
        }
        throw new IllegalArgumentException("the arrays are not sorted");
    }
}`,
      js: String.raw`function findMedianSortedArrays(nums1, nums2) {
  if (nums1.length > nums2.length) return findMedianSortedArrays(nums2, nums1);   // search the shorter array
  const m = nums1.length, n = nums2.length;
  const half = (m + n + 1) >> 1;         // how many numbers the left part holds
  let lo = 0, hi = m;
  while (lo <= hi) {
    const i = (lo + hi) >> 1;            // the left part takes the first i numbers of nums1
    const j = half - i;                  // and the first j numbers of nums2
    const left1 = i === 0 ? -Infinity : nums1[i - 1];
    const right1 = i === m ? Infinity : nums1[i];
    const left2 = j === 0 ? -Infinity : nums2[j - 1];
    const right2 = j === n ? Infinity : nums2[j];
    if (left1 > right2) {
      hi = i - 1;                        // too many taken from nums1
    } else if (left2 > right1) {
      lo = i + 1;                        // too few taken from nums1
    } else {
      // every left value <= every right value: the median sits at the cut
      const maxLeft = Math.max(left1, left2);
      if ((m + n) % 2 === 1) return maxLeft;
      return (maxLeft + Math.min(right1, right2)) / 2;
    }
  }
  throw new Error('the arrays are not sorted');
}`,
    },
  },

  {
    id: 'lc875',
    title: 'Koko Eating Bananas',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-answer-search',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/koko-eating-bananas/' }],
    statement: [
      'Koko has several piles of bananas, and pile `i` holds `piles[i]` of them. The guards are away for `h` hours.',
      'She picks one eating speed of `k` bananas an hour and keeps to it. Each hour she chooses one pile and eats `k` bananas from it. If the pile holds fewer than `k`, she eats what is there and does not start another pile until the next hour.',
      'Return the smallest whole number `k` that lets her finish every pile within `h` hours. There are never more piles than hours, so some speed always works.',
    ],
    examples: [
      {
        args: [[3, 6, 7, 11], 8],
        expected: 4,
        explain: 'At 4 an hour the piles take 1, 2, 2 and 3 hours, which is 8. At 3 an hour they take 1, 2, 3 and 4 hours, which is 10.',
      },
      {
        args: [[30, 11, 23, 4, 20], 5],
        expected: 30,
        explain: 'Five piles in five hours leaves one hour for each pile, so the speed must cover the largest pile.',
      },
      {
        args: [[30, 11, 23, 4, 20], 6],
        expected: 23,
        explain: 'The spare hour lets the pile of 30 take two hours. The pile of 23 then sets the speed.',
      },
    ],
    constraints: ['1 <= piles.length <= 10000', 'piles.length <= h <= 1000000000', '1 <= piles[i] <= 1000000000'],
    signature: {
      name: 'minEatingSpeed',
      params: [
        { name: 'piles', type: 'int[]' },
        { name: 'h', type: 'int' },
      ],
      returns: 'int',
    },
    tests: [
      { args: [[5], 5], expected: 1, note: 'one pile and enough hours to eat one banana an hour' },
      { args: [[5], 1], expected: 5, note: 'one pile, one hour: the speed is the whole pile' },
      { args: [[1, 1, 1, 1], 4], expected: 1, note: 'piles of one banana' },
      { args: [[3, 9, 6], 3], expected: 9, note: 'as many hours as piles: the largest pile sets the speed' },
      { args: [[10, 10], 5], expected: 5, note: 'five hours for two equal piles: one hour goes unused' },
      { args: [[2, 2, 2, 100], 6], expected: 34, note: 'one large pile among small ones' },
      { args: [[3, 6, 7, 11], 27], expected: 1, note: 'as many hours as bananas' },
      { args: [[1000000000], 999999999], expected: 2, note: 'the largest pile allowed, one hour short of speed 1' },
      {
        args: [[900000000, 900000000, 900000000], 1000000000],
        expected: 3,
        note: 'at speed 1 the hours add up to 2,700,000,000, past the int range',
      },
    ],
    scale: [
      {
        label: 'n = 10,000 piles of up to 1,000,000,000 bananas, h = 20,000',
        make: (g) => [g.ints(10000, 1, 1000000000), 20000],
      },
      {
        label: 'n = 10,000 piles of up to 1,000,000,000 bananas, h = 10,000, so the largest pile sets the speed',
        make: (g) => [g.ints(10000, 1, 1000000000), 10000],
      },
    ],
    target: { time: 'O(n log m)', space: 'O(1)' },
    ladder: [
      {
        name: 'Try every speed from 1',
        time: 'O(n * m) for a largest pile of m',
        space: 'O(1)',
        idea: 'Test speed 1, then 2, then 3, adding up the hours each time, and stop at the first speed that fits. With piles of up to a billion bananas that can be a billion rounds.',
      },
      {
        name: 'Binary search on the speed',
        time: 'O(n log m)',
        space: 'O(1)',
        idea: 'A speed that is fast enough stays fast enough when raised, so the speeds form a block of failures followed by a block of successes. Binary search between 1 and the largest pile for the first success, testing each guess with one pass over the piles.',
      },
    ],
    hints: [
      'If speed k is fast enough, is speed k + 1 fast enough too? What does that say about the list of all speeds from 1 up to the largest pile?',
      'For one fixed speed, a pile takes its size divided by the speed, rounded up. How do you round up using only whole-number division?',
      'At speed 1 the hours equal the number of bananas, which can be far more than 2^31 - 1. Add them up in a long.',
    ],
    why: 'Eating faster never takes more hours, so once a speed finishes in time, every higher speed does too. The speeds from 1 to the largest pile are therefore a row of failures followed by a row of successes, and binary search finds the first success after about 30 guesses instead of up to a billion. The largest pile is a safe upper end: at that speed every pile takes one hour, and there are at least as many hours as piles.',
    solutions: {
      java: String.raw`class Solution {
    public int minEatingSpeed(int[] piles, int h) {
        int lo = 1, hi = 1;
        for (int pile : piles) hi = Math.max(hi, pile);   // at this speed every pile takes one hour
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (hoursAt(piles, mid) <= h) {
                hi = mid;        // fast enough, so the answer is mid or lower
            } else {
                lo = mid + 1;    // too slow, and so is every lower speed
            }
        }
        return lo;
    }

    private long hoursAt(int[] piles, int speed) {
        long hours = 0;                                           // long: at low speeds the total passes the int range
        for (int pile : piles) hours += (pile - 1) / speed + 1;   // pile / speed, rounded up
        return hours;
    }
}`,
      js: String.raw`function minEatingSpeed(piles, h) {
  const hoursAt = (speed) => {
    let hours = 0;
    for (const pile of piles) hours += Math.ceil(pile / speed);
    return hours;
  };
  let lo = 1, hi = 1;
  for (const pile of piles) hi = Math.max(hi, pile);   // at this speed every pile takes one hour
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (hoursAt(mid) <= h) {
      hi = mid;        // fast enough, so the answer is mid or lower
    } else {
      lo = mid + 1;    // too slow, and so is every lower speed
    }
  }
  return lo;
}`,
    },
    slow: String.raw`function minEatingSpeed(piles, h) {
  for (let speed = 1; ; speed++) {
    let hours = 0;
    for (const pile of piles) hours += Math.ceil(pile / speed);
    if (hours <= h) return speed;
  }
}`,
  },

  {
    id: 'lc1011',
    title: 'Capacity To Ship Packages Within D Days',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-answer-search',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/capacity-to-ship-packages-within-d-days/' }],
    statement: [
      'Packages on a conveyor belt must all be shipped within `days` days. Package `i` weighs `weights[i]`.',
      'One ship sails each day. It is loaded with packages in the order they sit on the belt, and it leaves when the next package would take its load past its capacity. The order cannot be changed and a package cannot be split.',
      'Return the smallest capacity that gets every package shipped within `days` days.',
    ],
    examples: [
      {
        args: [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5],
        expected: 15,
        explain: 'With capacity 15 the five days carry [1, 2, 3, 4, 5], [6, 7], [8], [9] and [10]. With 14 the first day stops after 4, and six days are needed.',
      },
      { args: [[3, 2, 2, 4, 1, 4], 3], expected: 6, explain: 'The days carry [3, 2], [2, 4] and [1, 4]. Capacity 5 would need four days.' },
      {
        args: [[1, 2, 3, 1, 1], 4],
        expected: 3,
        explain: 'The package of weight 3 has to fit, and with capacity 3 the days carry [1, 2], [3] and [1, 1].',
      },
    ],
    constraints: ['1 <= days <= weights.length <= 50000', '1 <= weights[i] <= 500'],
    signature: {
      name: 'shipWithinDays',
      params: [
        { name: 'weights', type: 'int[]' },
        { name: 'days', type: 'int' },
      ],
      returns: 'int',
    },
    tests: [
      { args: [[7], 1], expected: 7, note: 'one package, one day' },
      { args: [[5, 5, 5, 5], 4], expected: 5, note: 'one package a day: the heaviest package sets the capacity' },
      { args: [[5, 5, 5, 5], 1], expected: 20, note: 'one day: the capacity is the total weight' },
      { args: [[10, 1, 1, 1, 1], 2], expected: 10, note: 'a heavy package at the front' },
      { args: [[1, 1, 1, 1, 10], 2], expected: 10, note: 'a heavy package at the back' },
      { args: [[2, 2, 2, 2, 2, 2], 4], expected: 4, note: 'capacity 3 carries no more than capacity 2 does' },
      { args: [[3, 3, 3, 3, 3, 3, 3], 3], expected: 9, note: 'the packages cannot be shared out evenly' },
      { args: [[500, 500, 500], 2], expected: 1000, note: 'the heaviest packages allowed' },
      { args: [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 10], expected: 10, note: 'as many days as packages' },
    ],
    scale: [
      { label: 'n = 50,000 packages of weight up to 500, 5 days', make: (g) => [g.ints(50000, 1, 500), 5] },
      { label: 'n = 50,000 packages of weight up to 500, 1,000 days', make: (g) => [g.ints(50000, 1, 500), 1000] },
    ],
    target: { time: 'O(n log s)', space: 'O(1)' },
    ladder: [
      {
        name: 'Try every capacity upward',
        time: 'O(n * s) for a total weight of s',
        space: 'O(1)',
        idea: 'Start at the heaviest package and raise the capacity one unit at a time. For each value, load the days in order and count them. Stop at the first capacity that fits.',
      },
      {
        name: 'Binary search on the capacity',
        time: 'O(n log s)',
        space: 'O(1)',
        idea: 'A larger ship never needs more days, so the capacities form a block of failures followed by a block of successes. Binary search between the heaviest package and the total weight, testing each guess with one loading pass.',
      },
    ],
    hints: [
      'What is the smallest capacity that could possibly work, and what capacity is certain to work? The answer lies between the two.',
      'For one fixed capacity, count the days: keep adding packages to the current day, and start a new day when the next package does not fit.',
      'If capacity c is enough, so is c + 1. What kind of search does that allow over the range of capacities?',
    ],
    why: 'For a fixed capacity, filling each day as far as it goes uses the fewest days, because holding a package back can never save a day later. A larger capacity never needs more days, so there is one threshold: every capacity below it fails and every capacity from it upward works. Binary search finds that threshold between the heaviest package, which must fit on its own, and the total weight, which ships everything in one day.',
    solutions: {
      java: String.raw`class Solution {
    public int shipWithinDays(int[] weights, int days) {
        int lo = 0, hi = 0;
        for (int w : weights) {
            lo = Math.max(lo, w);   // the ship must carry the heaviest package
            hi += w;                // carrying everything in one day always works
        }
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (daysNeeded(weights, mid) <= days) {
                hi = mid;           // enough, so the answer is mid or lower
            } else {
                lo = mid + 1;       // too small, and so is every lower capacity
            }
        }
        return lo;
    }

    // Fill each day as far as it goes. A package that does not fit starts the next day.
    private int daysNeeded(int[] weights, int capacity) {
        int used = 1, load = 0;
        for (int w : weights) {
            if (load + w > capacity) {
                used++;
                load = 0;
            }
            load += w;
        }
        return used;
    }
}`,
      js: String.raw`function shipWithinDays(weights, days) {
  // Fill each day as far as it goes. A package that does not fit starts the next day.
  const daysNeeded = (capacity) => {
    let used = 1, load = 0;
    for (const w of weights) {
      if (load + w > capacity) {
        used++;
        load = 0;
      }
      load += w;
    }
    return used;
  };
  let lo = 0, hi = 0;
  for (const w of weights) {
    lo = Math.max(lo, w);   // the ship must carry the heaviest package
    hi += w;                // carrying everything in one day always works
  }
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (daysNeeded(mid) <= days) {
      hi = mid;             // enough, so the answer is mid or lower
    } else {
      lo = mid + 1;         // too small, and so is every lower capacity
    }
  }
  return lo;
}`,
    },
    slow: String.raw`function shipWithinDays(weights, days) {
  let capacity = 0;
  for (const w of weights) capacity = Math.max(capacity, w);
  for (; ; capacity++) {
    let used = 1, load = 0;
    for (const w of weights) {
      if (load + w > capacity) {
        used++;
        load = 0;
      }
      load += w;
    }
    if (used <= days) return capacity;
  }
}`,
  },

  {
    id: 'lc410',
    title: 'Split Array Largest Sum',
    difficulty: 'Hard',
    concept: 'arrays',
    pattern: 'arr-answer-search',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/split-array-largest-sum/' }],
    statement: [
      'Cut the array `nums` into exactly `k` parts. A part is a run of neighbouring items and cannot be empty, and every item belongs to exactly one part, so the parts are sliced off the array in order.',
      'Each way of cutting has a part with the largest sum. Return the smallest value that this largest sum can have.',
      'The numbers in `nums` are never negative.',
    ],
    examples: [
      {
        args: [[7, 2, 5, 10, 8], 2],
        expected: 18,
        explain: 'Cutting into [7, 2, 5] and [10, 8] gives sums 14 and 18. Every other cut leaves a part that sums to more than 18.',
      },
      { args: [[1, 2, 3, 4, 5], 2], expected: 9, explain: 'Cutting into [1, 2, 3] and [4, 5] gives sums 6 and 9.' },
      { args: [[1, 4, 4], 3], expected: 4, explain: 'Each item is its own part.' },
    ],
    constraints: ['1 <= nums.length <= 100000', '0 <= nums[i] <= 10000', '1 <= k <= min(50, nums.length)'],
    signature: {
      name: 'splitArray',
      params: [
        { name: 'nums', type: 'int[]' },
        { name: 'k', type: 'int' },
      ],
      returns: 'int',
    },
    tests: [
      { args: [[5], 1], expected: 5, note: 'one item, one part' },
      { args: [[3, 1, 2], 1], expected: 6, note: 'one part: the answer is the whole sum' },
      { args: [[3, 1, 2], 3], expected: 3, note: 'one item per part: the answer is the largest item' },
      { args: [[0, 0, 0, 0], 2], expected: 0, note: 'all zeros' },
      { args: [[10, 1, 1, 1, 1, 1], 2], expected: 10, note: 'a large item at the front' },
      { args: [[1, 1, 1, 1, 1, 10], 2], expected: 10, note: 'a large item at the back' },
      { args: [[4, 1, 1], 3], expected: 4, note: 'two parts already reach the answer, and the third cut does not change it' },
      { args: [[1, 2, 3, 4, 5, 6, 7, 8, 9], 3], expected: 17, note: 'the parts end up with different numbers of items' },
      { args: [[10000, 10000, 10000, 10000], 2], expected: 20000, note: 'the largest values allowed' },
    ],
    scale: [
      { label: 'n = 100,000 values up to 10,000, k = 50', make: (g) => [g.ints(100000, 0, 10000), 50] },
      { label: 'n = 100,000 values up to 10,000, k = 2', make: (g) => [g.ints(100000, 0, 10000), 2] },
    ],
    target: { time: 'O(n log s)', space: 'O(1)' },
    ladder: [
      {
        name: 'Dynamic programming over prefixes',
        time: 'O(k * n^2)',
        space: 'O(k * n)',
        idea: 'Let best[j][i] be the answer for the first i items cut into j parts. To fill a cell, try every position for the last cut and take the larger of the last part and the best for what is left of it. Correct, but quadratic in n.',
      },
      {
        name: 'Test every limit upward',
        time: 'O(n * s) for a total of s',
        space: 'O(1)',
        idea: 'Turn the question around: given a limit, can the array be cut into at most k parts with no part above it? One greedy pass answers that. Try the limits one by one from the largest item upward and stop at the first that works.',
      },
      {
        name: 'Binary search on the limit',
        time: 'O(n log s)',
        space: 'O(1)',
        idea: 'A limit that works still works when raised, so binary search the limits between the largest item and the total, with the same greedy pass as the test.',
      },
    ],
    hints: [
      'Turn the question around. If someone hands you a limit, how do you check whether the array can be cut into at most `k` parts with no part summing to more than it?',
      'For that check, keep adding items to the current part and start a new part only when the next item would break the limit. Why does that give the fewest parts?',
      'The check allows fewer than `k` parts, but the problem asks for exactly `k`. Why does that make no difference here?',
    ],
    why: 'For a given limit, the greedy pass that closes a part only when the next item would break the limit uses the fewest parts, since closing a part earlier can never help. Using fewer than k parts is fine, because a part with more than one item can be cut again without raising any sum, and k is never more than the number of items. A limit that works keeps working when raised, so the limits form failures followed by successes, and binary search between the largest item and the total finds the first success.',
    solutions: {
      java: String.raw`class Solution {
    public int splitArray(int[] nums, int k) {
        int lo = 0, hi = 0;
        for (int x : nums) {
            lo = Math.max(lo, x);   // some part has to hold the largest item
            hi += x;                // one part holding everything
        }
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (partsNeeded(nums, mid) <= k) {
                hi = mid;           // every part can stay within mid, so try lower
            } else {
                lo = mid + 1;       // mid forces more than k parts, and so does every lower limit
            }
        }
        return lo;
    }

    // Fewest parts when no part may sum to more than limit: close a part only when the next item would break it.
    private int partsNeeded(int[] nums, int limit) {
        int parts = 1, sum = 0;
        for (int x : nums) {
            if (sum + x > limit) {
                parts++;
                sum = 0;
            }
            sum += x;
        }
        return parts;
    }
}`,
      js: String.raw`function splitArray(nums, k) {
  // Fewest parts when no part may sum to more than limit: close a part only when the next item would break it.
  const partsNeeded = (limit) => {
    let parts = 1, sum = 0;
    for (const x of nums) {
      if (sum + x > limit) {
        parts++;
        sum = 0;
      }
      sum += x;
    }
    return parts;
  };
  let lo = 0, hi = 0;
  for (const x of nums) {
    lo = Math.max(lo, x);   // some part has to hold the largest item
    hi += x;                // one part holding everything
  }
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (partsNeeded(mid) <= k) {
      hi = mid;             // every part can stay within mid, so try lower
    } else {
      lo = mid + 1;         // mid forces more than k parts, and so does every lower limit
    }
  }
  return lo;
}`,
    },
    slow: String.raw`function splitArray(nums, k) {
  let limit = 0;
  for (const x of nums) limit = Math.max(limit, x);
  for (; ; limit++) {
    let parts = 1, sum = 0;
    for (const x of nums) {
      if (sum + x > limit) {
        parts++;
        sum = 0;
      }
      sum += x;
    }
    if (parts <= k) return limit;
  }
}`,
  },

  {
    id: 'lc88',
    title: 'Merge Sorted Array',
    difficulty: 'Easy',
    concept: 'arrays',
    pattern: 'arr-merge',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/merge-sorted-array/' }],
    statement: [
      'Two arrays are sorted in ascending order. `nums1` has room for both: its first `m` cells hold its own numbers, and its last `n` cells are spare and hold 0. `nums2` holds `n` numbers.',
      'Merge the two into one sorted array, stored in `nums1`. The function returns nothing; the judge reads `nums1` after the call.',
      'The goal is a single pass, O(m + n), with no second array.',
    ],
    examples: [
      {
        args: [[1, 2, 3, 0, 0, 0], 3, [2, 5, 6], 3],
        expected: [1, 2, 2, 3, 5, 6],
        explain: 'The numbers 1, 2, 3 of nums1 and 2, 5, 6 of nums2 are merged. The three zeros were only spare cells.',
      },
      { args: [[1], 1, [], 0], expected: [1], explain: 'nums2 is empty, so nums1 stays as it is.' },
      { args: [[0], 0, [1], 1], expected: [1], explain: 'nums1 has no numbers of its own. Its one cell is spare and receives the 1.' },
    ],
    constraints: [
      'nums1.length == m + n',
      'nums2.length == n',
      '0 <= m, n <= 100000',
      '1 <= m + n <= 200000',
      '-1000000000 <= nums1[i], nums2[j] <= 1000000000',
    ],
    signature: {
      name: 'merge',
      params: [
        { name: 'nums1', type: 'int[]' },
        { name: 'm', type: 'int' },
        { name: 'nums2', type: 'int[]' },
        { name: 'n', type: 'int' },
      ],
      returns: 'void',
    },
    answer: { from: 'arg', index: 0 },
    tests: [
      { args: [[2, 0], 1, [1], 1], expected: [1, 2], note: 'the only number of nums1 has to move back' },
      { args: [[4, 5, 6, 0, 0, 0], 3, [1, 2, 3], 3], expected: [1, 2, 3, 4, 5, 6], note: 'all of nums2 goes in front' },
      { args: [[1, 2, 3, 0, 0, 0], 3, [4, 5, 6], 3], expected: [1, 2, 3, 4, 5, 6], note: 'all of nums2 goes behind' },
      { args: [[1, 1, 1, 0, 0], 3, [1, 1], 2], expected: [1, 1, 1, 1, 1], note: 'all equal' },
      {
        args: [[-5, -2, 0, 0, 0, 0], 3, [-3, 0, 4], 3],
        expected: [-5, -3, -2, 0, 0, 4],
        note: 'negatives, and a real 0 next to the spare cells',
      },
      { args: [[0, 0, 0], 0, [1, 2, 3], 3], expected: [1, 2, 3], note: 'm is 0: nums1 is all spare cells' },
      { args: [[1, 2, 3], 3, [], 0], expected: [1, 2, 3], note: 'n is 0: nothing to merge' },
      { args: [[1, 3, 5, 7, 0, 0], 4, [2, 6], 2], expected: [1, 2, 3, 5, 6, 7], note: 'interleaved, different lengths' },
      {
        args: [[-1000000000, 1000000000, 0, 0], 2, [-1000000000, 1000000000], 2],
        expected: [-1000000000, -1000000000, 1000000000, 1000000000],
        note: 'values at both ends of the allowed range',
      },
    ],
    // The target needs a few milliseconds here, so a 500 ms limit is still far above it,
    // and it rejects the one-at-a-time insertion in Java as clearly as in JavaScript.
    scale: [
      {
        label: 'm = 100,000 and n = 100,000, values mixed together',
        limitMs: 500,
        make: (g) => {
          const own = g.sorted(100000, -1000000000, 1000000000)
          const spare = new Array<number>(100000).fill(0)
          return [[...own, ...spare], 100000, g.sorted(100000, -1000000000, 1000000000), 100000]
        },
      },
      {
        label: 'm = 100,000 and n = 100,000, every number of nums2 below every number of nums1',
        limitMs: 500,
        make: (g) => {
          const own = g.sorted(100000, 1, 1000000000)
          const spare = new Array<number>(100000).fill(0)
          return [[...own, ...spare], 100000, g.sorted(100000, -1000000000, 0), 100000]
        },
      },
    ],
    target: { time: 'O(m + n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Insert one number at a time',
        time: 'O(m * n)',
        space: 'O(1)',
        idea: 'Take each number of nums2 and slide the larger numbers of nums1 one cell to the right to make room for it, as insertion sort does. Every insertion can move the whole of nums1.',
      },
      {
        name: 'Copy across, then sort',
        time: 'O((m + n) log(m + n))',
        space: 'O(1) extra, plus whatever the sort uses',
        idea: 'Copy nums2 into the spare cells and sort the whole array. Short to write, but it throws away the fact that both halves are already sorted.',
      },
      {
        name: 'Merge from the back',
        time: 'O(m + n)',
        space: 'O(1)',
        idea: 'Fill nums1 from its last cell backwards, each time writing the larger of the two numbers not yet placed. The spare cells are at the back, so nothing is overwritten before it has been read.',
      },
    ],
    hints: [
      'Merging from the front would overwrite numbers of `nums1` that you have not read yet. Where in `nums1` is there free room to write into?',
      'The largest number of all is the last number of one of the two arrays. Where does it belong in the merged array?',
      'When `nums2` runs out, the numbers left in `nums1` are already where they belong. What happens when `nums1` runs out first?',
    ],
    why: 'The largest number not yet placed is always the last unplaced number of one of the two arrays, so the merged array can be written from its last cell backwards. The write position stays ahead of the read position in nums1 by the count of numbers still waiting in nums2, so a number of nums1 is never overwritten before it has been moved. When nums2 is used up, whatever remains of nums1 is already in its final place.',
    solutions: {
      java: String.raw`class Solution {
    public void merge(int[] nums1, int m, int[] nums2, int n) {
        int i = m - 1, j = n - 1;   // the last number not yet placed in each array
        for (int write = m + n - 1; j >= 0; write--) {
            if (i >= 0 && nums1[i] > nums2[j]) {
                nums1[write] = nums1[i--];   // the larger of the two goes to the back
            } else {
                nums1[write] = nums2[j--];
            }
        }
        // Once nums2 is used up, what remains of nums1 is already in place.
    }
}`,
      js: String.raw`function merge(nums1, m, nums2, n) {
  let i = m - 1, j = n - 1;   // the last number not yet placed in each array
  for (let write = m + n - 1; j >= 0; write--) {
    if (i >= 0 && nums1[i] > nums2[j]) {
      nums1[write] = nums1[i--];   // the larger of the two goes to the back
    } else {
      nums1[write] = nums2[j--];
    }
  }
  // Once nums2 is used up, what remains of nums1 is already in place.
}`,
    },
    slow: String.raw`function merge(nums1, m, nums2, n) {
  for (let j = 0; j < n; j++) {
    let i = m + j - 1;
    while (i >= 0 && nums1[i] > nums2[j]) {
      nums1[i + 1] = nums1[i];
      i--;
    }
    nums1[i + 1] = nums2[j];
  }
}`,
  },

  {
    id: 'gfg-merge-k-sorted-arrays',
    title: 'Merge k Sorted Arrays',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-merge',
    links: [{ site: 'GeeksforGeeks', url: 'https://www.geeksforgeeks.org/problems/merge-k-sorted-arrays/1' }],
    statement: [
      '`arrays` holds `k` arrays, each already sorted in ascending order. Merge all of them into one sorted array and return it.',
      'The arrays can have different lengths, and some may be empty. Equal numbers are all kept, so the result holds exactly as many numbers as the input does in total.',
      'Appending everything and calling a library sort ignores the order the arrays already have. The goal is O(N log k) for N numbers in total, using arrays only.',
    ],
    examples: [
      {
        args: [
          [
            [1, 4, 7],
            [2, 5, 8],
            [3, 6, 9],
          ],
        ],
        expected: [1, 2, 3, 4, 5, 6, 7, 8, 9],
      },
      { args: [[[1, 3], [], [2, 2, 6, 10]]], expected: [1, 2, 2, 3, 6, 10], explain: 'An empty array adds nothing. Both copies of 2 are kept.' },
    ],
    constraints: [
      '1 <= arrays.length <= 40000',
      '0 <= arrays[i].length',
      'the arrays hold at most 200000 numbers in total',
      '-1000000000 <= arrays[i][j] <= 1000000000',
      'every arrays[i] is sorted in ascending order',
    ],
    signature: { name: 'mergeKArrays', params: [{ name: 'arrays', type: 'int[][]' }], returns: 'int[]' },
    tests: [
      { args: [[[]]], expected: [], note: 'one array, and it is empty' },
      { args: [[[5]]], expected: [5], note: 'one array with one number: nothing to merge' },
      { args: [[[], [], []]], expected: [], note: 'every array is empty' },
      {
        args: [
          [
            [4, 5, 6],
            [1, 2, 3],
          ],
        ],
        expected: [1, 2, 3, 4, 5, 6],
        note: 'the second array lies entirely below the first',
      },
      { args: [[[2, 2], [2], [2, 2, 2]]], expected: [2, 2, 2, 2, 2, 2], note: 'all equal' },
      { args: [[[5], [4], [3], [2], [1]]], expected: [1, 2, 3, 4, 5], note: 'an odd number of arrays, one number each' },
      {
        args: [[[-5, 0, 5], [-10, 10], [], [-1, 1]]],
        expected: [-10, -5, -1, 0, 1, 5, 10],
        note: 'negatives, and an empty array in the middle',
      },
      {
        args: [[[1, 10, 20], [2], [3, 4, 5, 6, 7, 8, 9]]],
        expected: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20],
        note: 'very different lengths',
      },
      {
        args: [[[-1000000000, 1000000000], [-1000000000], [1000000000]]],
        expected: [-1000000000, -1000000000, 1000000000, 1000000000],
        note: 'values at both ends of the allowed range',
      },
    ],
    // Many short arrays: merging in pairs costs the same as for a few long ones,
    // while merging one at a time copies the growing result k times.
    scale: [
      {
        label: 'k = 40,000 arrays of 0 to 9 numbers each, about 180,000 numbers in total',
        make: (g) => {
          const arrays: number[][] = []
          for (let r = 0; r < 40000; r++) arrays.push(g.sorted(g.int(0, 9), -1000000000, 1000000000))
          return [arrays]
        },
      },
      {
        label: 'k = 20,000 arrays of 10 numbers each',
        make: (g) => {
          const arrays: number[][] = []
          for (let r = 0; r < 20000; r++) arrays.push(g.sorted(10, -1000000000, 1000000000))
          return [arrays]
        },
      },
    ],
    target: { time: 'O(N log k)', space: 'O(N)' },
    ladder: [
      {
        name: 'Append everything, then sort',
        time: 'O(N log N) for N numbers in total',
        space: 'O(N)',
        idea: 'Copy every number into one array and sort it. It works, but it does not use the order the arrays already have.',
      },
      {
        name: 'Merge one array at a time',
        time: 'O(N * k)',
        space: 'O(N)',
        idea: 'Keep a result and merge the next array into it with two pointers. The result keeps growing, so the numbers from the first arrays are copied again on every one of the k merges.',
      },
      {
        name: 'Merge in pairs',
        time: 'O(N log k)',
        space: 'O(N)',
        idea: 'Split the list of arrays in half, merge each half into one array the same way, then merge the two results. The merged arrays double in size at each level, so every number is copied about log k times.',
      },
    ],
    hints: [
      'You already know how to merge two sorted arrays in one pass. The only question is in which order to pair the arrays up.',
      'Merging every array into one growing result copies its early numbers again and again. How often is a number copied if arrays of similar size are always merged with each other?',
      'Think of merge sort. Here the leaves are whole arrays that are already sorted.',
    ],
    why: 'Merging two sorted arrays gives a sorted array, so any order of pairwise merges ends with the right answer, and only the cost differs. Splitting the k arrays in half again and again gives about log k levels, and at each level every number is copied once, into the merge that contains it. That is N log k copies in total, where merging one array at a time into a growing result copies the earliest numbers k times.',
    solutions: {
      java: String.raw`class Solution {
    public int[] mergeKArrays(int[][] arrays) {
        return mergeRange(arrays, 0, arrays.length - 1);
    }

    // Merges arrays[lo..hi] into one sorted array.
    private int[] mergeRange(int[][] arrays, int lo, int hi) {
        if (lo == hi) return arrays[lo];
        int mid = lo + (hi - lo) / 2;
        int[] left = mergeRange(arrays, lo, mid);        // each half is merged on its own first,
        int[] right = mergeRange(arrays, mid + 1, hi);   // so the two results are of similar size
        return mergeTwo(left, right);
    }

    private int[] mergeTwo(int[] a, int[] b) {
        int[] out = new int[a.length + b.length];
        int i = 0, j = 0, w = 0;
        while (i < a.length && j < b.length) out[w++] = a[i] <= b[j] ? a[i++] : b[j++];   // the smaller front number goes next
        while (i < a.length) out[w++] = a[i++];
        while (j < b.length) out[w++] = b[j++];
        return out;
    }
}`,
      js: String.raw`function mergeKArrays(arrays) {
  const mergeTwo = (a, b) => {
    const out = new Array(a.length + b.length);
    let i = 0, j = 0, w = 0;
    while (i < a.length && j < b.length) out[w++] = a[i] <= b[j] ? a[i++] : b[j++];   // the smaller front number goes next
    while (i < a.length) out[w++] = a[i++];
    while (j < b.length) out[w++] = b[j++];
    return out;
  };
  // Merges arrays[lo..hi] into one sorted array.
  const mergeRange = (lo, hi) => {
    if (lo === hi) return arrays[lo];
    const mid = (lo + hi) >> 1;
    const left = mergeRange(lo, mid);        // each half is merged on its own first,
    const right = mergeRange(mid + 1, hi);   // so the two results are of similar size
    return mergeTwo(left, right);
  };
  return mergeRange(0, arrays.length - 1);
}`,
    },
    slow: String.raw`function mergeKArrays(arrays) {
  let result = [];
  for (const next of arrays) {
    const out = new Array(result.length + next.length);
    let i = 0, j = 0, w = 0;
    while (i < result.length && j < next.length) out[w++] = result[i] <= next[j] ? result[i++] : next[j++];
    while (i < result.length) out[w++] = result[i++];
    while (j < next.length) out[w++] = next[j++];
    result = out;
  }
  return result;
}`,
  },

  {
    id: 'lc912',
    title: 'Sort an Array',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-merge',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/sort-an-array/' }],
    statement: [
      'Sort the array `nums` into ascending order and return it.',
      'Write the sort yourself. A library sort such as `Arrays.sort` in Java or `nums.sort` in JavaScript would pass the tests, but it defeats the purpose: this is the problem for learning merge sort.',
      'The goal is O(n log n) in every case, including input that arrives already sorted or sorted backwards.',
    ],
    examples: [
      { args: [[5, 2, 3, 1]], expected: [1, 2, 3, 5] },
      { args: [[5, 1, 1, 2, 0, 0]], expected: [0, 0, 1, 1, 2, 5], explain: 'Repeated values all stay in the result.' },
    ],
    constraints: ['1 <= nums.length <= 200000', '-50000 <= nums[i] <= 50000'],
    signature: { name: 'sortArray', params: [{ name: 'nums', type: 'int[]' }], returns: 'int[]' },
    tests: [
      { args: [[1]], expected: [1], note: 'one item' },
      { args: [[2, 1]], expected: [1, 2], note: 'two items, out of order' },
      { args: [[1, 2, 3, 4, 5]], expected: [1, 2, 3, 4, 5], note: 'already sorted' },
      { args: [[5, 4, 3, 2, 1]], expected: [1, 2, 3, 4, 5], note: 'sorted backwards' },
      { args: [[3, 3, 3, 3]], expected: [3, 3, 3, 3], note: 'all equal' },
      { args: [[0, -1, 5, -3, 2, -1]], expected: [-3, -1, -1, 0, 2, 5], note: 'negatives and a repeated value' },
      { args: [[4, 1, 3, 9, 7, 2, 8]], expected: [1, 2, 3, 4, 7, 8, 9], note: 'odd length, so the two halves are uneven' },
      { args: [[10, 9, 100, 2, 1]], expected: [1, 2, 9, 10, 100], note: 'numbers that would sort differently as text' },
      {
        args: [[50000, -50000, 0, 50000, -50000]],
        expected: [-50000, -50000, 0, 50000, 50000],
        note: 'values at both ends of the allowed range',
      },
    ],
    // n = 200,000 rather than 100,000: compiled Java runs insertion sort on 100,000 random values in well under a second.
    scale: [
      { label: 'n = 200,000 random values', make: (g) => [g.ints(200000, -50000, 50000)] },
      {
        label: 'n = 200,000, sorted backwards, each value twice',
        make: () => [Array.from({ length: 200000 }, (_, i) => 50000 - (i >> 1))],
      },
      { label: 'n = 200,000, only ten different values', make: (g) => [g.ints(200000, 0, 9)] },
    ],
    target: { time: 'O(n log n)', space: 'O(n)' },
    ladder: [
      {
        name: 'Bubble or selection sort',
        time: 'O(n^2)',
        space: 'O(1)',
        idea: 'Move the largest remaining item to the back, again and again. About n^2 / 2 comparisons whatever the input looks like.',
      },
      {
        name: 'Insertion sort',
        time: 'O(n^2), or O(n) on sorted input',
        space: 'O(1)',
        idea: 'Keep a sorted front part and slide each new item left into its place. Quick when the input is nearly sorted, but random input still costs about n^2 / 4 moves.',
      },
      {
        name: 'Merge sort',
        time: 'O(n log n)',
        space: 'O(n)',
        idea: 'Split the range in half, sort each half the same way, then merge the two sorted halves with two pointers into a spare array and copy back.',
      },
    ],
    hints: [
      'Two sorted halves can be merged in one pass with two pointers. So how could you get two sorted halves in the first place?',
      'A range of one item is already sorted. That is where the splitting stops.',
      'Create one spare array at the start and let every merge reuse it, instead of making new arrays at each level.',
    ],
    why: 'A range of one item is sorted, and merging two sorted halves gives a sorted whole, because the smallest item not yet written is always at the front of one of the halves. Halving the range gives about log n levels and each level moves every item once, so the work is n log n whatever order the input arrives in.',
    solutions: {
      java: String.raw`class Solution {
    public int[] sortArray(int[] nums) {
        int[] spare = new int[nums.length];   // one buffer, reused by every merge
        sort(nums, spare, 0, nums.length - 1);
        return nums;
    }

    // Sorts a[lo..hi].
    private void sort(int[] a, int[] spare, int lo, int hi) {
        if (lo >= hi) return;                 // zero or one item is already sorted
        int mid = lo + (hi - lo) / 2;
        sort(a, spare, lo, mid);
        sort(a, spare, mid + 1, hi);
        // Both halves are sorted: the smaller of the two front items goes next.
        int i = lo, j = mid + 1, w = lo;
        while (i <= mid && j <= hi) spare[w++] = a[i] <= a[j] ? a[i++] : a[j++];
        while (i <= mid) spare[w++] = a[i++];
        while (j <= hi) spare[w++] = a[j++];
        for (int k = lo; k <= hi; k++) a[k] = spare[k];
    }
}`,
      js: String.raw`function sortArray(nums) {
  const spare = new Array(nums.length);   // one buffer, reused by every merge
  // Sorts nums[lo..hi].
  const sort = (lo, hi) => {
    if (lo >= hi) return;                 // zero or one item is already sorted
    const mid = (lo + hi) >> 1;
    sort(lo, mid);
    sort(mid + 1, hi);
    // Both halves are sorted: the smaller of the two front items goes next.
    let i = lo, j = mid + 1, w = lo;
    while (i <= mid && j <= hi) spare[w++] = nums[i] <= nums[j] ? nums[i++] : nums[j++];
    while (i <= mid) spare[w++] = nums[i++];
    while (j <= hi) spare[w++] = nums[j++];
    for (let k = lo; k <= hi; k++) nums[k] = spare[k];
  };
  sort(0, nums.length - 1);
  return nums;
}`,
    },
    slow: String.raw`function sortArray(nums) {
  for (let i = 1; i < nums.length; i++) {
    const x = nums[i];
    let j = i - 1;
    while (j >= 0 && nums[j] > x) {
      nums[j + 1] = nums[j];
      j--;
    }
    nums[j + 1] = x;
  }
  return nums;
}`,
  },

  {
    id: 'gfg-count-inversions',
    title: 'Count Inversions',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-merge',
    links: [{ site: 'GeeksforGeeks', url: 'https://www.geeksforgeeks.org/problems/inversion-of-array-1587115620/1' }],
    statement: [
      'An inversion is a pair of positions `i < j` whose values are out of order: `arr[i] > arr[j]`. Return the number of inversions in `arr`.',
      'A sorted array has none. An array of n different values sorted backwards has the most, n * (n - 1) / 2. Two equal values never form an inversion.',
      'The count can pass 2^31 - 1, so the function returns a `long`.',
    ],
    examples: [
      { args: [[2, 4, 1, 3, 5]], expected: 3, explain: 'The pairs out of order are (2, 1), (4, 1) and (4, 3).' },
      { args: [[2, 3, 4, 5, 6]], expected: 0, explain: 'The array is already sorted.' },
      { args: [[10, 10, 10]], expected: 0, explain: 'Equal values are not out of order.' },
    ],
    constraints: ['1 <= arr.length <= 100000', '-1000000000 <= arr[i] <= 1000000000'],
    signature: { name: 'inversionCount', params: [{ name: 'arr', type: 'int[]' }], returns: 'long' },
    tests: [
      { args: [[1]], expected: 0, note: 'one item' },
      { args: [[2, 1]], expected: 1, note: 'one pair, out of order' },
      { args: [[1, 2]], expected: 0, note: 'one pair, in order' },
      { args: [[5, 4, 3, 2, 1]], expected: 10, note: 'sorted backwards: every pair counts' },
      { args: [[1, 1, 1, 1]], expected: 0, note: 'all equal' },
      { args: [[3, 1, 2, 3, 1]], expected: 5, note: 'repeated values: equal pairs must not be counted' },
      { args: [[1, 3, 5, 2, 4, 6]], expected: 3, note: 'two sorted halves that interleave' },
      { args: [[-1, -2, -3]], expected: 3, note: 'negative values' },
      {
        args: [[1000000000, -1000000000, 1000000000, -1000000000]],
        expected: 3,
        note: 'values at both ends of the allowed range',
      },
    ],
    scale: [
      {
        label: 'n = 100,000 random values, about 2,500,000,000 inversions',
        make: (g) => [g.ints(100000, -1000000000, 1000000000)],
      },
      {
        label: 'n = 100,000 sorted backwards, 4,999,950,000 inversions',
        make: () => [Array.from({ length: 100000 }, (_, i) => 100000 - i)],
      },
    ],
    target: { time: 'O(n log n)', space: 'O(n)' },
    ladder: [
      {
        name: 'Check every pair',
        time: 'O(n^2)',
        space: 'O(1)',
        idea: 'Two nested loops over positions i < j, adding one whenever the earlier value is larger.',
      },
      {
        name: 'Count while merge sorting',
        time: 'O(n log n)',
        space: 'O(n)',
        idea: 'Sort with merge sort. In a merge, each time an item from the right half is written while items of the left half are still waiting, it is out of order with every one of them, so add that many at once.',
      },
    ],
    hints: [
      'Split the array in half. An inversion lies inside the left half, inside the right half, or has one end in each. Which of those three is new work?',
      'Suppose both halves are sorted and `left[i] > right[j]`. What do you know about every item after `left[i]` in the left half?',
      'The count can pass 2^31 - 1. Keep it in a long.',
    ],
    why: 'Sorting each half on its own does not change which pairs straddle the middle, because every left item still comes before every right item. When the merge takes an item from the right half, the left items still waiting are exactly the left items greater than it, since the left half is sorted and everything already written was smaller or equal. Adding that count each time covers every straddling inversion once, and the recursion counts the ones inside each half.',
    solutions: {
      java: String.raw`class Solution {
    public long inversionCount(int[] arr) {
        return sortAndCount(arr, new int[arr.length], 0, arr.length - 1);
    }

    // Sorts a[lo..hi] and returns how many inversions it held.
    private long sortAndCount(int[] a, int[] spare, int lo, int hi) {
        if (lo >= hi) return 0;
        int mid = lo + (hi - lo) / 2;
        long count = sortAndCount(a, spare, lo, mid) + sortAndCount(a, spare, mid + 1, hi);
        int i = lo, j = mid + 1, w = lo;
        while (i <= mid && j <= hi) {
            if (a[i] <= a[j]) {
                spare[w++] = a[i++];
            } else {
                count += mid - i + 1;   // a[j] is smaller than a[i] and than everything after it in the left half
                spare[w++] = a[j++];
            }
        }
        while (i <= mid) spare[w++] = a[i++];
        while (j <= hi) spare[w++] = a[j++];
        for (int k = lo; k <= hi; k++) a[k] = spare[k];
        return count;
    }
}`,
      js: String.raw`function inversionCount(arr) {
  const spare = new Array(arr.length);
  // Sorts arr[lo..hi] and returns how many inversions it held.
  const sortAndCount = (lo, hi) => {
    if (lo >= hi) return 0;
    const mid = (lo + hi) >> 1;
    let count = sortAndCount(lo, mid) + sortAndCount(mid + 1, hi);
    let i = lo, j = mid + 1, w = lo;
    while (i <= mid && j <= hi) {
      if (arr[i] <= arr[j]) {
        spare[w++] = arr[i++];
      } else {
        count += mid - i + 1;   // arr[j] is smaller than arr[i] and than everything after it in the left half
        spare[w++] = arr[j++];
      }
    }
    while (i <= mid) spare[w++] = arr[i++];
    while (j <= hi) spare[w++] = arr[j++];
    for (let k = lo; k <= hi; k++) arr[k] = spare[k];
    return count;
  };
  return sortAndCount(0, arr.length - 1);
}`,
    },
    slow: String.raw`function inversionCount(arr) {
  let count = 0;
  for (let i = 0; i < arr.length; i++) {
    for (let j = i + 1; j < arr.length; j++) {
      if (arr[i] > arr[j]) count++;
    }
  }
  return count;
}`,
  },

  {
    id: 'lc493',
    title: 'Reverse Pairs',
    difficulty: 'Hard',
    concept: 'arrays',
    pattern: 'arr-merge',
    links: [
      { site: 'LeetCode', url: 'https://leetcode.com/problems/reverse-pairs/' },
      { site: 'GeeksforGeeks', url: 'https://www.geeksforgeeks.org/problems/count-reverse-pairs/1' },
    ],
    statement: [
      'A reverse pair is a pair of positions `i < j` where the earlier value is more than twice the later one: `nums[i] > 2 * nums[j]`. Return the number of reverse pairs in `nums`.',
      'The comparison is strict, so a value that is exactly double the later one does not count.',
      'The values cover the whole `int` range, so `2 * nums[j]` may not fit in an `int`.',
    ],
    examples: [
      { args: [[1, 3, 2, 3, 1]], expected: 2, explain: 'Each 3 is more than twice the final 1. No other pair qualifies.' },
      {
        args: [[2, 4, 3, 5, 1]],
        expected: 3,
        explain: 'The values 4, 3 and 5 are each more than twice the final 1. The 2 is exactly double, which is not enough.',
      },
    ],
    constraints: ['1 <= nums.length <= 50000', '-2^31 <= nums[i] <= 2^31 - 1'],
    signature: { name: 'reversePairs', params: [{ name: 'nums', type: 'int[]' }], returns: 'int' },
    tests: [
      { args: [[1]], expected: 0, note: 'one item' },
      { args: [[3, 1]], expected: 1, note: 'one pair that qualifies' },
      { args: [[2, 1]], expected: 0, note: 'exactly double is not enough' },
      { args: [[5, 4, 3, 2, 1]], expected: 4, note: 'sorted backwards' },
      { args: [[0, 0, 0]], expected: 0, note: 'zeros: 0 is not more than twice 0' },
      { args: [[-5, -5]], expected: 1, note: 'a negative value is more than twice itself' },
      { args: [[-3, -2, -1]], expected: 1, note: 'ascending but negative: -3 is more than twice -2' },
      { args: [[2147483647, 2147483647, 2147483647]], expected: 0, note: 'doubling the largest int must not wrap around' },
      { args: [[-2147483648, -2147483648]], expected: 1, note: 'doubling the smallest int must not wrap around' },
    ],
    // n stays at 50,000 so the count fits in an int. At that size compiled Java checks every pair in little more
    // than a second, which the default limit would barely reject. The target is many times faster than 400 ms.
    scale: [
      {
        label: 'n = 50,000 random values from the whole int range',
        limitMs: 400,
        make: (g) => [g.ints(50000, -2147483648, 2147483647)],
      },
      { label: 'n = 50,000 random values from -1,000 to 1,000', limitMs: 400, make: (g) => [g.ints(50000, -1000, 1000)] },
      {
        label: 'n = 50,000, every value is -2^31, so all 1,249,975,000 pairs count',
        limitMs: 400,
        make: () => [new Array<number>(50000).fill(-2147483648)],
      },
    ],
    target: { time: 'O(n log n)', space: 'O(n)' },
    ladder: [
      {
        name: 'Check every pair',
        time: 'O(n^2)',
        space: 'O(1)',
        idea: 'Two nested loops over positions i < j, adding one whenever the earlier value is more than twice the later one.',
      },
      {
        name: 'Count during merge sort',
        time: 'O(n log n)',
        space: 'O(n)',
        idea: 'Sort with merge sort. Before merging two sorted halves, count the pairs that straddle them with one pointer into each half, where neither pointer ever moves back. Then merge as usual.',
      },
    ],
    hints: [
      'During merge sort, both halves are sorted. Can you count the pairs across the two halves with two pointers before merging?',
      'For each item of the left half, move a pointer through the right half while the condition holds. Why does that pointer never have to go back when you step to the next left item?',
      'Doubling a large `int` does not fit in an `int`. Do that multiplication in a `long`.',
    ],
    why: 'A reverse pair lies inside the left half, inside the right half, or has its first item in the left half and its second in the right. Sorting each half does not move an item across the middle, so the straddling pairs can be counted after both halves are sorted. Then, as the left item grows, the right items that are less than half of it form a prefix that only gets longer, so one pointer that never moves back counts them all in a single pass per merge.',
    solutions: {
      java: String.raw`class Solution {
    public int reversePairs(int[] nums) {
        return sortAndCount(nums, new int[nums.length], 0, nums.length - 1);
    }

    // Sorts a[lo..hi] and returns how many reverse pairs it held.
    private int sortAndCount(int[] a, int[] spare, int lo, int hi) {
        if (lo >= hi) return 0;
        int mid = lo + (hi - lo) / 2;
        int count = sortAndCount(a, spare, lo, mid) + sortAndCount(a, spare, mid + 1, hi);
        // Both halves are sorted. As a[i] grows, the right items it beats only grow in number, so j never moves back.
        int j = mid + 1;
        for (int i = lo; i <= mid; i++) {
            while (j <= hi && a[i] > 2L * a[j]) j++;   // 2L: twice an int needs a long
            count += j - (mid + 1);
        }
        // Then an ordinary merge.
        int i = lo, k = mid + 1, w = lo;
        while (i <= mid && k <= hi) spare[w++] = a[i] <= a[k] ? a[i++] : a[k++];
        while (i <= mid) spare[w++] = a[i++];
        while (k <= hi) spare[w++] = a[k++];
        for (int t = lo; t <= hi; t++) a[t] = spare[t];
        return count;
    }
}`,
      js: String.raw`function reversePairs(nums) {
  const spare = new Array(nums.length);
  // Sorts nums[lo..hi] and returns how many reverse pairs it held.
  const sortAndCount = (lo, hi) => {
    if (lo >= hi) return 0;
    const mid = (lo + hi) >> 1;
    let count = sortAndCount(lo, mid) + sortAndCount(mid + 1, hi);
    // Both halves are sorted. As nums[i] grows, the right items it beats only grow in number, so j never moves back.
    let j = mid + 1;
    for (let i = lo; i <= mid; i++) {
      while (j <= hi && nums[i] > 2 * nums[j]) j++;
      count += j - (mid + 1);
    }
    // Then an ordinary merge.
    let i = lo, k = mid + 1, w = lo;
    while (i <= mid && k <= hi) spare[w++] = nums[i] <= nums[k] ? nums[i++] : nums[k++];
    while (i <= mid) spare[w++] = nums[i++];
    while (k <= hi) spare[w++] = nums[k++];
    for (let t = lo; t <= hi; t++) nums[t] = spare[t];
    return count;
  };
  return sortAndCount(0, nums.length - 1);
}`,
    },
    slow: String.raw`function reversePairs(nums) {
  let count = 0;
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      if (nums[i] > 2 * nums[j]) count++;
    }
  }
  return count;
}`,
  },

  {
    id: 'lc315',
    title: 'Count of Smaller Numbers After Self',
    difficulty: 'Hard',
    concept: 'arrays',
    pattern: 'arr-merge',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/count-of-smaller-numbers-after-self/' }],
    statement: [
      'Given an array `nums`, return a list `counts` of the same length, where `counts[i]` is how many items to the right of position `i` are strictly smaller than `nums[i]`.',
      'Only later positions count, and an equal value is not smaller. The last item always gets 0.',
    ],
    examples: [
      {
        args: [[5, 2, 6, 1]],
        expected: [2, 1, 1, 0],
        explain: 'After 5 come 2 and 1, which are smaller. After 2 comes 1. After 6 comes 1. Nothing comes after the last item.',
      },
      { args: [[-1]], expected: [0] },
      { args: [[-1, -1]], expected: [0, 0], explain: 'An equal value is not smaller.' },
    ],
    constraints: ['1 <= nums.length <= 100000', '-10000 <= nums[i] <= 10000'],
    signature: { name: 'countSmaller', params: [{ name: 'nums', type: 'int[]' }], returns: 'List<Integer>' },
    tests: [
      { args: [[1, 2, 3, 4]], expected: [0, 0, 0, 0], note: 'ascending: nothing smaller comes later' },
      { args: [[4, 3, 2, 1]], expected: [3, 2, 1, 0], note: 'descending: everything later is smaller' },
      { args: [[2, 2, 2]], expected: [0, 0, 0], note: 'all equal' },
      { args: [[2, 0, 1]], expected: [2, 0, 0], note: 'the largest value comes first' },
      { args: [[3, 1, 2, 3, 1]], expected: [3, 0, 1, 1, 0], note: 'repeated values: an equal value later on is not counted' },
      { args: [[1, 9, 7, 8, 5]], expected: [0, 3, 1, 1, 0], note: 'mixed order' },
      { args: [[0, -1, -2, 1]], expected: [2, 1, 0, 0], note: 'negative values' },
      { args: [[-10000, 10000, -10000, 10000]], expected: [0, 1, 0, 0], note: 'values at both ends of the allowed range' },
    ],
    scale: [
      { label: 'n = 100,000 random values', make: (g) => [g.ints(100000, -10000, 10000)] },
      { label: 'n = 100,000 in descending order, with repeats', make: (g) => [g.sorted(100000, -10000, 10000).reverse()] },
    ],
    target: { time: 'O(n log n)', space: 'O(n)' },
    ladder: [
      {
        name: 'Count for each item',
        time: 'O(n^2)',
        space: 'O(1) extra, not counting the output',
        idea: 'For every position, scan everything to its right and count the smaller values.',
      },
      {
        name: 'Merge sort on indexes',
        time: 'O(n log n)',
        space: 'O(n)',
        idea: 'Sort an array of indexes by the values they point at, with merge sort. In a merge, when a left index is about to be written, the right indexes already written point at values that are smaller and came later, so add their number to the count of that left index.',
      },
    ],
    hints: [
      'Same idea as Reverse Pairs, but you need a count per element. Sort indexes instead of values.',
      'While merging two sorted halves, look at the moment a left item is written. How many right items have been written before it, and what do they have in common?',
      'Add that number to the count stored at the original index of the left item. Each level of the merge sort adds its own share.',
    ],
    why: 'Sorting indexes instead of values keeps track of where every value started. In a merge, every index in the right half started after every index in the left half, so the right items written before a given left item are exactly the later items that are smaller than it. Each later, smaller item is counted once, in the one merge where the two first fall into different halves.',
    solutions: {
      java: String.raw`class Solution {
    public List<Integer> countSmaller(int[] nums) {
        int n = nums.length;
        int[] counts = new int[n];
        int[] order = new int[n];   // indexes into nums; the merge sort arranges them by value
        for (int i = 0; i < n; i++) order[i] = i;
        sort(nums, order, new int[n], counts, 0, n - 1);
        List<Integer> res = new ArrayList<>();
        for (int c : counts) res.add(c);
        return res;
    }

    // Sorts order[lo..hi] by the values the indexes point at, adding to counts on the way.
    private void sort(int[] nums, int[] order, int[] spare, int[] counts, int lo, int hi) {
        if (lo >= hi) return;
        int mid = lo + (hi - lo) / 2;
        sort(nums, order, spare, counts, lo, mid);
        sort(nums, order, spare, counts, mid + 1, hi);
        int i = lo, j = mid + 1, w = lo;
        while (i <= mid) {
            // First write every right item that is smaller than the next left item.
            while (j <= hi && nums[order[j]] < nums[order[i]]) spare[w++] = order[j++];
            counts[order[i]] += j - (mid + 1);   // all of them came later and are smaller
            spare[w++] = order[i++];
        }
        while (j <= hi) spare[w++] = order[j++];
        for (int k = lo; k <= hi; k++) order[k] = spare[k];
    }
}`,
      js: String.raw`function countSmaller(nums) {
  const n = nums.length;
  const counts = new Array(n).fill(0);
  const order = new Array(n);   // indexes into nums; the merge sort arranges them by value
  for (let i = 0; i < n; i++) order[i] = i;
  const spare = new Array(n);
  // Sorts order[lo..hi] by the values the indexes point at, adding to counts on the way.
  const sort = (lo, hi) => {
    if (lo >= hi) return;
    const mid = (lo + hi) >> 1;
    sort(lo, mid);
    sort(mid + 1, hi);
    let i = lo, j = mid + 1, w = lo;
    while (i <= mid) {
      // First write every right item that is smaller than the next left item.
      while (j <= hi && nums[order[j]] < nums[order[i]]) spare[w++] = order[j++];
      counts[order[i]] += j - (mid + 1);   // all of them came later and are smaller
      spare[w++] = order[i++];
    }
    while (j <= hi) spare[w++] = order[j++];
    for (let k = lo; k <= hi; k++) order[k] = spare[k];
  };
  sort(0, n - 1);
  return counts;
}`,
    },
    slow: String.raw`function countSmaller(nums) {
  const counts = new Array(nums.length).fill(0);
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      if (nums[j] < nums[i]) counts[i]++;
    }
  }
  return counts;
}`,
  },
]
