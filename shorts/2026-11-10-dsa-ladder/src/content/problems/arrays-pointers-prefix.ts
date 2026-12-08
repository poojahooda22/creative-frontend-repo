import type { Problem } from '../types.ts'

export const problems: Problem[] = [
  {
    id: 'lc167',
    title: 'Two Sum II - Input Array Is Sorted',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-two-pointers',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/' }],
    statement: [
      'The array `numbers` is sorted from smallest to largest, and equal values may repeat. Find the two numbers in it that add up to `target`.',
      'Return their positions as `[index1, index2]`, counted from 1, with `index1 < index2`. Counting from 1 is LeetCode\'s own rule for this problem: inside your code the array is still indexed from 0, so add 1 to each index when you return. The two positions must be different, so one element cannot be used twice.',
      'Every input has exactly one such pair. Use only constant extra memory.',
    ],
    examples: [
      { args: [[3, 5, 8, 12, 20], 17], expected: [2, 4], explain: '5 + 12 = 17. They sit at positions 2 and 4.' },
      { args: [[2, 3, 3, 9], 6], expected: [2, 3], explain: 'The two 3s sit at different positions, so they can form the pair.' },
      { args: [[-4, -1, 0, 6], -5], expected: [1, 2], explain: 'Negative numbers work the same way: -4 + -1 = -5.' },
    ],
    constraints: [
      '2 <= numbers.length <= 200000',
      '-1000000 <= numbers[i] <= 1000000',
      '-2000000 <= target <= 2000000',
      'numbers is sorted in non-decreasing order',
      'Exactly one pair of positions adds up to target',
    ],
    signature: {
      name: 'twoSum',
      params: [
        { name: 'numbers', type: 'int[]' },
        { name: 'target', type: 'int' },
      ],
      returns: 'int[]',
    },
    tests: [
      { args: [[1, 2], 3], expected: [1, 2], note: 'smallest input' },
      { args: [[-5, -3, 0, 2, 8], -8], expected: [1, 2], note: 'negative numbers, the pair is at the left end' },
      { args: [[1, 3, 4, 6, 10, 15], 25], expected: [5, 6], note: 'the pair is at the right end' },
      { args: [[1, 2, 6, 6, 20], 12], expected: [3, 4], note: 'two equal values form the pair' },
      { args: [[0, 0, 3, 4], 0], expected: [1, 2], note: 'two zeros' },
      { args: [[-1000000, -3, 5, 1000000], 0], expected: [1, 4], note: 'the smallest and largest allowed values' },
      { args: [[1, 2, 5, 6, 7, 20, 30], 13], expected: [4, 5], note: 'both pointers have to move' },
      { args: [[2, 3, 4, 5, 9], 11], expected: [1, 5], note: 'the first and the last number' },
    ],
    scale: [
      {
        label: 'n = 200,000, the pair sits in the middle',
        make: (g) => {
          // Every value is even except one, and the target is odd, so the odd value and its partner are the only pair.
          const numbers = g.increasing(200000, -300000, 3).map((v) => v * 2)
          numbers[99999] += 1
          return [numbers, numbers[99999] + numbers[100000]]
        },
      },
      {
        label: 'n = 200,000, the pair is the last two numbers',
        make: (g) => {
          const numbers = g.increasing(200000, -300000, 3).map((v) => v * 2)
          numbers[199998] += 1
          return [numbers, numbers[199998] + numbers[199999]]
        },
      },
    ],
    target: { time: 'O(n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Try every pair',
        time: 'O(n^2)',
        space: 'O(1)',
        idea: 'Two nested loops over positions i < j. It works, but it never uses the fact that the array is sorted.',
      },
      {
        name: 'Binary search for the partner',
        time: 'O(n log n)',
        space: 'O(1)',
        idea: 'For each number, binary search the part to its right for target minus that number.',
      },
      {
        name: 'Two pointers from both ends',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'Start with the smallest and the largest number. A sum that is too small can only be fixed by moving the left pointer right, and one that is too large only by moving the right pointer left.',
      },
    ],
    hints: [
      'The array is sorted. Put one pointer on the smallest number and one on the largest. If their sum is too big, which of the two can no longer be part of the answer?',
      'Each comparison rules out one number for good, so the two pointers only ever move toward each other.',
      'The answer is counted from 1, not from 0.',
    ],
    why: 'When the two ends add up to more than the target, the right number is too large even for the smallest number still in play, so it cannot be in the pair and is dropped. The same argument drops the left number when the sum is too small. Every step removes one number that cannot be in the answer, so the pair is never skipped and the pointers reach it within n steps.',
    solutions: {
      java: String.raw`class Solution {
    public int[] twoSum(int[] numbers, int target) {
        int lo = 0, hi = numbers.length - 1;
        while (lo < hi) {
            int sum = numbers[lo] + numbers[hi];
            if (sum == target) return new int[] { lo + 1, hi + 1 };   // positions are counted from 1
            if (sum < target) lo++;   // too small: the smallest number left cannot be in the pair
            else hi--;                // too large: the largest number left cannot be in the pair
        }
        return new int[] { -1, -1 };  // never reached: the input always has a pair
    }
}`,
      js: String.raw`function twoSum(numbers, target) {
  let lo = 0, hi = numbers.length - 1;
  while (lo < hi) {
    const sum = numbers[lo] + numbers[hi];
    if (sum === target) return [lo + 1, hi + 1];   // positions are counted from 1
    if (sum < target) lo++;   // too small: the smallest number left cannot be in the pair
    else hi--;                // too large: the largest number left cannot be in the pair
  }
  return [-1, -1];            // never reached: the input always has a pair
}`,
    },
    slow: String.raw`function twoSum(numbers, target) {
  for (let i = 0; i < numbers.length; i++) {
    for (let j = i + 1; j < numbers.length; j++) {
      if (numbers[i] + numbers[j] === target) return [i + 1, j + 1];
    }
  }
  return [-1, -1];
}`,
  },

  {
    id: 'lc11',
    title: 'Container With Most Water',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-two-pointers',
    links: [
      { site: 'LeetCode', url: 'https://leetcode.com/problems/container-with-most-water/' },
      { site: 'GeeksforGeeks', url: 'https://www.geeksforgeeks.org/problems/container-with-most-water0535/1' },
    ],
    statement: [
      'Each value in `height` is the height of a vertical line. Line `i` stands at position `i` on the x-axis and reaches up to `height[i]`.',
      'Choose two lines. Together with the x-axis they form a container that holds water up to the top of the shorter line. The container cannot be tilted.',
      'Return the largest amount of water such a container can hold: the distance between the two lines multiplied by the height of the shorter one.',
    ],
    examples: [
      {
        args: [[3, 9, 4, 2, 8, 5]],
        expected: 24,
        explain: 'The lines of height 9 and 8 are 3 apart and the shorter one is 8, so they hold 8 * 3 = 24. The widest pair holds only 3 * 5 = 15.',
      },
      { args: [[4, 4]], expected: 4, explain: 'Two lines one step apart: 4 * 1 = 4.' },
    ],
    constraints: ['2 <= height.length <= 100000', '0 <= height[i] <= 10000'],
    signature: { name: 'maxArea', params: [{ name: 'height', type: 'int[]' }], returns: 'int' },
    tests: [
      { args: [[3, 7]], expected: 3, note: 'smallest input' },
      { args: [[0, 5, 0]], expected: 0, note: 'lines of height 0 hold nothing' },
      { args: [[5, 5, 5, 5]], expected: 15, note: 'all lines equal: the widest pair wins' },
      { args: [[1, 2, 3, 4, 5, 6]], expected: 9, note: 'rising heights' },
      { args: [[2, 3, 10, 5, 7, 8, 9]], expected: 36, note: 'the best pair is not the widest one' },
      { args: [[1, 2, 1]], expected: 2, note: 'a tall line in the middle that does not help' },
      { args: [[1, 3, 2, 5, 25, 24, 5]], expected: 24, note: 'two tall neighbours beat every wider pair' },
      { args: [[10000, 1, 10000]], expected: 20000, note: 'the tallest allowed lines' },
    ],
    scale: [
      { label: 'n = 100,000 random heights from 0 to 10,000', make: (g) => [g.ints(100000, 0, 10000)] },
      { label: 'n = 100,000 heights in rising order', make: (g) => [g.sorted(100000, 0, 10000)] },
    ],
    target: { time: 'O(n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Try every pair',
        time: 'O(n^2)',
        space: 'O(1)',
        idea: 'Compute the water for every pair of lines and keep the largest amount.',
      },
      {
        name: 'Two pointers moving inward',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'Start with the widest container. At each step, move the pointer at the shorter line inward, because that line can never hold more with a closer partner.',
      },
    ],
    hints: [
      'Start with the widest container: one pointer at each end. Every other container is narrower, so what has to grow for it to hold more?',
      'The shorter line sets the water level. If you keep it and move the taller line inward, can the amount ever go up?',
    ],
    why: 'The water is the width times the shorter line. For the shorter of the two current lines, every other partner still in play is closer, so no container that uses it can beat the one just measured, and that line can be dropped for good. Each step drops one line without losing the best pair, so n - 1 steps cover every pair that could matter.',
    solutions: {
      java: String.raw`class Solution {
    public int maxArea(int[] height) {
        int lo = 0, hi = height.length - 1, best = 0;
        while (lo < hi) {
            int level = Math.min(height[lo], height[hi]);   // the shorter line sets the water level
            best = Math.max(best, level * (hi - lo));
            // The shorter line cannot hold more with any closer partner, so drop it.
            if (height[lo] < height[hi]) lo++;
            else hi--;
        }
        return best;
    }
}`,
      js: String.raw`function maxArea(height) {
  let lo = 0, hi = height.length - 1, best = 0;
  while (lo < hi) {
    const level = Math.min(height[lo], height[hi]);   // the shorter line sets the water level
    best = Math.max(best, level * (hi - lo));
    // The shorter line cannot hold more with any closer partner, so drop it.
    if (height[lo] < height[hi]) lo++;
    else hi--;
  }
  return best;
}`,
    },
    slow: String.raw`function maxArea(height) {
  let best = 0;
  for (let i = 0; i < height.length; i++) {
    for (let j = i + 1; j < height.length; j++) {
      const level = height[i] < height[j] ? height[i] : height[j];
      const area = level * (j - i);
      if (area > best) best = area;
    }
  }
  return best;
}`,
  },

  {
    id: 'gfg-triplet-sum',
    title: 'Triplet Sum in Array',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-two-pointers',
    links: [{ site: 'GeeksforGeeks', url: 'https://www.geeksforgeeks.org/problems/triplet-sum-in-array-1587115621/1' }],
    statement: [
      'Given an array of integers `arr` and a number `target`, decide whether three of its elements add up to exactly `target`.',
      'The three elements must come from three different positions. Equal values at different positions count as different elements.',
      'Return `true` if such a triplet exists and `false` otherwise.',
    ],
    examples: [
      { args: [[5, 1, 9, 3, 7], 13], expected: true, explain: '1 + 5 + 7 = 13.' },
      { args: [[2, 8, 4, 10], 15], expected: false, explain: 'Every value is even, so no three of them add up to an odd number.' },
      { args: [[4, 4, 4], 12], expected: true, explain: 'The value 4 sits at three different positions, so it can be used three times.' },
    ],
    constraints: ['3 <= arr.length <= 5000', '-100000 <= arr[i] <= 100000', '-300000 <= target <= 300000'],
    signature: {
      name: 'hasTripletSum',
      params: [
        { name: 'arr', type: 'int[]' },
        { name: 'target', type: 'int' },
      ],
      returns: 'boolean',
    },
    tests: [
      { args: [[1, 2, 3], 6], expected: true, note: 'smallest input, the whole array' },
      { args: [[1, 2, 3], 7], expected: false, note: 'smallest input, no triplet' },
      { args: [[2, 2, 5], 6], expected: false, note: 'a value cannot be used more often than it appears' },
      { args: [[3, 3, 3, 3], 9], expected: true, note: 'equal values at different positions' },
      { args: [[-4, -1, 0, 2, 7], -5], expected: true, note: 'negative numbers and a negative target' },
      { args: [[10, -6, 3, 8, -2, 5], 7], expected: true, note: 'unsorted input with mixed signs' },
      { args: [[1, 5, 9, 14], 16], expected: false, note: 'near misses on both sides of the target' },
      { args: [[100000, 100000, 100000, -100000], 300000], expected: true, note: 'values at the limits' },
    ],
    scale: [
      {
        label: 'n = 5,000 even numbers and an odd target, so no triplet exists',
        make: (g) => [g.ints(5000, -50000, 50000).map((v) => v * 2), 100001],
      },
      {
        label: 'n = 5,000, the only triplet is the last three elements',
        make: (g) => {
          // Multiples of 4 everywhere, then three values with remainder 1. Only those three can reach a sum with remainder 3.
          const arr = g.ints(5000, -20000, 20000).map((v) => v * 4)
          for (let i = 4997; i < 5000; i++) arr[i] += 1
          return [arr, arr[4997] + arr[4998] + arr[4999]]
        },
      },
    ],
    target: { time: 'O(n^2)', space: 'O(1) extra' },
    ladder: [
      {
        name: 'Try every triple',
        time: 'O(n^3)',
        space: 'O(1)',
        idea: 'Three nested loops over positions i < j < k. Stop at the first triple that adds up to the target.',
      },
      {
        name: 'Fix one, hash the rest',
        time: 'O(n^2)',
        space: 'O(n)',
        idea: 'For each first element, walk the rest while keeping a HashSet of the values already passed. A hit is a value whose partner is in the set.',
      },
      {
        name: 'Sort, then two pointers',
        time: 'O(n^2)',
        space: 'O(1) extra',
        idea: 'Sort once. For each first element, move a left and a right pointer toward each other on the part after it, and return true at the first exact hit.',
      },
    ],
    hints: [
      'Same as 3Sum, but you only need yes or no. Can you stop early?',
      'Sort the array. Fix the first element, then close two pointers in on the part to its right. Which pointer moves when the three numbers add up to less than the target?',
      'There are no duplicates to skip here: one hit is enough to answer.',
    ],
    why: 'After sorting, with the first element fixed, the sum can only grow by moving the left pointer right and only shrink by moving the right pointer left. So each step throws away one element that cannot complete a triplet with the fixed one, and no triplet is skipped. One hit settles the answer, so there is nothing to deduplicate and the search stops the moment it finds one.',
    solutions: {
      java: String.raw`class Solution {
    public boolean hasTripletSum(int[] arr, int target) {
        Arrays.sort(arr);
        int n = arr.length;
        for (int i = 0; i < n - 2; i++) {
            int lo = i + 1, hi = n - 1;
            while (lo < hi) {
                int sum = arr[i] + arr[lo] + arr[hi];
                if (sum == target) return true;   // one hit is enough
                if (sum < target) lo++;           // only a larger left value can raise the sum
                else hi--;                        // only a smaller right value can lower it
            }
        }
        return false;
    }
}`,
      js: String.raw`function hasTripletSum(arr, target) {
  arr.sort((a, b) => a - b);
  const n = arr.length;
  for (let i = 0; i < n - 2; i++) {
    let lo = i + 1, hi = n - 1;
    while (lo < hi) {
      const sum = arr[i] + arr[lo] + arr[hi];
      if (sum === target) return true;   // one hit is enough
      if (sum < target) lo++;            // only a larger left value can raise the sum
      else hi--;                         // only a smaller right value can lower it
    }
  }
  return false;
}`,
    },
    slow: String.raw`function hasTripletSum(arr, target) {
  const n = arr.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let k = j + 1; k < n; k++) {
        if (arr[i] + arr[j] + arr[k] === target) return true;
      }
    }
  }
  return false;
}`,
  },

  {
    id: 'lc18',
    title: '4Sum',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-two-pointers',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/4sum/' }],
    statement: [
      'Given an array of integers `nums` and a number `target`, return every set of four numbers from the array that adds up to `target`.',
      'Each quadruplet uses four different positions. The result must not contain the same quadruplet twice, even when the array holds duplicate values.',
      'The quadruplets can be returned in any order, and so can the four numbers inside each one.',
      'The values can be as large as 10^9, so the sum of four of them does not always fit in an `int`.',
    ],
    examples: [
      {
        args: [[2, -1, 0, 1, -2, 3], 2],
        expected: [
          [-2, -1, 2, 3],
          [-2, 0, 1, 3],
          [-1, 0, 1, 2],
        ],
        explain: 'Three different sets of four numbers add up to 2.',
      },
      { args: [[3, 3, 3, 3, 3], 12], expected: [[3, 3, 3, 3]], explain: 'Five equal values give the same quadruplet five ways. It is reported once.' },
      { args: [[1, 2, 3, 4], 11], expected: [], explain: 'The only four numbers add up to 10.' },
    ],
    constraints: ['1 <= nums.length <= 400', '-1000000000 <= nums[i] <= 1000000000', '-1000000000 <= target <= 1000000000'],
    signature: {
      name: 'fourSum',
      params: [
        { name: 'nums', type: 'int[]' },
        { name: 'target', type: 'int' },
      ],
      returns: 'List<List<Integer>>',
    },
    compare: 'anyOrderNested',
    tests: [
      { args: [[1, 2, 3], 6], expected: [], note: 'fewer than four numbers' },
      { args: [[0, 0, 0, 0, 0, 0], 0], expected: [[0, 0, 0, 0]], note: 'six zeros still give one quadruplet' },
      { args: [[-5, -4, -3, -2, -1], -10], expected: [[-4, -3, -2, -1]], note: 'all negative, negative target' },
      { args: [[2, 1, 2, 1, 2, 1], 6], expected: [[1, 1, 2, 2]], note: 'unsorted input with repeated values' },
      {
        args: [[-2, -1, -1, 1, 1, 2, 2], 0],
        expected: [
          [-2, -1, 1, 2],
          [-1, -1, 1, 1],
        ],
        note: 'two answers among many duplicates',
      },
      { args: [[1, 3, 5, 7, 9], 17], expected: [], note: 'no quadruplet at all' },
      {
        args: [[1000000000, 1000000000, 1000000000, 1000000000], -294967296],
        expected: [],
        note: 'near the int limits: the true sum 4,000,000,000 wraps around to the target in int arithmetic',
      },
      {
        args: [[-1000000000, -1000000000, -1000000000, 500000000, 500000000], -1000000000],
        expected: [[-1000000000, -1000000000, 500000000, 500000000]],
        note: 'near the int limits: a sum below the int range on the way to a real answer',
      },
    ],
    scale: [
      {
        label: 'n = 400, values spread from -1,000,000,000 to 1,000,000,000',
        make: (g) => {
          const nums = g.ints(400, -1000000000, 1000000000)
          // The target is the sum of four positions, drawn again until it is a legal target, so at least one quadruplet exists.
          let target: number
          do {
            target = nums[g.int(0, 99)] + nums[g.int(100, 199)] + nums[g.int(200, 299)] + nums[g.int(300, 399)]
          } while (Math.abs(target) > 1000000000)
          return [nums, target]
        },
      },
      { label: 'n = 400, only eleven different values', make: (g) => [g.ints(400, -5, 5), 0] },
    ],
    target: { time: 'O(n^3)', space: 'O(1) extra, not counting the output' },
    ladder: [
      {
        name: 'Try every four positions',
        time: 'O(n^4)',
        space: 'O(k) for k answers',
        idea: 'Four nested loops over positions i < j < k < l. Sort each hit and keep it in a set so a repeated quadruplet is stored once.',
      },
      {
        name: 'Fix two, hash the rest',
        time: 'O(n^3)',
        space: 'O(n)',
        idea: 'For each pair of first numbers, solve Two Sum on the rest with a HashSet. It still needs a set of quadruplets to drop duplicates.',
      },
      {
        name: 'Sort, two fixed loops, then two pointers',
        time: 'O(n^3)',
        space: 'O(1) extra, not counting the output',
        idea: 'Sort once. Two loops fix the first two numbers, and a left and a right pointer close in on the rest. Skipping equal neighbours at each of the four positions removes duplicates with no set at all.',
      },
    ],
    hints: [
      'Two fixed loops, then two pointers. Watch for int overflow when adding four big numbers.',
      'Sort first. Each fixed loop skips a value equal to the one it used in its last round. The second loop compares from its own start: j > i + 1, not j > 0.',
      'After you record a quadruplet, move both pointers, then keep moving each one while it still sits on the value it just left.',
    ],
    why: 'With the array sorted and the first two numbers fixed, the rest is the two-pointer search from 3Sum: the sum only grows when the left pointer moves right and only shrinks when the right pointer moves left, so no pair is skipped. Equal values are neighbours after sorting, so stepping past them at each of the four positions reports every quadruplet exactly once. The sum is held in a long because four values near 10^9 pass the int range, and a wrapped sum would send a pointer the wrong way.',
    solutions: {
      java: String.raw`class Solution {
    public List<List<Integer>> fourSum(int[] nums, int target) {
        Arrays.sort(nums);
        List<List<Integer>> res = new ArrayList<>();
        int n = nums.length;
        for (int i = 0; i < n - 3; i++) {
            if (i > 0 && nums[i] == nums[i - 1]) continue;           // same first number as the last round
            for (int j = i + 1; j < n - 2; j++) {
                if (j > i + 1 && nums[j] == nums[j - 1]) continue;   // same second number as the last round
                int lo = j + 1, hi = n - 1;
                while (lo < hi) {
                    long sum = (long) nums[i] + nums[j] + nums[lo] + nums[hi];   // four ints can pass 2^31 - 1
                    if (sum < target) {
                        lo++;
                    } else if (sum > target) {
                        hi--;
                    } else {
                        res.add(Arrays.asList(nums[i], nums[j], nums[lo], nums[hi]));
                        lo++;
                        hi--;
                        while (lo < hi && nums[lo] == nums[lo - 1]) lo++;
                        while (lo < hi && nums[hi] == nums[hi + 1]) hi--;
                    }
                }
            }
        }
        return res;
    }
}`,
      js: String.raw`function fourSum(nums, target) {
  nums.sort((a, b) => a - b);
  const res = [];
  const n = nums.length;
  for (let i = 0; i < n - 3; i++) {
    if (i > 0 && nums[i] === nums[i - 1]) continue;           // same first number as the last round
    for (let j = i + 1; j < n - 2; j++) {
      if (j > i + 1 && nums[j] === nums[j - 1]) continue;     // same second number as the last round
      let lo = j + 1, hi = n - 1;
      while (lo < hi) {
        const sum = nums[i] + nums[j] + nums[lo] + nums[hi];  // exact here: JavaScript numbers hold integers up to 2^53
        if (sum < target) {
          lo++;
        } else if (sum > target) {
          hi--;
        } else {
          res.push([nums[i], nums[j], nums[lo], nums[hi]]);
          lo++;
          hi--;
          while (lo < hi && nums[lo] === nums[lo - 1]) lo++;
          while (lo < hi && nums[hi] === nums[hi + 1]) hi--;
        }
      }
    }
  }
  return res;
}`,
    },
    slow: String.raw`function fourSum(nums, target) {
  const seen = new Set();
  const res = [];
  const n = nums.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let k = j + 1; k < n; k++) {
        for (let l = k + 1; l < n; l++) {
          if (nums[i] + nums[j] + nums[k] + nums[l] !== target) continue;
          const q = [nums[i], nums[j], nums[k], nums[l]].sort((a, b) => a - b);
          const key = q.join(',');
          if (!seen.has(key)) {
            seen.add(key);
            res.push(q);
          }
        }
      }
    }
  }
  return res;
}`,
  },

  {
    id: 'lc287',
    title: 'Find the Duplicate Number',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-two-pointers',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/find-the-duplicate-number/' }],
    statement: [
      'The array `nums` holds `n + 1` integers, and every one of them is between 1 and `n`. Exactly one value appears more than once. Return that value.',
      'The repeated value may appear twice or many times. When it appears more than twice, some other values between 1 and `n` are missing.',
      'Do not change `nums`, and use only constant extra memory.',
    ],
    examples: [
      { args: [[2, 4, 1, 4, 3]], expected: 4, explain: 'Here n is 4. Every value from 1 to 4 appears, and 4 appears twice.' },
      { args: [[5, 2, 5, 5, 1, 5]], expected: 5, explain: 'The value 5 appears four times, so 3 and 4 are missing.' },
    ],
    constraints: ['2 <= nums.length <= 200001', '1 <= nums[i] <= nums.length - 1', 'Exactly one value appears more than once'],
    signature: { name: 'findDuplicate', params: [{ name: 'nums', type: 'int[]' }], returns: 'int' },
    tests: [
      { args: [[1, 1]], expected: 1, note: 'smallest input' },
      { args: [[2, 2, 2]], expected: 2, note: 'one value fills the array' },
      { args: [[1, 2, 3, 4, 4]], expected: 4, note: 'the duplicate sits at its own index' },
      { args: [[4, 3, 2, 1, 4]], expected: 4, note: 'copies at both ends' },
      { args: [[3, 1, 3, 4, 3]], expected: 3, note: 'the duplicate appears three times, so a value is missing' },
      { args: [[1, 4, 6, 2, 6, 3, 5]], expected: 6, note: 'three steps lead into a cycle of four' },
      { args: [[1, 1, 2]], expected: 1, note: 'the duplicate is the smallest value' },
      { args: [[5, 4, 3, 2, 1, 3]], expected: 3, note: 'a cycle of two' },
    ],
    scale: [
      {
        label: 'n = 200,000, the two copies sit side by side in the middle',
        make: (g) => {
          const nums = g.perm(200000)
          nums.splice(100000, 0, nums[100000])
          return [nums]
        },
      },
      {
        label: 'n = 200,000, one value fills the last quarter',
        make: (g) => {
          const nums = g.perm(200000)
          nums.push(nums[150000])
          nums.fill(nums[150000], 150000)
          return [nums]
        },
      },
    ],
    target: { time: 'O(n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Compare every pair',
        time: 'O(n^2)',
        space: 'O(1)',
        idea: 'Two nested loops look for two positions that hold the same value.',
      },
      {
        name: 'Mark the values you have seen',
        time: 'O(n)',
        space: 'O(n)',
        idea: 'Keep a boolean array or a HashSet of values. The first value that is already marked is the answer. Fast, but it breaks the constant-memory rule.',
      },
      {
        name: 'Binary search on the value',
        time: 'O(n log n)',
        space: 'O(1)',
        idea: 'Count how many numbers are at most mid. If the count is larger than mid, more numbers than slots fall in 1..mid, so the duplicate is in that half.',
      },
      {
        name: 'Follow the values as pointers',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'Read each value as the index to visit next. The walk from index 0 runs into a cycle, and the index where it enters the cycle is the duplicate. A slow and a fast walker find that entry. This is Floyd\'s cycle detection.',
      },
    ],
    hints: [
      'Treat each value as a pointer to an index. What shape does following those pointers make?',
      'Start at index 0. No value is 0, so nothing points back to it. Two positions hold the same value, so two pointers lead into one index.',
      'Find the cycle with a slow and a fast walker. Then send one walker back to index 0 and move both one step at a time. Where do they meet?',
    ],
    why: 'Every value is between 1 and n, so stepping from index i to index nums[i] never leaves the array and never comes back to index 0. The walk from index 0 must therefore run into a cycle, and the index where it enters has two positions pointing at it, which means two positions hold that value: it is the duplicate. When the slow and fast walkers meet, the slow one has taken a multiple of the cycle length in steps, so a walker restarted at index 0 and the slow walker, both moving one step at a time, arrive at the entry together.',
    solutions: {
      java: String.raw`class Solution {
    public int findDuplicate(int[] nums) {
        int slow = nums[0], fast = nums[nums[0]];
        while (slow != fast) {     // one step against two: they must meet somewhere inside the cycle
            slow = nums[slow];
            fast = nums[nums[fast]];
        }
        slow = 0;                  // send one walker back to the start
        while (slow != fast) {     // same speed now: they meet where the cycle begins
            slow = nums[slow];
            fast = nums[fast];
        }
        return slow;               // two positions point at this index, so it is the repeated value
    }
}`,
      js: String.raw`function findDuplicate(nums) {
  let slow = nums[0], fast = nums[nums[0]];
  while (slow !== fast) {    // one step against two: they must meet somewhere inside the cycle
    slow = nums[slow];
    fast = nums[nums[fast]];
  }
  slow = 0;                  // send one walker back to the start
  while (slow !== fast) {    // same speed now: they meet where the cycle begins
    slow = nums[slow];
    fast = nums[fast];
  }
  return slow;               // two positions point at this index, so it is the repeated value
}`,
    },
    slow: String.raw`function findDuplicate(nums) {
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      if (nums[i] === nums[j]) return nums[i];
    }
  }
  return -1;
}`,
  },

  {
    id: 'lc42',
    title: 'Trapping Rain Water',
    difficulty: 'Hard',
    concept: 'arrays',
    pattern: 'arr-two-pointers',
    links: [
      { site: 'LeetCode', url: 'https://leetcode.com/problems/trapping-rain-water/' },
      { site: 'GeeksforGeeks', url: 'https://www.geeksforgeeks.org/problems/trapping-rain-water-1587115621/1' },
    ],
    statement: [
      'The array `height` describes a row of bars standing side by side. Each bar is 1 unit wide, and `height[i]` is the height of bar `i`.',
      'After rain, water stays above a bar when there is a taller bar somewhere to its left and somewhere to its right. It fills up to the top of the lower of those two walls.',
      'Return the total amount of water the row holds, in unit squares. Nothing is held beyond the first or the last bar: water there runs off.',
    ],
    examples: [
      {
        args: [[2, 0, 1, 0, 3]],
        expected: 5,
        explain: 'The bars of height 2 and 3 are the walls. The water level between them is 2, so the three bars in between hold 2, 1 and 2 units.',
      },
      {
        args: [[4, 1, 3, 1, 5, 2, 0, 2]],
        expected: 9,
        explain: 'Left of the tallest bar the level is 4, and the dips hold 3 + 1 + 3. Right of it the level is 2, and one dip holds 2.',
      },
      { args: [[1, 2, 3]], expected: 0, explain: 'The bars only rise, so all the water runs off to the left.' },
    ],
    constraints: ['1 <= height.length <= 100000', '0 <= height[i] <= 10000'],
    signature: { name: 'trap', params: [{ name: 'height', type: 'int[]' }], returns: 'int' },
    tests: [
      { args: [[5]], expected: 0, note: 'one bar' },
      { args: [[2, 0, 2]], expected: 2, note: 'the smallest pool' },
      { args: [[5, 4, 3, 2, 1]], expected: 0, note: 'falling steps hold nothing' },
      { args: [[5, 1, 2, 1, 5]], expected: 11, note: 'one wide pool with a bump inside' },
      { args: [[3, 0, 0, 0, 1]], expected: 3, note: 'the lower wall sets the level' },
      { args: [[2, 1, 2, 1, 2]], expected: 2, note: 'equal walls, two pools' },
      { args: [[1, 0, 2, 0, 3, 0, 2, 0, 1]], expected: 6, note: 'a peak in the middle with pools on both slopes' },
      { args: [[10000, 0, 10000]], expected: 10000, note: 'the tallest allowed bars' },
    ],
    scale: [
      { label: 'n = 100,000 random heights from 0 to 10,000', make: (g) => [g.ints(100000, 0, 10000)] },
      {
        label: 'n = 100,000, one deep valley: heights fall, then rise',
        make: (g) => [g.sorted(50000, 0, 10000).reverse().concat(g.sorted(50000, 0, 10000))],
      },
    ],
    target: { time: 'O(n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Look both ways from every bar',
        time: 'O(n^2)',
        space: 'O(1)',
        idea: 'For each bar, scan left and right for the tallest bar on each side. The water above it is the smaller of the two minus its own height.',
      },
      {
        name: 'Precompute the tallest bar on each side',
        time: 'O(n)',
        space: 'O(n)',
        idea: 'One pass stores the tallest bar seen so far from the left, another does the same from the right. A third pass adds up the water.',
      },
      {
        name: 'Two pointers with running maximums',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'Keep the tallest bar seen from each end. The end with the lower bar is safely walled in by the other side, so settle that bar and move its pointer inward.',
      },
    ],
    hints: [
      'Water above bar i depends on the tallest bar on its left and on its right. Which side can you be sure about at each step?',
      'Keep one pointer at each end and the tallest bar seen so far from each end. When the left bar is lower than the right bar, you know a wall at least that tall exists on the right.',
      'So the water above the lower bar depends only on the tallest bar seen on its own side. Add it, then move that pointer inward.',
    ],
    why: 'The water above a bar is the smaller of the tallest bar on its left and the tallest bar on its right, minus its own height. A pointer only moves past a bar that is not taller than the bar at the other pointer, so everything already passed on one side is matched by a bar at least as tall on the far side. That makes the tallest bar seen so far on the lower side the true water level there, and that bar can be settled without looking any further. Each step settles one bar, so one pass is enough.',
    solutions: {
      java: String.raw`class Solution {
    public int trap(int[] height) {
        int lo = 0, hi = height.length - 1;
        int leftMax = 0, rightMax = 0, water = 0;
        while (lo < hi) {
            if (height[lo] < height[hi]) {
                // A bar at least this tall waits on the right, so leftMax alone sets the level here.
                leftMax = Math.max(leftMax, height[lo]);
                water += leftMax - height[lo];
                lo++;
            } else {
                // Mirrored: the left side is at least as tall, so rightMax alone sets the level here.
                rightMax = Math.max(rightMax, height[hi]);
                water += rightMax - height[hi];
                hi--;
            }
        }
        return water;
    }
}`,
      js: String.raw`function trap(height) {
  let lo = 0, hi = height.length - 1;
  let leftMax = 0, rightMax = 0, water = 0;
  while (lo < hi) {
    if (height[lo] < height[hi]) {
      // A bar at least this tall waits on the right, so leftMax alone sets the level here.
      leftMax = Math.max(leftMax, height[lo]);
      water += leftMax - height[lo];
      lo++;
    } else {
      // Mirrored: the left side is at least as tall, so rightMax alone sets the level here.
      rightMax = Math.max(rightMax, height[hi]);
      water += rightMax - height[hi];
      hi--;
    }
  }
  return water;
}`,
    },
    slow: String.raw`function trap(height) {
  const n = height.length;
  let water = 0;
  for (let i = 0; i < n; i++) {
    let left = height[i], right = height[i];
    for (let j = 0; j < i; j++) if (height[j] > left) left = height[j];
    for (let j = i + 1; j < n; j++) if (height[j] > right) right = height[j];
    water += (left < right ? left : right) - height[i];
  }
  return water;
}`,
  },

  {
    id: 'lc238',
    title: 'Product of Array Except Self',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-prefix',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/product-of-array-except-self/' }],
    statement: [
      'Given an array of integers `nums`, return an array `answer` of the same length in which `answer[i]` is the product of every element of `nums` except `nums[i]`.',
      'Do not use division. The goal is O(n) time.',
      'The product of any prefix or suffix of `nums` fits in a 32-bit `int`, and so does every answer.',
    ],
    examples: [
      { args: [[2, 3, 5]], expected: [15, 10, 6], explain: '3 * 5 = 15, 2 * 5 = 10 and 2 * 3 = 6.' },
      {
        args: [[-1, 4, 0, 2]],
        expected: [0, 0, -8, 0],
        explain: 'Every position except index 2 has the 0 among its other elements. At index 2 the product is -1 * 4 * 2 = -8.',
      },
      { args: [[0, 3, 0]], expected: [0, 0, 0], explain: 'With two zeros, every product contains at least one of them.' },
    ],
    constraints: [
      '2 <= nums.length <= 100000',
      '-30 <= nums[i] <= 30',
      'The product of any prefix or suffix of nums fits in a 32-bit int, and so does every answer',
    ],
    signature: { name: 'productExceptSelf', params: [{ name: 'nums', type: 'int[]' }], returns: 'int[]' },
    tests: [
      { args: [[3, 7]], expected: [7, 3], note: 'smallest input: each answer is the other number' },
      { args: [[5, 0]], expected: [0, 5], note: 'a zero in a pair' },
      { args: [[-2, -3, 4]], expected: [-12, -8, 6], note: 'negative numbers' },
      { args: [[2, 0, 5, 3]], expected: [0, 30, 0, 0], note: 'one zero: only its own position is not 0' },
      { args: [[0, 4, 0, 9]], expected: [0, 0, 0, 0], note: 'two zeros' },
      { args: [[1, 1, 1, 1, 1]], expected: [1, 1, 1, 1, 1], note: 'all ones' },
      { args: [[-1, 1, -1, 1, -1]], expected: [1, -1, 1, -1, 1], note: 'only the sign changes' },
      {
        args: [[30, 30, 30, 30, 30, 30, 2]],
        expected: [48600000, 48600000, 48600000, 48600000, 48600000, 48600000, 729000000],
        note: 'products near the int limit',
      },
    ],
    scale: [
      { label: 'n = 100,000, every value is 1 or -1', make: (g) => [g.ints(100000, 0, 1).map((v) => v * 2 - 1)] },
      {
        label: 'n = 100,000 ones with twenty 2s and five -3s mixed in',
        make: (g) => {
          const nums = new Array<number>(100000).fill(1)
          for (let placed = 0; placed < 25; ) {
            const i = g.int(0, 99999)
            if (nums[i] !== 1) continue
            nums[i] = placed < 20 ? 2 : -3
            placed++
          }
          return [nums]
        },
      },
      {
        label: 'n = 100,000, values 1 and -1 around a single 0',
        make: (g) => {
          const nums = g.ints(100000, 0, 1).map((v) => v * 2 - 1)
          nums[g.int(0, 99999)] = 0
          return [nums]
        },
      },
    ],
    target: { time: 'O(n)', space: 'O(1) extra, not counting the output' },
    ladder: [
      {
        name: 'Multiply the others for every index',
        time: 'O(n^2)',
        space: 'O(1) extra',
        idea: 'For each position, loop over the whole array and multiply everything except that position.',
      },
      {
        name: 'Prefix and suffix product arrays',
        time: 'O(n)',
        space: 'O(n)',
        idea: 'Build one array with the product of everything left of each index and another with the product of everything right of it. Each answer is the product of the two.',
      },
      {
        name: 'Prefix pass, then a running suffix',
        time: 'O(n)',
        space: 'O(1) extra, not counting the output',
        idea: 'Write the left products straight into the answer array. Then walk from the right with one running product and multiply it in.',
      },
    ],
    hints: [
      'No division allowed. Answer[i] = (product of everything left of i) x (product of everything right of i).',
      'One pass from the left can store every left product. Do you need a second array for the right products, or is one running number enough?',
      'The left product of index 0 and the right product of the last index are both 1, the product of no numbers.',
    ],
    why: 'The elements other than `nums[i]` are exactly the ones left of i and the ones right of i, so each answer is the product of those two groups. After the first pass `answer[i]` holds the product of everything left of i. During the second pass the running value is the product of everything right of the current index, so one multiplication completes each answer. Nothing is ever divided, which is why zeros need no special case.',
    solutions: {
      java: String.raw`class Solution {
    public int[] productExceptSelf(int[] nums) {
        int n = nums.length;
        int[] answer = new int[n];
        answer[0] = 1;
        for (int i = 1; i < n; i++) answer[i] = answer[i - 1] * nums[i - 1];   // product of everything left of i
        int right = 1;                                                         // product of everything right of i
        for (int i = n - 1; i >= 0; i--) {
            answer[i] *= right;
            right *= nums[i];
        }
        return answer;
    }
}`,
      js: String.raw`function productExceptSelf(nums) {
  const n = nums.length;
  const answer = new Array(n);
  answer[0] = 1;
  for (let i = 1; i < n; i++) answer[i] = answer[i - 1] * nums[i - 1];   // product of everything left of i
  let right = 1;                                                         // product of everything right of i
  for (let i = n - 1; i >= 0; i--) {
    answer[i] *= right;
    right *= nums[i];
  }
  return answer;
}`,
    },
    slow: String.raw`function productExceptSelf(nums) {
  const n = nums.length;
  const answer = new Array(n);
  for (let i = 0; i < n; i++) {
    let product = 1;
    for (let j = 0; j < n; j++) {
      if (j !== i) product *= nums[j];
    }
    answer[i] = product;
  }
  return answer;
}`,
  },
]
