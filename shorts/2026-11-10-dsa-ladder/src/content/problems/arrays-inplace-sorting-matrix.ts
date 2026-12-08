// Arrays, second batch: rearranging in place, sorting with selection and intervals, and 2D arrays.
import type { Problem } from '../types.ts'

export const problems: Problem[] = [
  {
    id: 'lc189',
    title: 'Rotate Array',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-inplace',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/rotate-array/' }],
    statement: [
      'Rotate the array `nums` to the right by `k` steps, in place. One step moves every value one index to the right, and the value that falls off the end comes back in at index 0.',
      '`k` can be larger than the length of the array. Rotating by the full length puts every value back where it started.',
      'The function returns nothing; the judge reads `nums` after the call. The goal is one pass over the data with constant extra memory.',
    ],
    examples: [
      { args: [[4, 8, 15, 16, 23, 42], 2], expected: [23, 42, 4, 8, 15, 16], explain: 'The last two values move to the front and keep their order.' },
      { args: [[10, -4, 8, 0], 6], expected: [8, 0, 10, -4], explain: 'Six steps on four values is one full turn plus two steps.' },
    ],
    constraints: ['1 <= nums.length <= 200000', '-2^31 <= nums[i] <= 2^31 - 1', '0 <= k <= 100000'],
    signature: {
      name: 'rotate',
      params: [
        { name: 'nums', type: 'int[]' },
        { name: 'k', type: 'int' },
      ],
      returns: 'void',
    },
    answer: { from: 'arg', index: 0 },
    tests: [
      { args: [[9], 0], expected: [9], note: 'one item, no steps' },
      { args: [[9], 7], expected: [9], note: 'one item, any k leaves it alone' },
      { args: [[1, 2], 3], expected: [2, 1], note: 'k larger than the length' },
      { args: [[1, 2, 3, 4, 5, 6], 6], expected: [1, 2, 3, 4, 5, 6], note: 'k equal to the length' },
      { args: [[1, 2, 3, 4, 5, 6], 0], expected: [1, 2, 3, 4, 5, 6], note: 'k = 0' },
      { args: [[1, 2, 3, 4, 5, 6], 4], expected: [3, 4, 5, 6, 1, 2], note: 'the length and k share a factor' },
      { args: [[-2147483648, 0, 2147483647], 1], expected: [2147483647, -2147483648, 0], note: 'values at the int limits' },
      { args: [[7, 7, 1, 7], 99999], expected: [7, 1, 7, 7], note: 'duplicates, and a k that wraps around many times' },
      { args: [[1, 2, 3, 4, 5], 100000], expected: [1, 2, 3, 4, 5], note: 'the largest k, a whole number of turns' },
    ],
    scale: [
      { label: 'n = 200,000, k = 100,000: half a turn', make: (g) => [g.ints(200000, -1000000000, 1000000000), 100000] },
      { label: 'n = 200,000, k = 99,999: n and k share no factor', make: (g) => [g.ints(200000, -1000000000, 1000000000), 99999] },
    ],
    target: { time: 'O(n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Shift by one, k times',
        time: 'O(n * k)',
        space: 'O(1)',
        idea: 'Save the last value, move every other value one index to the right and put the saved value at the front. Do that k times.',
      },
      {
        name: 'Copy into a second array',
        time: 'O(n)',
        space: 'O(n)',
        idea: 'The value at index i belongs at index (i + k) % n. Write each value to its new index in a spare array, then copy the spare array back.',
      },
      {
        name: 'Three reversals',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'Reverse the whole array, then reverse the first k values, then reverse the rest. Each value moves at most twice and no spare array is needed.',
      },
    ],
    hints: [
      'Try reversing the whole array, then reversing two parts. Which two parts?',
      'Rotating by k and rotating by k % n give the same array. Reduce k first, or the two parts will not fit inside the array.',
    ],
    why: 'A rotation by k moves the last k values to the front as one block and the first n - k values behind them, and neither block changes its inner order. Reversing the whole array puts both blocks in the right place but turns each one back to front. Reversing each block on its own repairs its inner order without moving it. Taking k % n first is safe because n steps return every value to its starting index.',
    solutions: {
      java: String.raw`class Solution {
    public void rotate(int[] nums, int k) {
        int n = nums.length;
        k %= n;                       // n steps bring the array back, so only the remainder matters
        reverse(nums, 0, n - 1);      // the last k values are now in front, but back to front
        reverse(nums, 0, k - 1);      // repair the order inside the front block
        reverse(nums, k, n - 1);      // repair the order inside the rest
    }

    private void reverse(int[] a, int lo, int hi) {
        while (lo < hi) {
            int t = a[lo];
            a[lo++] = a[hi];
            a[hi--] = t;
        }
    }
}`,
      js: String.raw`function rotate(nums, k) {
  const n = nums.length;
  const reverse = (lo, hi) => {
    while (lo < hi) {
      const t = nums[lo];
      nums[lo++] = nums[hi];
      nums[hi--] = t;
    }
  };
  k %= n;                 // n steps bring the array back, so only the remainder matters
  reverse(0, n - 1);      // the last k values are now in front, but back to front
  reverse(0, k - 1);      // repair the order inside the front block
  reverse(k, n - 1);      // repair the order inside the rest
}`,
    },
    slow: String.raw`function rotate(nums, k) {
  const n = nums.length;
  for (let step = 0; step < k; step++) {
    const last = nums[n - 1];
    for (let i = n - 1; i > 0; i--) nums[i] = nums[i - 1];
    nums[0] = last;
  }
}`,
  },

  {
    id: 'lc2149',
    title: 'Rearrange Array Elements by Sign',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-inplace',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/rearrange-array-elements-by-sign/' }],
    statement: [
      'The array `nums` has an even length and holds as many positive numbers as negative ones. It has no zeros.',
      'Return an array with the same numbers in which the signs alternate, starting with a positive number. The positive numbers must stay in the order they had in `nums`, and so must the negative numbers.',
      'Only one arrangement follows all of these rules, so the answer is compared exactly. You may fill a new array or reorder `nums` itself; only the returned array is read.',
    ],
    examples: [
      {
        args: [[4, -6, -1, 9, 2, -3]],
        expected: [4, -6, 9, -1, 2, -3],
        explain: 'The positives 4, 9, 2 take indexes 0, 2, 4. The negatives -6, -1, -3 take indexes 1, 3, 5.',
      },
      { args: [[-8, 5]], expected: [5, -8], explain: 'The positive number has to come first.' },
    ],
    constraints: ['2 <= nums.length <= 200000, and the length is even', '-100000 <= nums[i] <= 100000, and nums[i] is never 0', 'nums has as many positive numbers as negative ones'],
    signature: { name: 'rearrangeArray', params: [{ name: 'nums', type: 'int[]' }], returns: 'int[]' },
    tests: [
      { args: [[1, -1]], expected: [1, -1], note: 'smallest input, already in place' },
      { args: [[-1, 1]], expected: [1, -1], note: 'smallest input, negative first' },
      { args: [[5, 9, 6, -4, -7, -2]], expected: [5, -4, 9, -7, 6, -2], note: 'all the positives first' },
      { args: [[-4, -7, -2, 5, 9, 6]], expected: [5, -4, 9, -7, 6, -2], note: 'all the negatives first' },
      { args: [[-3, 2, -1, 4]], expected: [2, -3, 4, -1], note: 'signs alternate already, but a negative leads' },
      { args: [[3, 2, 1, -1, -2, -3]], expected: [3, -1, 2, -2, 1, -3], note: 'the given order is kept, not a sorted one' },
      { args: [[4, -4, -4, 4, 4, -4]], expected: [4, -4, 4, -4, 4, -4], note: 'equal values' },
      { args: [[100000, -1, -100000, 1]], expected: [100000, -1, 1, -100000], note: 'values at both ends of the range' },
    ],
    scale: [
      {
        label: 'n = 200,000: all the positives first, then all the negatives',
        make: (g) => [g.ints(100000, 1, 100000).concat(g.ints(100000, -100000, -1))],
      },
      {
        label: 'n = 200,000, signs in random order',
        make: (g) => [g.shuffle(g.ints(100000, 1, 100000).concat(g.ints(100000, -100000, -1)))],
      },
    ],
    target: { time: 'O(n)', space: 'O(n) for the returned array' },
    ladder: [
      {
        name: 'Slide the right sign into each index',
        time: 'O(n^2)',
        space: 'O(1)',
        idea: 'Walk the indexes in order. When one holds the wrong sign, find the next value with the right sign and move it there, sliding the values in between one step to the right so their order is kept.',
      },
      {
        name: 'Two lists, then interleave',
        time: 'O(n), two passes',
        space: 'O(n)',
        idea: 'Collect the positives in one list and the negatives in another, then take one from each in turn.',
      },
      {
        name: 'Two write pointers',
        time: 'O(n)',
        space: 'O(n) for the returned array',
        idea: 'Fill a new array in one pass. One pointer walks the even indexes and takes each positive, the other walks the odd indexes and takes each negative.',
      },
    ],
    hints: [
      'Positives go to even indexes, negatives to odd. Can two write pointers do it in one pass?',
      'Each pointer jumps two indexes after a write. What is it about reading nums from left to right that keeps each sign in its original order?',
    ],
    why: 'The answer is fixed before any work is done: the positive that is number j in `nums`, counting from 0, must land on index 2j, and the negative that is number j on index 2j + 1. Reading `nums` from left to right meets the positives in exactly that order, and the negatives too, so every value can be written straight to its final index. The two pointers never collide because one only uses even indexes and the other only odd ones.',
    solutions: {
      java: String.raw`class Solution {
    public int[] rearrangeArray(int[] nums) {
        int[] res = new int[nums.length];
        int pos = 0, neg = 1;            // the next free even index and the next free odd index
        for (int x : nums) {
            if (x > 0) {
                res[pos] = x;            // positives arrive in their original order
                pos += 2;
            } else {
                res[neg] = x;            // and so do negatives
                neg += 2;
            }
        }
        return res;
    }
}`,
      js: String.raw`function rearrangeArray(nums) {
  const res = new Array(nums.length);
  let pos = 0, neg = 1;            // the next free even index and the next free odd index
  for (const x of nums) {
    if (x > 0) {
      res[pos] = x;                // positives arrive in their original order
      pos += 2;
    } else {
      res[neg] = x;                // and so do negatives
      neg += 2;
    }
  }
  return res;
}`,
    },
    slow: String.raw`function rearrangeArray(nums) {
  const n = nums.length;
  for (let i = 0; i < n; i++) {
    const wantPositive = i % 2 === 0;
    if ((nums[i] > 0) === wantPositive) continue;
    let j = i + 1;
    while ((nums[j] > 0) !== wantPositive) j++;
    const value = nums[j];
    for (let m = j; m > i; m--) nums[m] = nums[m - 1];
    nums[i] = value;
  }
  return nums;
}`,
  },

  {
    id: 'lc31',
    title: 'Next Permutation',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-inplace',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/next-permutation/' }],
    statement: [
      'Picture every arrangement of the numbers in `nums`, listed in dictionary order: compare the first numbers, and on a tie move on to the next ones. Rearrange `nums` in place into the arrangement that comes right after the current one.',
      'If `nums` is already the last arrangement, with its numbers in descending order, wrap around to the first one, with the numbers in ascending order.',
      'The function returns nothing; the judge reads `nums` after the call. Use constant extra memory.',
    ],
    examples: [
      { args: [[1, 2, 3]], expected: [1, 3, 2], explain: 'In order, the arrangements are 123, 132, 213, 231, 312, 321. After 123 comes 132.' },
      { args: [[3, 2, 1]], expected: [1, 2, 3], explain: 'This is the last arrangement, so the answer wraps around to the first.' },
      {
        args: [[2, 4, 3, 1]],
        expected: [3, 1, 2, 4],
        explain: 'No later arrangement starts with 2, so the 2 gives way to the next larger value, 3. The rest follows in ascending order.',
      },
    ],
    constraints: ['1 <= nums.length <= 200000', '-1000000000 <= nums[i] <= 1000000000'],
    signature: { name: 'nextPermutation', params: [{ name: 'nums', type: 'int[]' }], returns: 'void' },
    answer: { from: 'arg', index: 0 },
    tests: [
      { args: [[5]], expected: [5], note: 'one item' },
      { args: [[2, 1]], expected: [1, 2], note: 'two items, wraps around' },
      { args: [[1, 3, 2]], expected: [2, 1, 3], note: 'the tail has to end up ascending after the swap' },
      { args: [[1, 5, 1]], expected: [5, 1, 1], note: 'duplicates: equal neighbours are not a rise' },
      { args: [[2, 3, 3, 3]], expected: [3, 2, 3, 3], note: 'several equal candidates for the swap' },
      { args: [[1, 2, 3, 6, 5, 4]], expected: [1, 2, 4, 3, 5, 6], note: 'a rise in the middle with a descending tail' },
      { args: [[4, 4, 4]], expected: [4, 4, 4], note: 'all equal' },
      { args: [[-3, -1, -2]], expected: [-2, -3, -1], note: 'negatives' },
      { args: [[-1000000000, 1000000000]], expected: [1000000000, -1000000000], note: 'values at both ends of the range' },
    ],
    scale: [
      {
        label: 'n = 200,000: the value 1, then 200,000 down to 2',
        make: () => [[1].concat(Array.from({ length: 199999 }, (_, i) => 200000 - i))],
      },
      { label: 'n = 200,000 in descending order with repeats, so it wraps around', make: (g) => [g.sorted(200000, 1, 1000).reverse()] },
      { label: 'n = 200,000 random values', make: (g) => [g.ints(200000, -1000000000, 1000000000)] },
    ],
    target: { time: 'O(n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Build every arrangement',
        time: 'O(n! * n)',
        space: 'O(n! * n)',
        idea: 'Generate all arrangements in sorted order, find the current one and take the one after it. This stops being possible at about ten numbers.',
      },
      {
        name: 'Swap at the last rise, then sort the tail by hand',
        time: 'O(n^2)',
        space: 'O(1)',
        idea: 'Find the last index whose value is smaller than its right neighbour. Swap it with the smallest larger value to its right, then put everything after it in ascending order with a simple sort such as insertion sort.',
      },
      {
        name: 'Swap at the last rise, then reverse the tail',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'Everything after the last rise is in descending order, and it still is after the swap. Reversing a descending run sorts it, so no real sort is needed.',
      },
    ],
    hints: [
      'From the right, find the first place where the numbers stop increasing. What must happen there to get the next bigger arrangement?',
      'The value at that place has to grow, but by as little as possible. Which value to its right is the smallest one that is still larger?',
      'After the swap, look at the order of everything to the right of that place. Can you make it ascending without sorting?',
    ],
    why: 'Let i be the last index with `nums[i] < nums[i + 1]`. Everything after i is in descending order, which is the largest arrangement of those values, so no later arrangement keeps the values up to i unchanged: the value at i has to grow. Growing it by as little as possible means swapping it with the rightmost value that is larger, and that swap leaves the tail in descending order. The smallest arrangement with the new value at i has an ascending tail, and reversing a descending run gives exactly that.',
    solutions: {
      java: String.raw`class Solution {
    public void nextPermutation(int[] nums) {
        int n = nums.length;
        int i = n - 2;
        while (i >= 0 && nums[i] >= nums[i + 1]) i--;   // the last index that is smaller than its right neighbour
        if (i >= 0) {
            int j = n - 1;
            while (nums[j] <= nums[i]) j--;             // the tail is descending, so this is its smallest larger value
            swap(nums, i, j);
        }
        // The tail is still descending. Reversing it gives the smallest order; with no rise, i is -1 and this is the wrap around.
        for (int lo = i + 1, hi = n - 1; lo < hi; lo++, hi--) swap(nums, lo, hi);
    }

    private void swap(int[] a, int i, int j) {
        int t = a[i];
        a[i] = a[j];
        a[j] = t;
    }
}`,
      js: String.raw`function nextPermutation(nums) {
  const n = nums.length;
  const swap = (a, b) => {
    const t = nums[a];
    nums[a] = nums[b];
    nums[b] = t;
  };
  let i = n - 2;
  while (i >= 0 && nums[i] >= nums[i + 1]) i--;   // the last index that is smaller than its right neighbour
  if (i >= 0) {
    let j = n - 1;
    while (nums[j] <= nums[i]) j--;               // the tail is descending, so this is its smallest larger value
    swap(i, j);
  }
  // The tail is still descending. Reversing it gives the smallest order; with no rise, i is -1 and this is the wrap around.
  for (let lo = i + 1, hi = n - 1; lo < hi; lo++, hi--) swap(lo, hi);
}`,
    },
    slow: String.raw`function nextPermutation(nums) {
  const n = nums.length;
  let i = n - 2;
  while (i >= 0 && nums[i] >= nums[i + 1]) i--;
  if (i >= 0) {
    let j = n - 1;
    while (nums[j] <= nums[i]) j--;
    const t = nums[i];
    nums[i] = nums[j];
    nums[j] = t;
  }
  for (let a = i + 2; a < n; a++) {
    const value = nums[a];
    let b = a - 1;
    while (b > i && nums[b] > value) {
      nums[b + 1] = nums[b];
      b--;
    }
    nums[b + 1] = value;
  }
}`,
  },

  {
    id: 'hr-minimum-swaps-2',
    title: 'Minimum Swaps 2',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-inplace',
    links: [{ site: 'HackerRank', url: 'https://www.hackerrank.com/challenges/minimum-swaps-2/problem' }],
    statement: [
      'The array `arr` holds the numbers 1 to n in some order, each exactly once, where n is the length of the array.',
      'One move swaps any two values, wherever they are. They do not have to be neighbours. Return the smallest number of swaps that puts the array in ascending order.',
      'The function may reorder `arr` while it works. Only the returned count is checked.',
    ],
    examples: [
      { args: [[3, 1, 2]], expected: 2, explain: 'Swap 3 with 2 to get 2, 1, 3, then swap 2 with 1. No single swap sorts it.' },
      { args: [[2, 1, 4, 3]], expected: 2, explain: 'Two separate pairs, one swap each.' },
      { args: [[1, 2, 3]], expected: 0, explain: 'Already sorted.' },
    ],
    constraints: ['1 <= arr.length <= 200000', 'arr holds every number from 1 to arr.length exactly once'],
    signature: { name: 'minimumSwaps', params: [{ name: 'arr', type: 'int[]' }], returns: 'int' },
    tests: [
      { args: [[1]], expected: 0, note: 'one item' },
      { args: [[2, 1]], expected: 1, note: 'one swap' },
      { args: [[1, 2, 3, 4, 5, 6]], expected: 0, note: 'already sorted' },
      { args: [[2, 3, 4, 5, 1]], expected: 4, note: 'one loop through every index' },
      { args: [[5, 4, 3, 2, 1]], expected: 2, note: 'reversed, odd length: the middle value is already home' },
      { args: [[6, 5, 4, 3, 2, 1]], expected: 3, note: 'reversed, even length' },
      { args: [[3, 1, 2, 6, 4, 5]], expected: 4, note: 'two loops of three' },
      { args: [[1, 4, 3, 2, 5]], expected: 1, note: 'one swapped pair among values that are already home' },
      { args: [[4, 3, 1, 2, 7, 6, 5, 8]], expected: 4, note: 'loops of different lengths' },
    ],
    scale: [
      { label: 'n = 200,000 in random order', make: (g) => [g.perm(200000)] },
      {
        label: 'n = 200,000: every value sits one index left of its home, and 1 is last',
        make: () => [Array.from({ length: 200000 }, (_, i) => ((i + 1) % 200000) + 1)],
      },
    ],
    target: { time: 'O(n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Search for each missing value',
        time: 'O(n^2)',
        space: 'O(1)',
        idea: 'Go through the indexes in order. If index i does not hold i + 1, scan the rest of the array for that value and swap it in. Every swap is a useful one, but each search costs up to n steps.',
      },
      {
        name: 'Remember where each value is',
        time: 'O(n)',
        space: 'O(n)',
        idea: 'Keep a second array that maps each value to its current index, so the search becomes one lookup. Update the map after every swap.',
      },
      {
        name: 'Send each value home',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'The value v belongs at index v - 1. While index i holds the wrong value, swap that value straight into its home and look at what came back. No search and no map are needed.',
      },
    ],
    hints: [
      'Values are 1 to n, so each value has exactly one correct index. What happens if you keep swapping a number into its home?',
      'After such a swap, stay on the same index: the value that came back may be out of place too. If every swap puts one value home for good, how many swaps can there be in total?',
    ],
    why: 'Follow any value to its home index, then the value found there to its home, and you always come back to where you started: the array splits into closed loops. A loop of length L cannot be fixed with fewer than L - 1 swaps, because one swap can at best cut a single value out of its loop. Swapping a value into its home does exactly that every time, so the count reaches this lower bound. Each swap also puts one value home for good, so there are fewer than n swaps and the whole pass is O(n).',
    solutions: {
      java: String.raw`class Solution {
    public int minimumSwaps(int[] arr) {
        int swaps = 0;
        for (int i = 0; i < arr.length; i++) {
            while (arr[i] != i + 1) {       // the value here belongs at index arr[i] - 1
                int home = arr[i] - 1;
                int t = arr[home];
                arr[home] = arr[i];         // this value is now home for good
                arr[i] = t;                 // stay on i: the value that came back may be out of place too
                swaps++;
            }
        }
        return swaps;
    }
}`,
      js: String.raw`function minimumSwaps(arr) {
  let swaps = 0;
  for (let i = 0; i < arr.length; i++) {
    while (arr[i] !== i + 1) {      // the value here belongs at index arr[i] - 1
      const home = arr[i] - 1;
      const t = arr[home];
      arr[home] = arr[i];           // this value is now home for good
      arr[i] = t;                   // stay on i: the value that came back may be out of place too
      swaps++;
    }
  }
  return swaps;
}`,
    },
    slow: String.raw`function minimumSwaps(arr) {
  let swaps = 0;
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] === i + 1) continue;
    let j = i + 1;
    while (arr[j] !== i + 1) j++;
    arr[j] = arr[i];
    arr[i] = i + 1;
    swaps++;
  }
  return swaps;
}`,
  },

  {
    id: 'hr-new-year-chaos',
    title: 'New Year Chaos',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-inplace',
    links: [{ site: 'HackerRank', url: 'https://www.hackerrank.com/challenges/new-year-chaos/problem' }],
    statement: [
      'People stand in a queue and are numbered 1 to n from front to back. Anyone may bribe the person directly in front of them to swap places, and one person may do this at most twice.',
      'The array `q` is the queue after all the bribes: `q[i]` is the number of the person who now stands at index i, where index 0 is the front. Return the smallest number of bribes that can produce this queue.',
      'If no series of bribes can produce it, return -1. The platform prints "Too chaotic" in that case; this version returns -1 instead.',
    ],
    examples: [
      { args: [[3, 1, 2, 5, 4]], expected: 3, explain: 'Person 3 bribed twice to pass 2 and 1. Person 5 bribed once to pass 4.' },
      { args: [[4, 1, 2, 3]], expected: -1, explain: 'Person 4 stands three places ahead of where they started, which would take three bribes.' },
      {
        args: [[1, 2, 5, 4, 3, 6]],
        expected: 3,
        explain: 'Person 4 bribed 3, then person 5 bribed past both of them. Person 4 is back on their starting spot but still paid one bribe.',
      },
    ],
    constraints: ['1 <= q.length <= 200000', 'q holds every number from 1 to q.length exactly once'],
    signature: { name: 'minimumBribes', params: [{ name: 'q', type: 'int[]' }], returns: 'int' },
    tests: [
      { args: [[1]], expected: 0, note: 'one person' },
      { args: [[1, 2, 3, 4, 5]], expected: 0, note: 'nobody moved' },
      { args: [[3, 2, 1]], expected: 3, note: 'reversed three: two bribes per person is just enough' },
      { args: [[4, 3, 2, 1]], expected: -1, note: 'reversed four: the person at the front is three places ahead' },
      { args: [[1, 5, 2, 3, 4]], expected: -1, note: 'impossible, and the person at fault is not at the front' },
      { args: [[3, 4, 5, 1, 2]], expected: 6, note: 'three people bribe twice each' },
      { args: [[1, 3, 2, 4, 7, 6, 5]], expected: 4, note: 'someone bribed once and was then overtaken' },
      { args: [[2, 3, 4, 5, 6, 1]], expected: 5, note: 'one person overtaken by everyone else' },
      { args: [[2, 1, 3, 7, 4, 5, 6]], expected: -1, note: 'possible at the front, impossible further back' },
    ],
    scale: [
      {
        label: 'n = 200,000: everyone has bribed zero, one or two times',
        make: (g) => {
          const q = Array.from({ length: 200000 }, (_, i) => i + 1)
          // Bring the person standing 0, 1 or 2 places back forward to index i. Nobody is moved forward twice, so the queue stays possible.
          for (let i = 0; i + 2 < q.length; i++) {
            const from = i + g.int(0, 2)
            const person = q[from]
            for (let j = from; j > i; j--) q[j] = q[j - 1]
            q[i] = person
          }
          return [q]
        },
      },
      {
        label: 'n = 200,000: in order, except that the last person stands three places ahead',
        make: () => {
          const q = Array.from({ length: 200000 }, (_, i) => i + 1)
          q.splice(199996, 4, 200000, 199997, 199998, 199999)
          return [q]
        },
      },
    ],
    target: { time: 'O(n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Count every overtake',
        time: 'O(n^2)',
        space: 'O(1)',
        idea: 'First check that nobody stands more than two places ahead of their number. Then, for each person, count the people in front of them who have a larger number. Each such pair is one bribe.',
      },
      {
        name: 'Look back only as far as an overtaker can be',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'Whoever overtook person p has a larger number, so they started behind p and can stand at index p - 2 at the earliest. Count the larger numbers from that index up to p and no further back.',
      },
    ],
    hints: [
      'A person can bribe at most twice, so how far forward of their original spot can they be?',
      'One bribe puts exactly one pair of people in the wrong order. How would you count the pairs where the larger number stands in front?',
      'Anyone who overtook person p has a number larger than p. What is the earliest index such a person can stand at now?',
    ],
    why: 'Each bribe moves one person past one neighbour, so it changes the order of exactly one pair. The fewest bribes is therefore the number of pairs that stand in the wrong order, with the larger number in front, as long as nobody needed more than two. Person p started at index p - 1 and only moves forward by bribing, so standing more than two places ahead of that is impossible. For the same reason anyone who overtook p now stands at index p - 2 or later, which keeps the look back short: over the whole queue it adds up to about 3n steps at most.',
    solutions: {
      java: String.raw`class Solution {
    public int minimumBribes(int[] q) {
        int bribes = 0;
        for (int i = 0; i < q.length; i++) {
            if (q[i] - (i + 1) > 2) return -1;      // more than two places ahead of the starting spot
            // Whoever overtook q[i] has a larger number and cannot stand before index q[i] - 2.
            for (int j = Math.max(0, q[i] - 2); j < i; j++) {
                if (q[j] > q[i]) bribes++;          // a larger number in front: one bribe
            }
        }
        return bribes;
    }
}`,
      js: String.raw`function minimumBribes(q) {
  let bribes = 0;
  for (let i = 0; i < q.length; i++) {
    if (q[i] - (i + 1) > 2) return -1;      // more than two places ahead of the starting spot
    // Whoever overtook q[i] has a larger number and cannot stand before index q[i] - 2.
    for (let j = Math.max(0, q[i] - 2); j < i; j++) {
      if (q[j] > q[i]) bribes++;            // a larger number in front: one bribe
    }
  }
  return bribes;
}`,
    },
    slow: String.raw`function minimumBribes(q) {
  const n = q.length;
  for (let i = 0; i < n; i++) {
    if (q[i] - (i + 1) > 2) return -1;
  }
  let bribes = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < i; j++) {
      if (q[j] > q[i]) bribes++;
    }
  }
  return bribes;
}`,
  },

  {
    id: 'lc128',
    title: 'Longest Consecutive Sequence',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-inplace',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/longest-consecutive-sequence/' }],
    needs: 'HashSet',
    statement: [
      'Given an unsorted array of integers `nums`, return the length of the longest run of consecutive values it contains. A run is a set of values such as 5, 6, 7, 8, where each is one more than the one before.',
      'The values of a run can sit anywhere in the array, in any order. A value that appears several times counts once.',
      'Aim for O(n) time. Sorting also gives the right answer, but it costs O(n log n).',
    ],
    examples: [
      { args: [[9, 1, 4, 7, 3, 2, 8]], expected: 4, explain: 'The values 1, 2, 3, 4 form the longest run. 7, 8, 9 is a run of three.' },
      { args: [[5, 5, 6]], expected: 2, explain: 'The repeated 5 counts once, so the run is 5, 6.' },
    ],
    constraints: ['0 <= nums.length <= 200000', '-1000000000 <= nums[i] <= 1000000000'],
    signature: { name: 'longestConsecutive', params: [{ name: 'nums', type: 'int[]' }], returns: 'int' },
    tests: [
      { args: [[]], expected: 0, note: 'empty array' },
      { args: [[7]], expected: 1, note: 'one number' },
      { args: [[4, 4, 4, 4]], expected: 1, note: 'all equal' },
      { args: [[10, 30, 20, 40]], expected: 1, note: 'no two values are neighbours' },
      { args: [[1, 2, 0, 1]], expected: 3, note: 'a duplicate inside the run counts once' },
      { args: [[0, -1, 1, -2, -3]], expected: 5, note: 'a run that crosses zero' },
      { args: [[5, 3, 1, 4, 2]], expected: 5, note: 'the whole array is one run, out of order' },
      { args: [[4, 2, 2, 3, 10, 11, 12, 13, 1, 12]], expected: 4, note: 'two runs of the same length, with duplicates' },
      { args: [[1000000000, 999999999, -1000000000, -999999999, -999999998]], expected: 3, note: 'values at both ends of the range' },
    ],
    scale: [
      { label: 'n = 200,000: the numbers 1 to n in random order, one long run', make: (g) => [g.perm(200000)] },
      {
        label: 'n = 200,000: 100,000 copies of 1, then 2 up to 100,001',
        make: () => [Array.from({ length: 200000 }, (_, i) => (i < 100000 ? 1 : i - 99998))],
      },
      { label: 'n = 200,000 random values from -1,000,000,000 to 1,000,000,000', make: (g) => [g.ints(200000, -1000000000, 1000000000)] },
    ],
    target: { time: 'O(n)', space: 'O(n)' },
    ladder: [
      {
        name: 'Count upward from every number',
        time: 'O(n^2)',
        space: 'O(n)',
        idea: 'Put the numbers in a HashSet. From each number, keep asking whether the next one is present. One long run is then counted again from every one of its members.',
      },
      {
        name: 'Sort, then scan',
        time: 'O(n log n)',
        space: 'O(1) extra',
        idea: 'After sorting, a run is a stretch where each value is one more than the value before it. Skip equal neighbours and restart the count at every gap.',
      },
      {
        name: 'HashSet, count only from the start of a run',
        time: 'O(n)',
        space: 'O(n)',
        idea: 'A number x starts a run only when x - 1 is not in the set. Count upward from those numbers alone, so each run is walked once.',
      },
    ],
    hints: [
      'Only start counting from a number that has no number one smaller than it. Why does that keep it O(n)?',
      'Loop over the set, not over the array. What goes wrong with the array when the first number of a long run appears thousands of times?',
    ],
    why: 'Every run has exactly one smallest number, and it is the only member whose predecessor is missing from the set. Counting upward only from those numbers walks each run once, so every number is visited by at most one count and the inner loop adds up to n steps over the whole pass. The set answers each "is it present" question in O(1) on average and drops duplicates, so a repeated value cannot start the same count twice.',
    solutions: {
      java: String.raw`class Solution {
    public int longestConsecutive(int[] nums) {
        HashSet<Integer> seen = new HashSet<>();
        for (int x : nums) seen.add(x);
        int best = 0;
        for (int x : seen) {                      // loop over the set, so a repeated value is tried once
            if (seen.contains(x - 1)) continue;   // not the start of a run: a smaller number will count it
            int end = x;
            while (seen.contains(end + 1)) end++;
            best = Math.max(best, end - x + 1);
        }
        return best;
    }
}`,
      js: String.raw`function longestConsecutive(nums) {
  const seen = new Set(nums);
  let best = 0;
  for (const x of seen) {               // loop over the set, so a repeated value is tried once
    if (seen.has(x - 1)) continue;      // not the start of a run: a smaller number will count it
    let end = x;
    while (seen.has(end + 1)) end++;
    best = Math.max(best, end - x + 1);
  }
  return best;
}`,
    },
    slow: String.raw`function longestConsecutive(nums) {
  const seen = new Set(nums);
  let best = 0;
  for (const x of nums) {
    let length = 1;
    while (seen.has(x + length)) length++;
    best = Math.max(best, length);
  }
  return best;
}`,
  },

  {
    id: 'lc41',
    title: 'First Missing Positive',
    difficulty: 'Hard',
    concept: 'arrays',
    pattern: 'arr-inplace',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/first-missing-positive/' }],
    statement: [
      'Given an unsorted array of integers `nums`, return the smallest positive integer that does not appear in it. Positive means 1 or more.',
      'The array can hold negative numbers, zeros, duplicates and values far larger than its length.',
      'Solve it in O(n) time with constant extra memory: no HashSet and no second array. The function may reorder or overwrite `nums`; only the returned number is checked.',
    ],
    examples: [
      { args: [[4, -2, 1, 3]], expected: 2, explain: '1 is present and 2 is not.' },
      { args: [[2, 3, 1]], expected: 4, explain: '1, 2 and 3 are all present, so the answer is one more than the length.' },
      { args: [[10, 20, 30]], expected: 1, explain: 'Every value is too large to matter. 1 is missing.' },
    ],
    constraints: ['1 <= nums.length <= 200000', '-2^31 <= nums[i] <= 2^31 - 1'],
    signature: { name: 'firstMissingPositive', params: [{ name: 'nums', type: 'int[]' }], returns: 'int' },
    tests: [
      { args: [[1]], expected: 2, note: 'one item, and it is 1' },
      { args: [[2]], expected: 1, note: 'one item that is not 1' },
      { args: [[0, -1, -2]], expected: 1, note: 'nothing positive at all' },
      { args: [[1, 2, 3, 4, 5]], expected: 6, note: '1 to n all present and already in place' },
      { args: [[2, 1]], expected: 3, note: 'one swap puts both values home' },
      { args: [[1, 1]], expected: 2, note: 'a duplicate must not loop forever' },
      { args: [[2, 2, 2]], expected: 1, note: 'copies of a value whose home is taken' },
      { args: [[3, 1, 2, 5, 5, 7]], expected: 4, note: 'a gap in the middle, a duplicate and a value larger than n' },
      { args: [[2147483647, -2147483648, 1, 2]], expected: 3, note: 'values at the int limits' },
    ],
    scale: [
      { label: 'n = 200,000: the numbers 1 to n in random order', make: (g) => [g.perm(200000)] },
      {
        label: 'n = 200,000: 1 to n in random order, but 150,000 is replaced by a second 7',
        make: (g) => {
          const nums = g.perm(200000)
          nums[nums.indexOf(150000)] = 7
          return [nums]
        },
      },
      { label: 'n = 200,000 random values from -200,000 to 200,000', make: (g) => [g.ints(200000, -200000, 200000)] },
    ],
    target: { time: 'O(n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Try 1, 2, 3 and so on',
        time: 'O(n^2)',
        space: 'O(1)',
        idea: 'For each candidate starting at 1, scan the whole array for it. The first candidate that is not found is the answer.',
      },
      {
        name: 'Sort, then walk',
        time: 'O(n log n)',
        space: 'O(1) extra',
        idea: 'After sorting, walk the array with a counter that starts at 1 and goes up each time it meets its own value. Where it stops rising is the answer.',
      },
      {
        name: 'A table of seen values',
        time: 'O(n)',
        space: 'O(n)',
        idea: 'Mark each value between 1 and n in a boolean array, then return the first number that is not marked. Fast, but the table breaks the memory rule.',
      },
      {
        name: 'Use the array as its own table',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'Swap every value v between 1 and n into index v - 1. Afterwards the first index i that does not hold i + 1 gives the answer.',
      },
    ],
    hints: [
      'The answer is between 1 and n+1. Can you use the array\'s own indexes as the \'seen\' marks?',
      'Try to get each value v into index v - 1 by swapping. Which values should you leave where they are?',
      'A swap brings a new value to the current index, so deal with that one before moving on. What stops the loop when the target index already holds the same value?',
    ],
    why: 'With n values the answer is at most n + 1, so only the values 1 to n matter, and each of them has a home: index v - 1. After the swaps, every value from 1 to n that occurs in the array sits at its home, so the first index that does not hold its own number names the smallest missing value. Each swap puts one more value home for good, so there are at most n swaps in total even though the loops are nested.',
    solutions: {
      java: String.raw`class Solution {
    public int firstMissingPositive(int[] nums) {
        int n = nums.length;
        for (int i = 0; i < n; i++) {
            // Send the value v to index v - 1, then deal with whatever came back to index i.
            // The last test stops the loop when that home already holds v, as it does for a duplicate.
            while (nums[i] > 0 && nums[i] <= n && nums[nums[i] - 1] != nums[i]) {
                int home = nums[i] - 1;
                int t = nums[home];
                nums[home] = nums[i];
                nums[i] = t;
            }
        }
        for (int i = 0; i < n; i++) {
            if (nums[i] != i + 1) return i + 1;   // the first index that does not hold its own number
        }
        return n + 1;
    }
}`,
      js: String.raw`function firstMissingPositive(nums) {
  const n = nums.length;
  for (let i = 0; i < n; i++) {
    // Send the value v to index v - 1, then deal with whatever came back to index i.
    // The last test stops the loop when that home already holds v, as it does for a duplicate.
    while (nums[i] > 0 && nums[i] <= n && nums[nums[i] - 1] !== nums[i]) {
      const home = nums[i] - 1;
      const t = nums[home];
      nums[home] = nums[i];
      nums[i] = t;
    }
  }
  for (let i = 0; i < n; i++) {
    if (nums[i] !== i + 1) return i + 1;   // the first index that does not hold its own number
  }
  return n + 1;
}`,
    },
    slow: String.raw`function firstMissingPositive(nums) {
  for (let candidate = 1; ; candidate++) {
    let found = false;
    for (let i = 0; i < nums.length; i++) {
      if (nums[i] === candidate) {
        found = true;
        break;
      }
    }
    if (!found) return candidate;
  }
}`,
  },

  {
    id: 'lc56',
    title: 'Merge Intervals',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-sorting',
    links: [
      { site: 'LeetCode', url: 'https://leetcode.com/problems/merge-intervals/' },
      { site: 'GeeksforGeeks', url: 'https://www.geeksforgeeks.org/problems/overlapping-intervals--170633/1' },
    ],
    statement: [
      'Each entry of `intervals` is a pair `[start, end]` that covers every point from `start` to `end`, both included. Merge all the intervals that overlap, and return the intervals that are left: together they cover exactly the same points, and no two of them overlap.',
      'Two intervals that share only an end point overlap as well: `[1, 4]` and `[4, 6]` merge into `[1, 6]`.',
      'The input can come in any order. Return the merged intervals sorted by `start`.',
    ],
    examples: [
      {
        args: [
          [
            [2, 5],
            [12, 14],
            [4, 9],
          ],
        ],
        expected: [
          [2, 9],
          [12, 14],
        ],
        explain: '[2, 5] and [4, 9] overlap and become [2, 9]. Nothing reaches [12, 14].',
      },
      {
        args: [
          [
            [1, 4],
            [4, 6],
          ],
        ],
        expected: [[1, 6]],
        explain: 'The two intervals share the point 4, so they merge.',
      },
    ],
    constraints: ['1 <= intervals.length <= 100000', 'intervals[i] is a pair [start, end]', '0 <= start <= end <= 1000000000'],
    signature: { name: 'merge', params: [{ name: 'intervals', type: 'int[][]' }], returns: 'int[][]' },
    tests: [
      { args: [[[3, 7]]], expected: [[3, 7]], note: 'one interval' },
      {
        args: [
          [
            [5, 6],
            [1, 2],
            [3, 4],
          ],
        ],
        expected: [
          [1, 2],
          [3, 4],
          [5, 6],
        ],
        note: 'unsorted input, nothing overlaps: 2 and 3 are neighbours but share no point',
      },
      {
        args: [
          [
            [1, 10],
            [2, 3],
            [4, 5],
          ],
        ],
        expected: [[1, 10]],
        note: 'one interval holds the others: the end must not shrink',
      },
      {
        args: [
          [
            [1, 4],
            [0, 4],
          ],
        ],
        expected: [[0, 4]],
        note: 'the later interval starts earlier',
      },
      {
        args: [
          [
            [2, 3],
            [2, 3],
            [2, 3],
          ],
        ],
        expected: [[2, 3]],
        note: 'identical intervals',
      },
      {
        args: [
          [
            [0, 0],
            [1, 1],
            [0, 0],
          ],
        ],
        expected: [
          [0, 0],
          [1, 1],
        ],
        note: 'single points',
      },
      {
        args: [
          [
            [4, 8],
            [1, 3],
            [7, 9],
            [2, 5],
          ],
        ],
        expected: [[1, 9]],
        note: 'a chain: each interval overlaps only the next one',
      },
      {
        args: [
          [
            [9, 11],
            [1, 3],
            [20, 24],
            [2, 7],
            [23, 30],
          ],
        ],
        expected: [
          [1, 7],
          [9, 11],
          [20, 30],
        ],
        note: 'several separate groups',
      },
      {
        args: [
          [
            [0, 1000000000],
            [5, 6],
            [1000000000, 1000000000],
          ],
        ],
        expected: [[0, 1000000000]],
        note: 'the largest values',
      },
    ],
    scale: [
      {
        label: 'n = 100,000 short intervals with starts up to 1,000,000',
        make: (g) => [
          Array.from({ length: 100000 }, () => {
            const start = g.int(0, 1000000)
            return [start, start + g.int(0, 10)]
          }),
        ],
      },
      {
        label: 'n = 100,000 intervals [i, i + 1] in random order: all of them merge into one',
        make: (g) => [g.shuffle(Array.from({ length: 100000 }, (_, i) => [i, i + 1]))],
      },
      {
        label: 'n = 100,000 intervals of mixed length with values up to 1,000,000,000',
        make: (g) => [
          Array.from({ length: 100000 }, () => {
            const start = g.int(0, 1000000000)
            return [start, Math.min(1000000000, start + g.int(0, 20000))]
          }),
        ],
      },
    ],
    target: { time: 'O(n log n)', space: 'O(n) for the returned list' },
    ladder: [
      {
        name: 'Add the intervals one at a time',
        time: 'O(n^2)',
        space: 'O(n)',
        idea: 'Keep a list of merged intervals. For each new interval, go through the whole list, swallow every entry it overlaps and put the grown interval back. Sort the list at the end.',
      },
      {
        name: 'Sort by start, then one sweep',
        time: 'O(n log n)',
        space: 'O(n) for the returned list',
        idea: 'Once the intervals are sorted by start, anything that overlaps the interval being built comes right after it. Stretch its end while the next start is not past it, and close it at the first gap.',
      },
    ],
    hints: [
      'After sorting by start, when do two neighbouring intervals overlap? What\'s the new end?',
      'The new end is not always the end of the later interval. Think of a long interval followed by a short one that lies inside it.',
    ],
    why: 'After sorting by start, every interval still to come starts at or after the start of the one being built. So it overlaps the open interval exactly when its start is not past the current end, and once one interval starts beyond that end, all later ones do too. That is why a single open interval is enough, and why closing it at the first gap is final. The end only ever grows, by taking the larger of the two ends, which covers an interval that lies inside the open one.',
    solutions: {
      java: String.raw`class Solution {
    public int[][] merge(int[][] intervals) {
        Arrays.sort(intervals, (a, b) -> Integer.compare(a[0], b[0]));
        ArrayList<int[]> merged = new ArrayList<>();
        int start = intervals[0][0], end = intervals[0][1];
        for (int i = 1; i < intervals.length; i++) {
            if (intervals[i][0] <= end) {
                end = Math.max(end, intervals[i][1]);    // overlaps or touches: stretch the open interval
            } else {
                merged.add(new int[] { start, end });    // a gap: nothing later can reach back, so close it
                start = intervals[i][0];
                end = intervals[i][1];
            }
        }
        merged.add(new int[] { start, end });
        return merged.toArray(new int[merged.size()][]);
    }
}`,
      js: String.raw`function merge(intervals) {
  intervals.sort((a, b) => a[0] - b[0]);
  const merged = [];
  let start = intervals[0][0], end = intervals[0][1];
  for (let i = 1; i < intervals.length; i++) {
    if (intervals[i][0] <= end) {
      end = Math.max(end, intervals[i][1]);    // overlaps or touches: stretch the open interval
    } else {
      merged.push([start, end]);               // a gap: nothing later can reach back, so close it
      start = intervals[i][0];
      end = intervals[i][1];
    }
  }
  merged.push([start, end]);
  return merged;
}`,
    },
    slow: String.raw`function merge(intervals) {
  let merged = [];
  for (const interval of intervals) {
    let start = interval[0], end = interval[1];
    const kept = [];
    for (const other of merged) {
      if (other[1] < start || other[0] > end) {
        kept.push(other);
      } else {
        start = Math.min(start, other[0]);
        end = Math.max(end, other[1]);
      }
    }
    kept.push([start, end]);
    merged = kept;
  }
  return merged.sort((a, b) => a[0] - b[0]);
}`,
  },

  {
    id: 'lc57',
    title: 'Insert Interval',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-sorting',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/insert-interval/' }],
    statement: [
      'The list `intervals` holds pairs `[start, end]`. It is sorted by `start`, and no two of its intervals overlap or touch. Add the pair `newInterval` to the list.',
      'The result must still be sorted by `start` and still have no overlaps, so merge the new interval with every interval it overlaps. Intervals that share only an end point count as overlapping.',
      'Return the new list. You do not have to change `intervals` itself.',
    ],
    examples: [
      {
        args: [
          [
            [1, 2],
            [5, 8],
            [12, 15],
          ],
          [7, 10],
        ],
        expected: [
          [1, 2],
          [5, 10],
          [12, 15],
        ],
        explain: 'The new interval overlaps [5, 8] only. Together they cover 5 to 10.',
      },
      {
        args: [
          [
            [0, 1],
            [3, 4],
            [6, 7],
            [9, 10],
            [20, 30],
          ],
          [4, 9],
        ],
        expected: [
          [0, 1],
          [3, 10],
          [20, 30],
        ],
        explain: 'The new interval touches [3, 4] at 4 and [9, 10] at 9, and it covers [6, 7] in between. All four become [3, 10].',
      },
    ],
    constraints: [
      '0 <= intervals.length <= 100000',
      'intervals[i] and newInterval are pairs [start, end] with 0 <= start <= end <= 1000000000',
      'intervals is sorted by start, and no two of its intervals share a point',
    ],
    signature: {
      name: 'insert',
      params: [
        { name: 'intervals', type: 'int[][]' },
        { name: 'newInterval', type: 'int[]' },
      ],
      returns: 'int[][]',
    },
    tests: [
      { args: [[], [5, 7]], expected: [[5, 7]], note: 'empty list' },
      { args: [[[1, 5]], [2, 3]], expected: [[1, 5]], note: 'the new interval lies inside an existing one' },
      {
        args: [
          [
            [3, 5],
            [8, 9],
          ],
          [0, 1],
        ],
        expected: [
          [0, 1],
          [3, 5],
          [8, 9],
        ],
        note: 'goes before everything',
      },
      {
        args: [
          [
            [3, 5],
            [8, 9],
          ],
          [10, 12],
        ],
        expected: [
          [3, 5],
          [8, 9],
          [10, 12],
        ],
        note: 'goes after everything',
      },
      {
        args: [
          [
            [1, 2],
            [6, 9],
          ],
          [3, 4],
        ],
        expected: [
          [1, 2],
          [3, 4],
          [6, 9],
        ],
        note: 'fits in a gap, nothing merges',
      },
      {
        args: [
          [
            [1, 2],
            [4, 5],
          ],
          [3, 3],
        ],
        expected: [
          [1, 2],
          [3, 3],
          [4, 5],
        ],
        note: 'a single point in a gap: neighbouring numbers share no point',
      },
      {
        args: [
          [
            [2, 3],
            [5, 6],
            [8, 9],
          ],
          [0, 100],
        ],
        expected: [[0, 100]],
        note: 'covers every interval',
      },
      {
        args: [
          [
            [1, 3],
            [6, 9],
          ],
          [3, 6],
        ],
        expected: [[1, 9]],
        note: 'touches the end of one interval and the start of the next',
      },
      {
        args: [
          [
            [0, 5],
            [999999990, 1000000000],
          ],
          [7, 999999990],
        ],
        expected: [
          [0, 5],
          [7, 1000000000],
        ],
        note: 'the largest values, merging with the last interval only',
      },
    ],
    scale: [
      {
        label: 'n = 100,000 intervals, and the new one overlaps all but the first and last 1,000',
        make: (g) => {
          const points = g.increasing(200000, 0, 10)
          const intervals = Array.from({ length: 100000 }, (_, i) => [points[2 * i], points[2 * i + 1]])
          return [intervals, [points[2001], points[197998]]]
        },
      },
      {
        label: 'n = 90,000 intervals, and the new one is a single point in a gap near the middle',
        make: (g) => {
          const points = g.increasing(180000, 0, 10).map((p) => 3 * p)
          const intervals = Array.from({ length: 90000 }, (_, i) => [points[2 * i], points[2 * i + 1]])
          return [intervals, [points[90001] + 1, points[90001] + 1]]
        },
      },
    ],
    target: { time: 'O(n)', space: 'O(n) for the returned list' },
    ladder: [
      {
        name: 'Delete the overlapped intervals one by one',
        time: 'O(n^2)',
        space: 'O(n)',
        idea: 'Copy the list. Merge each interval that overlaps the new one into it and remove that interval from the list, then insert the grown interval. Every removal shifts the rest of the list, so a new interval that covers many costs n steps per removal.',
      },
      {
        name: 'Add it, sort, merge again',
        time: 'O(n log n)',
        space: 'O(n)',
        idea: 'Append the new interval and run Merge Intervals on the result. Correct, but it throws away the fact that the list was already sorted.',
      },
      {
        name: 'Three parts in one pass',
        time: 'O(n)',
        space: 'O(n) for the returned list',
        idea: 'Copy the intervals that end before the new one starts. Fold every interval that overlaps into the new one and add it. Then copy the rest unchanged.',
      },
    ],
    hints: [
      'Split the work into three parts: intervals before the new one, ones that overlap it, ones after.',
      'An interval lies completely before the new one when its end is smaller than the new start. What is the matching test for the first interval that lies completely after it?',
      'While intervals overlap, keep one merged interval: the smaller of the two starts and the larger of the two ends.',
    ],
    why: 'The list is sorted and its intervals share no points, so both the starts and the ends go up from left to right. That puts the intervals that end before the new one starts in one block at the front, and the intervals that start after it ends in one block at the back. Everything in between overlaps the new interval, and their union with it is one interval from the smallest start to the largest end. Each interval is looked at once, so the pass is O(n).',
    solutions: {
      java: String.raw`class Solution {
    public int[][] insert(int[][] intervals, int[] newInterval) {
        ArrayList<int[]> res = new ArrayList<>();
        int n = intervals.length, i = 0;
        int start = newInterval[0], end = newInterval[1];
        while (i < n && intervals[i][1] < start) res.add(intervals[i++]);   // ends before the new one starts
        while (i < n && intervals[i][0] <= end) {                           // overlaps: fold it into the new interval
            start = Math.min(start, intervals[i][0]);
            end = Math.max(end, intervals[i][1]);
            i++;
        }
        res.add(new int[] { start, end });
        while (i < n) res.add(intervals[i++]);                              // starts after the new one ends
        return res.toArray(new int[res.size()][]);
    }
}`,
      js: String.raw`function insert(intervals, newInterval) {
  const res = [];
  const n = intervals.length;
  let start = newInterval[0], end = newInterval[1];
  let i = 0;
  while (i < n && intervals[i][1] < start) res.push(intervals[i++]);   // ends before the new one starts
  while (i < n && intervals[i][0] <= end) {                            // overlaps: fold it into the new interval
    start = Math.min(start, intervals[i][0]);
    end = Math.max(end, intervals[i][1]);
    i++;
  }
  res.push([start, end]);
  while (i < n) res.push(intervals[i++]);                              // starts after the new one ends
  return res;
}`,
    },
    slow: String.raw`function insert(intervals, newInterval) {
  const list = intervals.slice();
  let start = newInterval[0], end = newInterval[1];
  let i = 0;
  while (i < list.length && list[i][1] < start) i++;
  while (i < list.length && list[i][0] <= end) {
    start = Math.min(start, list[i][0]);
    end = Math.max(end, list[i][1]);
    list.splice(i, 1);
  }
  list.splice(i, 0, [start, end]);
  return list;
}`,
  },

  {
    id: 'gfg-minimum-platforms',
    title: 'Minimum Platforms',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-sorting',
    links: [{ site: 'GeeksforGeeks', url: 'https://www.geeksforgeeks.org/problems/minimum-platforms-1587115620/1' }],
    statement: [
      'A station has the timetable for one day: train i arrives at `arr[i]` and leaves at `dep[i]`. Times are whole numbers on a 24-hour clock, written without the colon, so 9:05 is 905 and 18:30 is 1830.',
      'A train keeps its platform from the minute it arrives up to and including the minute it leaves. So a train that arrives in the same minute another one leaves cannot take over that platform: it needs its own.',
      'Return the smallest number of platforms that lets every train stop without waiting. The trains are not listed in time order.',
    ],
    examples: [
      {
        args: [
          [900, 915, 1030],
          [930, 1000, 1100],
        ],
        expected: 2,
        explain: 'At 9:15 the first train is still there, so two platforms are in use. The third train arrives after both have left.',
      },
      {
        args: [
          [900, 930],
          [930, 1000],
        ],
        expected: 2,
        explain: 'The second train arrives in the minute the first one leaves, so it cannot use the same platform.',
      },
    ],
    constraints: [
      '1 <= arr.length <= 100000, and dep has the same length',
      '0 <= arr[i] <= dep[i] <= 2359',
      'every time is a real clock time: its last two digits are 59 or less',
    ],
    signature: {
      name: 'minPlatforms',
      params: [
        { name: 'arr', type: 'int[]' },
        { name: 'dep', type: 'int[]' },
      ],
      returns: 'int',
    },
    tests: [
      { args: [[900], [910]], expected: 1, note: 'one train' },
      {
        args: [
          [900, 1000],
          [930, 1030],
        ],
        expected: 1,
        note: 'the second arrives after the first has left',
      },
      {
        args: [
          [700, 700, 700],
          [700, 700, 700],
        ],
        expected: 3,
        note: 'three trains that arrive and leave in the same minute',
      },
      {
        args: [
          [1200, 800, 1000],
          [1300, 1230, 1100],
        ],
        expected: 2,
        note: 'trains not listed in time order',
      },
      {
        args: [
          [100, 200, 300, 400],
          [2300, 2200, 2100, 2000],
        ],
        expected: 4,
        note: 'every train is still there when the next one arrives',
      },
      {
        args: [
          [0, 100, 200],
          [59, 159, 259],
        ],
        expected: 1,
        note: 'each train leaves one minute before the next arrives',
      },
      {
        args: [
          [600, 615, 620, 700, 1305],
          [640, 630, 715, 720, 1310],
        ],
        expected: 3,
        note: 'the busiest moment comes early, then the count drops',
      },
      {
        args: [
          [0, 2359],
          [0, 2359],
        ],
        expected: 1,
        note: 'the first and the last minute of the day',
      },
      {
        args: [
          [500, 500, 600],
          [600, 550, 700],
        ],
        expected: 2,
        note: 'equal arrival times, and an arrival that meets a departure',
      },
    ],
    scale: [
      {
        label: 'n = 100,000 trains at random times of the day',
        make: (g) => {
          const arr: number[] = []
          const dep: number[] = []
          for (let i = 0; i < 100000; i++) {
            const a = g.int(0, 23) * 100 + g.int(0, 59)
            const b = g.int(0, 23) * 100 + g.int(0, 59)
            arr.push(Math.min(a, b))
            dep.push(Math.max(a, b))
          }
          return [arr, dep]
        },
      },
      {
        label: 'n = 100,000 trains that each stay ten minutes or less',
        make: (g) => {
          const arr: number[] = []
          const dep: number[] = []
          for (let i = 0; i < 100000; i++) {
            const a = g.int(0, 23) * 100 + g.int(0, 49)
            arr.push(a)
            dep.push(a + g.int(0, 10))
          }
          return [arr, dep]
        },
      },
    ],
    target: { time: 'O(n log n)', space: 'O(1) extra' },
    ladder: [
      {
        name: 'Count the trains present at each arrival',
        time: 'O(n^2)',
        space: 'O(1)',
        idea: 'The busiest moment is always a minute in which some train arrives. For each arrival, count the trains that have arrived by then and have not left before it. The largest count is the answer.',
      },
      {
        name: 'Sort both lists, then walk them like a merge',
        time: 'O(n log n)',
        space: 'O(1) extra',
        idea: 'Sort the arrivals and the departures on their own. Walk both in time order with one counter: the next arrival adds a platform, and a departure that comes strictly before it frees one. Remember the highest count.',
      },
    ],
    hints: [
      'Sort arrivals and departures separately. Walk both like a merge. When does the platform count go up, and when down?',
      'When an arrival and a departure fall in the same minute, which of the two must be handled first to keep the rule about sharing a platform?',
    ],
    why: 'The number of platforms in use at any moment is the number of arrivals so far minus the number of departures strictly before that moment. Which train a departure belongs to does not change that count, so the two lists can be sorted on their own. The count only rises at an arrival, so checking it after every arrival finds the busiest moment. Taking the arrival first on a tie keeps the departing train on its platform for that minute, as the rule requires.',
    solutions: {
      java: String.raw`class Solution {
    public int minPlatforms(int[] arr, int[] dep) {
        Arrays.sort(arr);
        Arrays.sort(dep);
        int n = arr.length;
        int i = 0, j = 0, inUse = 0, best = 0;
        while (i < n) {
            if (arr[i] <= dep[j]) {     // an arrival is next; on a tie it still needs its own platform
                inUse++;
                best = Math.max(best, inUse);
                i++;
            } else {                    // a train left strictly before the next arrival: one platform is free again
                inUse--;
                j++;
            }
        }
        return best;
    }
}`,
      js: String.raw`function minPlatforms(arr, dep) {
  arr.sort((a, b) => a - b);
  dep.sort((a, b) => a - b);
  const n = arr.length;
  let i = 0, j = 0, inUse = 0, best = 0;
  while (i < n) {
    if (arr[i] <= dep[j]) {     // an arrival is next; on a tie it still needs its own platform
      inUse++;
      best = Math.max(best, inUse);
      i++;
    } else {                    // a train left strictly before the next arrival: one platform is free again
      inUse--;
      j++;
    }
  }
  return best;
}`,
    },
    slow: String.raw`function minPlatforms(arr, dep) {
  let best = 0;
  for (let i = 0; i < arr.length; i++) {
    let here = 0;
    for (let j = 0; j < arr.length; j++) {
      if (arr[j] <= arr[i] && arr[i] <= dep[j]) here++;
    }
    best = Math.max(best, here);
  }
  return best;
}`,
  },

  {
    id: 'lc215',
    title: 'Kth Largest Element in an Array',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-sorting',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/kth-largest-element-in-an-array/' }],
    statement: [
      'Given an array of integers `nums` and a number `k`, return the value that would sit at position `k` if the array were sorted from largest to smallest. Positions count from 1, so `k = 1` asks for the largest value.',
      'Equal values each take up a position of their own. In `[5, 5, 4]` the 2nd largest is 5 and the 3rd largest is 4.',
      'Sorting the whole array works, but the goal is O(n) time on average without a full sort. The function may reorder `nums`.',
    ],
    examples: [
      { args: [[7, 2, 9, 4, 1], 2], expected: 7, explain: 'From largest to smallest the values are 9, 7, 4, 2, 1. The 2nd is 7.' },
      { args: [[4, 4, 1, 6, 6, 2], 3], expected: 4, explain: 'From largest to smallest: 6, 6, 4, 4, 2, 1. Both 6s count, so the 3rd is 4.' },
    ],
    constraints: ['1 <= k <= nums.length <= 200000', '-2^31 <= nums[i] <= 2^31 - 1'],
    signature: {
      name: 'findKthLargest',
      params: [
        { name: 'nums', type: 'int[]' },
        { name: 'k', type: 'int' },
      ],
      returns: 'int',
    },
    tests: [
      { args: [[5], 1], expected: 5, note: 'one item' },
      { args: [[2, 1], 2], expected: 1, note: 'k = n asks for the smallest' },
      { args: [[1, 2, 3, 4, 5], 1], expected: 5, note: 'k = 1 on input that is already sorted' },
      { args: [[5, 4, 3, 2, 1], 4], expected: 2, note: 'descending input' },
      { args: [[7, 7, 7, 7], 3], expected: 7, note: 'all equal' },
      { args: [[3, 1, 3, 2, 3, 1], 4], expected: 2, note: 'the answer lies just past a block of equal values' },
      { args: [[-1, -5, -3], 2], expected: -3, note: 'negatives' },
      { args: [[2147483647, -2147483648, 0], 2], expected: 0, note: 'values at the int limits, where comparing by subtraction overflows' },
      { args: [[9, 3, 8, 3, 6, 1, 6, 4, 2], 5], expected: 4, note: 'the middle value of an unsorted array with duplicates' },
    ],
    scale: [
      { label: 'n = 200,000, every value the same, k = 100,000', make: () => [new Array<number>(200000).fill(7), 100000] },
      { label: 'n = 200,000, only five different values, k = 100,000', make: (g) => [g.ints(200000, 1, 5), 100000] },
      { label: 'n = 200,000 in ascending order, k = 100,000', make: (g) => [g.sorted(200000, -1000000000, 1000000000), 100000] },
    ],
    target: { time: 'O(n) on average', space: 'O(1)' },
    ladder: [
      {
        name: 'Sort everything',
        time: 'O(n log n)',
        space: 'O(1) extra',
        idea: 'Sort ascending and read index n - k. It does far more ordering than one position needs.',
      },
      {
        name: 'A min-heap of size k',
        time: 'O(n log k)',
        space: 'O(k)',
        idea: 'Keep the k largest values seen so far in a min-heap. When the heap grows past k, drop its smallest value. At the end the top of the heap is the answer.',
      },
      {
        name: 'Quickselect, last value as pivot, two regions',
        time: 'O(n) on average, O(n^2) on sorted or equal input',
        space: 'O(1)',
        idea: 'Partition as quicksort does, then continue only on the side that holds index n - k. A fixed pivot removes just one value per round on sorted input, and so does a two-way split when many values are equal.',
      },
      {
        name: 'Quickselect, random pivot, three regions',
        time: 'O(n) on average',
        space: 'O(1)',
        idea: 'Pick the pivot at random and split into smaller, equal and larger, as in Sort Colors. A random pivot has no bad input order, and a block of equal values is finished in one round.',
      },
    ],
    hints: [
      'In ascending order the answer sits at index n - k. Does the rest of the array have to be sorted for you to know what belongs there?',
      'Partition around a pivot as quicksort does. Afterwards the pivot is at its final index, so which side can you throw away?',
      'Think about 200,000 equal values. How many of them does one partition remove if it only splits into "smaller" and "the rest"? A third region for values equal to the pivot fixes that.',
    ],
    why: 'After a partition, everything left of the equal block is smaller than the pivot and everything right of it is larger, so the block already sits at its final sorted indexes. If index n - k falls inside the block, the pivot is the answer; otherwise the answer lies on one known side, and the other side can be dropped without ever being sorted. A random pivot cuts the range to a fraction of its size on average, so the work adds up to about n + n/2 + n/4 and so on, which is O(n). The worst case is still O(n^2), but no fixed input can trigger it.',
    solutions: {
      java: String.raw`class Solution {
    public int findKthLargest(int[] nums, int k) {
        int target = nums.length - k;       // the index of the answer once the array is ascending
        int lo = 0, hi = nums.length - 1;
        while (true) {
            int pivot = nums[lo + (int) (Math.random() * (hi - lo + 1))];
            // Three regions, as in Sort Colors: smaller than the pivot, equal to it, larger.
            int lt = lo, i = lo, gt = hi;
            while (i <= gt) {
                if (nums[i] < pivot) swap(nums, lt++, i++);
                else if (nums[i] > pivot) swap(nums, i, gt--);
                else i++;
            }
            if (target < lt) hi = lt - 1;          // the answer is among the smaller values
            else if (target > gt) lo = gt + 1;     // the answer is among the larger values
            else return pivot;                     // index n - k falls inside the block of equal values
        }
    }

    private void swap(int[] a, int i, int j) {
        int t = a[i];
        a[i] = a[j];
        a[j] = t;
    }
}`,
      js: String.raw`function findKthLargest(nums, k) {
  const target = nums.length - k;       // the index of the answer once the array is ascending
  let lo = 0, hi = nums.length - 1;
  while (true) {
    const pivot = nums[lo + Math.floor(Math.random() * (hi - lo + 1))];
    // Three regions, as in Sort Colors: smaller than the pivot, equal to it, larger.
    let lt = lo, i = lo, gt = hi;
    while (i <= gt) {
      if (nums[i] < pivot) {
        [nums[lt], nums[i]] = [nums[i], nums[lt]];
        lt++;
        i++;
      } else if (nums[i] > pivot) {
        [nums[i], nums[gt]] = [nums[gt], nums[i]];
        gt--;
      } else {
        i++;
      }
    }
    if (target < lt) hi = lt - 1;          // the answer is among the smaller values
    else if (target > gt) lo = gt + 1;     // the answer is among the larger values
    else return pivot;                     // index n - k falls inside the block of equal values
  }
}`,
    },
    slow: String.raw`function findKthLargest(nums, k) {
  const target = nums.length - k;
  let lo = 0, hi = nums.length - 1;
  while (true) {
    const pivot = nums[hi];
    let store = lo;
    for (let i = lo; i < hi; i++) {
      if (nums[i] < pivot) {
        const t = nums[i];
        nums[i] = nums[store];
        nums[store] = t;
        store++;
      }
    }
    nums[hi] = nums[store];
    nums[store] = pivot;
    if (store === target) return pivot;
    if (store < target) lo = store + 1;
    else hi = store - 1;
  }
}`,
  },

  {
    id: 'lc48',
    title: 'Rotate Image',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-matrix',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/rotate-image/' }],
    statement: [
      'The square grid `matrix` has n rows and n columns. Turn it 90 degrees clockwise, in place: the top row becomes the right column, and the left column becomes the top row.',
      'Do not build a second grid. Move the values inside the one you are given, with constant extra memory.',
      'The function returns nothing; the judge reads `matrix` after the call.',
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
        expected: [
          [7, 4, 1],
          [8, 5, 2],
          [9, 6, 3],
        ],
        explain: 'The top row 1, 2, 3 is now the right column, read from top to bottom. The centre cell stays where it is.',
      },
      {
        args: [
          [
            [1, 2],
            [3, 4],
          ],
        ],
        expected: [
          [3, 1],
          [4, 2],
        ],
      },
    ],
    constraints: ['1 <= n <= 400, where matrix has n rows and n columns', '-2^31 <= matrix[i][j] <= 2^31 - 1'],
    signature: { name: 'rotate', params: [{ name: 'matrix', type: 'int[][]' }], returns: 'void' },
    answer: { from: 'arg', index: 0 },
    tests: [
      { args: [[[5]]], expected: [[5]], note: '1 x 1' },
      {
        args: [
          [
            [1, 2],
            [2, 1],
          ],
        ],
        expected: [
          [2, 1],
          [1, 2],
        ],
        note: 'a grid that equals its own transpose: the transpose alone changes nothing',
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
        expected: [
          [13, 9, 5, 1],
          [14, 10, 6, 2],
          [15, 11, 7, 3],
          [16, 12, 8, 4],
        ],
        note: 'even side: two rings and no centre cell',
      },
      {
        args: [
          [
            [1, 2, 3, 4, 5],
            [6, 7, 8, 9, 10],
            [11, 12, 13, 14, 15],
            [16, 17, 18, 19, 20],
            [21, 22, 23, 24, 25],
          ],
        ],
        expected: [
          [21, 16, 11, 6, 1],
          [22, 17, 12, 7, 2],
          [23, 18, 13, 8, 3],
          [24, 19, 14, 9, 4],
          [25, 20, 15, 10, 5],
        ],
        note: 'odd side: the centre cell stays',
      },
      {
        args: [
          [
            [1, 1, 1],
            [2, 2, 2],
            [3, 3, 3],
          ],
        ],
        expected: [
          [3, 2, 1],
          [3, 2, 1],
          [3, 2, 1],
        ],
        note: 'equal values within each row: rows turn into columns',
      },
      {
        args: [
          [
            [0, -1, 2],
            [-3, 4, -5],
            [6, -7, 8],
          ],
        ],
        expected: [
          [6, -3, 0],
          [-7, 4, -1],
          [8, -5, 2],
        ],
        note: 'negatives and a zero',
      },
      {
        args: [
          [
            [2147483647, -2147483648],
            [0, 1],
          ],
        ],
        expected: [
          [0, 2147483647],
          [1, -2147483648],
        ],
        note: 'values at the int limits',
      },
    ],
    scale: [
      { label: 'n = 400: 160,000 cells', make: (g) => [g.matrix(400, 400, -1000000, 1000000)] },
      { label: 'n = 399: an odd side with a centre cell', make: (g) => [g.matrix(399, 399, -1000000, 1000000)] },
    ],
    target: { time: 'O(n^2)', space: 'O(1)' },
    ladder: [
      {
        name: 'Copy into a second grid',
        time: 'O(n^2)',
        space: 'O(n^2)',
        idea: 'The cell at row r, column c moves to row c, column n - 1 - r. Write every cell to its new place in a spare grid, then copy the spare grid back.',
      },
      {
        name: 'Transpose, then reverse each row',
        time: 'O(n^2)',
        space: 'O(1)',
        idea: 'Swap every cell above the diagonal with its mirror below it, which turns rows into columns. Then reverse each row. Both steps only swap pairs of cells, so no spare grid is needed.',
      },
    ],
    hints: [
      'A 90 degree turn equals two simpler moves you already know. Try transpose, then something per row.',
      'When you transpose, swap only the cells above the diagonal with their mirrors. What happens if the loops visit every cell instead?',
    ],
    why: 'A clockwise turn sends the cell at row r, column c to row c, column n - 1 - r. The transpose sends it to row c, column r, and reversing that row then moves it from column r to column n - 1 - r, which is exactly where the turn wants it. Each of the two steps is a set of swaps between pairs of cells, so nothing is overwritten before it has been moved, and the only extra memory is one temporary value.',
    solutions: {
      java: String.raw`class Solution {
    public void rotate(int[][] matrix) {
        int n = matrix.length;
        // Transpose: swap each cell above the diagonal with its mirror below it.
        for (int r = 0; r < n; r++) {
            for (int c = r + 1; c < n; c++) {
                int t = matrix[r][c];
                matrix[r][c] = matrix[c][r];
                matrix[c][r] = t;
            }
        }
        // Reverse every row: column c becomes column n - 1 - c.
        for (int[] row : matrix) {
            for (int lo = 0, hi = n - 1; lo < hi; lo++, hi--) {
                int t = row[lo];
                row[lo] = row[hi];
                row[hi] = t;
            }
        }
    }
}`,
      js: String.raw`function rotate(matrix) {
  const n = matrix.length;
  // Transpose: swap each cell above the diagonal with its mirror below it.
  for (let r = 0; r < n; r++) {
    for (let c = r + 1; c < n; c++) {
      const t = matrix[r][c];
      matrix[r][c] = matrix[c][r];
      matrix[c][r] = t;
    }
  }
  // Reverse every row: column c becomes column n - 1 - c.
  for (const row of matrix) {
    for (let lo = 0, hi = n - 1; lo < hi; lo++, hi--) {
      const t = row[lo];
      row[lo] = row[hi];
      row[hi] = t;
    }
  }
}`,
    },
  },

  {
    id: 'lc73',
    title: 'Set Matrix Zeroes',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-matrix',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/set-matrix-zeroes/' }],
    statement: [
      'The grid `matrix` has m rows and n columns. Find every cell that holds 0 and set its whole row and its whole column to 0, in place.',
      'Only the zeros that are in the grid at the start count. A cell that becomes 0 because of this rule does not go on to clear its own row and column.',
      'The function returns nothing; the judge reads `matrix` after the call. Two extra arrays of marks make this easy; the goal is constant extra memory.',
    ],
    examples: [
      {
        args: [
          [
            [3, 4, 5],
            [6, 0, 7],
            [8, 9, 2],
          ],
        ],
        expected: [
          [3, 0, 5],
          [0, 0, 0],
          [8, 0, 2],
        ],
        explain: 'The only zero is in the middle, so the middle row and the middle column are cleared.',
      },
      {
        args: [
          [
            [1, 2, 3, 4],
            [5, 0, 7, 8],
            [9, 10, 11, 12],
            [13, 14, 15, 0],
          ],
        ],
        expected: [
          [1, 0, 3, 0],
          [0, 0, 0, 0],
          [9, 0, 11, 0],
          [0, 0, 0, 0],
        ],
        explain: 'Two zeros clear two rows and two columns. The cells that became 0 on the way do not clear anything more.',
      },
    ],
    constraints: ['1 <= m, 1 <= n and m * n <= 200000', '-2^31 <= matrix[i][j] <= 2^31 - 1'],
    signature: { name: 'setZeroes', params: [{ name: 'matrix', type: 'int[][]' }], returns: 'void' },
    answer: { from: 'arg', index: 0 },
    tests: [
      { args: [[[0]]], expected: [[0]], note: '1 x 1 holding a zero' },
      {
        args: [
          [
            [1, 2],
            [3, 4],
          ],
        ],
        expected: [
          [1, 2],
          [3, 4],
        ],
        note: 'no zeros: nothing changes',
      },
      { args: [[[1, 0, 3, 4]]], expected: [[0, 0, 0, 0]], note: 'a single row' },
      { args: [[[1], [2], [0], [4]]], expected: [[0], [0], [0], [0]], note: 'a single column' },
      {
        args: [
          [
            [1, 0, 3],
            [4, 5, 6],
          ],
        ],
        expected: [
          [0, 0, 0],
          [4, 0, 6],
        ],
        note: 'a zero in the first row: that row clears, the first column does not',
      },
      {
        args: [
          [
            [1, 2],
            [0, 4],
            [5, 6],
          ],
        ],
        expected: [
          [0, 2],
          [0, 0],
          [0, 6],
        ],
        note: 'a zero in the first column: that column clears, the first row does not',
      },
      {
        args: [
          [
            [0, 2, 3],
            [4, 5, 6],
            [7, 8, 9],
          ],
        ],
        expected: [
          [0, 0, 0],
          [0, 5, 6],
          [0, 8, 9],
        ],
        note: 'a zero in the top-left corner',
      },
      {
        args: [
          [
            [1, 0, 3],
            [0, 5, 6],
            [7, 8, 9],
          ],
        ],
        expected: [
          [0, 0, 0],
          [0, 0, 0],
          [0, 0, 9],
        ],
        note: 'zeros in the first row and the first column, but not in the corner',
      },
      {
        args: [
          [
            [-2147483648, 7, -1],
            [2147483647, 0, 3],
          ],
        ],
        expected: [
          [-2147483648, 0, -1],
          [0, 0, 0],
        ],
        note: 'values such as -1 and the int limits are data, not spare marks',
      },
    ],
    scale: [
      {
        label: '2 rows by 100,000 columns: zeros in about half of the second row, none in the first',
        make: (g) => [[g.ints(100000, 1, 9), g.ints(100000, 0, 1)]],
      },
      {
        label: '100,000 rows by 2 columns: zeros in about half of the second column, none in the first',
        make: (g) => [Array.from({ length: 100000 }, () => [g.int(1, 9), g.int(0, 1)])],
      },
      { label: '400 rows by 500 columns with about 40 zeros', make: (g) => [g.matrix(400, 500, 0, 4999)] },
    ],
    target: { time: 'O(m * n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Clear from a copy',
        time: 'O(m * n * (m + n))',
        space: 'O(m * n)',
        idea: 'Copy the grid so the original zeros stay visible. For every zero in the copy, clear that whole row and that whole column in the real grid.',
      },
      {
        name: 'One mark per row and per column',
        time: 'O(m * n)',
        space: 'O(m + n)',
        idea: 'First pass: note which rows and which columns hold a zero, in two boolean arrays. Second pass: clear every cell whose row or column is marked.',
      },
      {
        name: 'First row and first column hold the marks',
        time: 'O(m * n)',
        space: 'O(1)',
        idea: 'Keep the marks inside the grid: a zero at row r, column c puts a 0 at the start of row r and at the top of column c. Two booleans remember whether the first row and the first column had a zero of their own, and those two lines are cleared last.',
      },
    ],
    hints: [
      'To use O(1) space, could the first row and first column store the marks?',
      'The first row and the first column are data too. How will you remember whether they held a zero before you started writing marks into them?',
      'Clear the inner cells from the marks first. Why must the first row and the first column wait until the end?',
    ],
    why: 'A cell ends up 0 exactly when its row or its column held a zero at the start, so one mark per row and one per column is all the information needed. The first cell of each row and the top cell of each column can carry that mark: a cell that receives a mark sits in a row or column that is cleared anyway, so no data that matters is lost. The only marks that would collide are the ones for the first row and the first column themselves, which share the corner cell, so two separate booleans hold those. Clearing these two lines last keeps the marks readable until every inner cell has been decided.',
    solutions: {
      java: String.raw`class Solution {
    public void setZeroes(int[][] matrix) {
        int m = matrix.length, n = matrix[0].length;
        boolean firstRowZero = false, firstColZero = false;
        for (int c = 0; c < n; c++) if (matrix[0][c] == 0) firstRowZero = true;
        for (int r = 0; r < m; r++) if (matrix[r][0] == 0) firstColZero = true;
        // A zero inside the grid leaves a mark at the start of its row and at the top of its column.
        for (int r = 1; r < m; r++) {
            for (int c = 1; c < n; c++) {
                if (matrix[r][c] == 0) {
                    matrix[r][0] = 0;
                    matrix[0][c] = 0;
                }
            }
        }
        for (int r = 1; r < m; r++) {
            for (int c = 1; c < n; c++) {
                if (matrix[r][0] == 0 || matrix[0][c] == 0) matrix[r][c] = 0;
            }
        }
        // The first row and column held the marks, so they are cleared last, from the two saved answers.
        if (firstRowZero) for (int c = 0; c < n; c++) matrix[0][c] = 0;
        if (firstColZero) for (int r = 0; r < m; r++) matrix[r][0] = 0;
    }
}`,
      js: String.raw`function setZeroes(matrix) {
  const m = matrix.length, n = matrix[0].length;
  let firstRowZero = false, firstColZero = false;
  for (let c = 0; c < n; c++) if (matrix[0][c] === 0) firstRowZero = true;
  for (let r = 0; r < m; r++) if (matrix[r][0] === 0) firstColZero = true;
  // A zero inside the grid leaves a mark at the start of its row and at the top of its column.
  for (let r = 1; r < m; r++) {
    for (let c = 1; c < n; c++) {
      if (matrix[r][c] === 0) {
        matrix[r][0] = 0;
        matrix[0][c] = 0;
      }
    }
  }
  for (let r = 1; r < m; r++) {
    for (let c = 1; c < n; c++) {
      if (matrix[r][0] === 0 || matrix[0][c] === 0) matrix[r][c] = 0;
    }
  }
  // The first row and column held the marks, so they are cleared last, from the two saved answers.
  if (firstRowZero) for (let c = 0; c < n; c++) matrix[0][c] = 0;
  if (firstColZero) for (let r = 0; r < m; r++) matrix[r][0] = 0;
}`,
    },
    slow: String.raw`function setZeroes(matrix) {
  const m = matrix.length, n = matrix[0].length;
  const copy = matrix.map((row) => row.slice());
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) {
      if (copy[r][c] !== 0) continue;
      for (let j = 0; j < n; j++) matrix[r][j] = 0;
      for (let i = 0; i < m; i++) matrix[i][c] = 0;
    }
  }
}`,
  },

  {
    id: 'lc74',
    title: 'Search a 2D Matrix',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-matrix',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/search-a-2d-matrix/' }],
    statement: [
      'The grid `matrix` has m rows and n columns. Every row is sorted in ascending order, and the first value of each row is larger than the last value of the row above it.',
      'Return `true` if `target` is somewhere in the grid and `false` if it is not.',
      'Looking at every cell works, but the goal is O(log(m * n)) time: the number of cells you read should grow with the logarithm of the grid size.',
    ],
    examples: [
      {
        args: [
          [
            [2, 4, 6, 8],
            [11, 13, 17, 19],
            [23, 29, 31, 40],
          ],
          13,
        ],
        expected: true,
        explain: '13 is in the middle row.',
      },
      {
        args: [
          [
            [2, 4, 6, 8],
            [11, 13, 17, 19],
            [23, 29, 31, 40],
          ],
          9,
        ],
        expected: false,
        explain: '9 would have to sit between 8 and 11, at the break between two rows. It is not there.',
      },
    ],
    constraints: [
      '1 <= m, 1 <= n and m * n <= 200000',
      '-1000000000 <= matrix[i][j] <= 1000000000, and target lies in the same range',
      'read row after row, the values are strictly ascending',
    ],
    signature: {
      name: 'searchMatrix',
      params: [
        { name: 'matrix', type: 'int[][]' },
        { name: 'target', type: 'int' },
      ],
      returns: 'boolean',
    },
    tests: [
      { args: [[[5]], 5], expected: true, note: '1 x 1, found' },
      { args: [[[5]], 6], expected: false, note: '1 x 1, missing' },
      {
        args: [
          [
            [2, 4, 6, 8],
            [11, 13, 17, 19],
            [23, 29, 31, 40],
          ],
          2,
        ],
        expected: true,
        note: 'the first cell',
      },
      {
        args: [
          [
            [2, 4, 6, 8],
            [11, 13, 17, 19],
            [23, 29, 31, 40],
          ],
          40,
        ],
        expected: true,
        note: 'the last cell',
      },
      {
        args: [
          [
            [2, 4, 6, 8],
            [11, 13, 17, 19],
            [23, 29, 31, 40],
          ],
          11,
        ],
        expected: true,
        note: 'the first cell of a row, in a grid with more columns than rows',
      },
      {
        args: [
          [
            [2, 4, 6, 8],
            [11, 13, 17, 19],
            [23, 29, 31, 40],
          ],
          41,
        ],
        expected: false,
        note: 'larger than every value',
      },
      {
        args: [
          [
            [2, 4, 6, 8],
            [11, 13, 17, 19],
            [23, 29, 31, 40],
          ],
          1,
        ],
        expected: false,
        note: 'smaller than every value',
      },
      { args: [[[1], [4], [8], [10]], 8], expected: true, note: 'a single column' },
      { args: [[[-9, -5, -2, 3, 6]], 0], expected: false, note: 'a single row with negatives, and a target that falls between two values' },
    ],
    scale: [
      {
        label: '400 rows by 500 columns, the target is one of the values',
        make: (g) => {
          const values = g.increasing(200000, -1000000, 10)
          const matrix = Array.from({ length: 400 }, (_, r) => values.slice(r * 500, (r + 1) * 500))
          return [matrix, g.pick(values)]
        },
      },
      {
        label: '100,000 rows by 2 columns, the target is missing',
        make: (g) => {
          const values = g.increasing(200000, 0, 10).map((v) => 2 * v)
          const matrix = Array.from({ length: 100000 }, (_, r) => [values[2 * r], values[2 * r + 1]])
          return [matrix, values[150001] + 1]
        },
      },
    ],
    target: { time: 'O(log(m * n))', space: 'O(1)' },
    ladder: [
      {
        name: 'Look at every cell',
        time: 'O(m * n)',
        space: 'O(1)',
        idea: 'Two nested loops compare each cell with the target. Nothing about the order of the values is used.',
      },
      {
        name: 'Find the row, then search inside it',
        time: 'O(m + log n)',
        space: 'O(1)',
        idea: 'Walk down the rows until the last value of a row is at least the target. Only that row can hold it, so binary search that one row.',
      },
      {
        name: 'One binary search over all the cells',
        time: 'O(log(m * n))',
        space: 'O(1)',
        idea: 'Read row after row, the grid is one sorted list of m * n values. Binary search the positions 0 to m * n - 1, turning position k into row k / n and column k % n.',
      },
    ],
    hints: [
      'Pretend the matrix is one long sorted array. How do you turn index k into a row and column?',
      'Every row holds n values. How many full rows come before position k, and how far into its own row is it?',
    ],
    why: 'Because each row starts above the end of the row before it, reading the grid row after row gives a single ascending list. Position k of that list is the cell in row k / n, rounded down, and column k % n, so any position can be read in O(1) without building the list. Binary search needs nothing more than a sorted order and O(1) reads, and it halves the m * n candidates at every step.',
    solutions: {
      java: String.raw`class Solution {
    public boolean searchMatrix(int[][] matrix, int target) {
        int m = matrix.length, n = matrix[0].length;
        int lo = 0, hi = m * n - 1;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            int value = matrix[mid / n][mid % n];   // position mid of the long list: row mid / n, column mid % n
            if (value == target) return true;
            if (value < target) lo = mid + 1;
            else hi = mid - 1;
        }
        return false;
    }
}`,
      js: String.raw`function searchMatrix(matrix, target) {
  const m = matrix.length, n = matrix[0].length;
  let lo = 0, hi = m * n - 1;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    const value = matrix[Math.floor(mid / n)][mid % n];   // position mid of the long list: row mid / n, column mid % n
    if (value === target) return true;
    if (value < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return false;
}`,
    },
  },

  {
    id: 'lc240',
    title: 'Search a 2D Matrix II',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-matrix',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/search-a-2d-matrix-ii/' }],
    statement: [
      'The grid `matrix` has m rows and n columns. Every row is sorted in ascending order from left to right, and every column is sorted in ascending order from top to bottom.',
      'Unlike in Search a 2D Matrix, a row does not have to start above the end of the row before it, so the grid is not one long sorted list.',
      'Return `true` if `target` is somewhere in the grid and `false` if it is not. The goal is O(m + n) time.',
    ],
    examples: [
      {
        args: [
          [
            [1, 3, 5, 9, 14],
            [2, 4, 8, 12, 17],
            [6, 7, 10, 15, 21],
            [11, 13, 16, 20, 25],
          ],
          8,
        ],
        expected: true,
        explain: '8 is in the second row.',
      },
      {
        args: [
          [
            [1, 3, 5, 9, 14],
            [2, 4, 8, 12, 17],
            [6, 7, 10, 15, 21],
            [11, 13, 16, 20, 25],
          ],
          18,
        ],
        expected: false,
        explain: '18 lies between the smallest and the largest value, but no cell holds it.',
      },
    ],
    constraints: [
      '1 <= m, 1 <= n and m * n <= 200000',
      '-1000000000 <= matrix[i][j] <= 1000000000, and target lies in the same range',
      'every row is ascending from left to right and every column from top to bottom; equal neighbours are allowed',
    ],
    signature: {
      name: 'searchMatrix',
      params: [
        { name: 'matrix', type: 'int[][]' },
        { name: 'target', type: 'int' },
      ],
      returns: 'boolean',
    },
    tests: [
      { args: [[[5]], 5], expected: true, note: '1 x 1, found' },
      {
        args: [
          [
            [1, 3, 5, 9, 14],
            [2, 4, 8, 12, 17],
            [6, 7, 10, 15, 21],
            [11, 13, 16, 20, 25],
          ],
          14,
        ],
        expected: true,
        note: 'the top-right corner',
      },
      {
        args: [
          [
            [1, 3, 5, 9, 14],
            [2, 4, 8, 12, 17],
            [6, 7, 10, 15, 21],
            [11, 13, 16, 20, 25],
          ],
          11,
        ],
        expected: true,
        note: 'the bottom-left corner',
      },
      {
        args: [
          [
            [1, 3, 5, 9, 14],
            [2, 4, 8, 12, 17],
            [6, 7, 10, 15, 21],
            [11, 13, 16, 20, 25],
          ],
          0,
        ],
        expected: false,
        note: 'smaller than every value',
      },
      {
        args: [
          [
            [1, 3, 5, 9, 14],
            [2, 4, 8, 12, 17],
            [6, 7, 10, 15, 21],
            [11, 13, 16, 20, 25],
          ],
          26,
        ],
        expected: false,
        note: 'larger than every value',
      },
      {
        args: [
          [
            [1, 3, 5, 9, 14],
            [2, 4, 8, 12, 17],
            [6, 7, 10, 15, 21],
            [11, 13, 16, 20, 25],
          ],
          12,
        ],
        expected: true,
        note: 'not in the row that a search of the first column alone would pick',
      },
      {
        args: [
          [
            [1, 3, 5, 9, 14],
            [2, 4, 8, 12, 17],
            [6, 7, 10, 15, 21],
            [11, 13, 16, 20, 25],
          ],
          19,
        ],
        expected: false,
        note: 'inside the range of values, but in no cell',
      },
      { args: [[[2], [5], [8]], 6], expected: false, note: 'a single column' },
      {
        args: [
          [
            [-5, -3, -3, 0],
            [-3, 0, 2, 2],
          ],
          2,
        ],
        expected: true,
        note: 'negatives and repeated values',
      },
    ],
    scale: [
      {
        label: '400 rows by 500 columns, the target is missing and lies in the middle of the range',
        make: (g) => {
          const rowStep = g.increasing(400, 0, 9)
          const colStep = g.increasing(500, 0, 9)
          const matrix = rowStep.map((a) => colStep.map((b) => 2 * (a + b)))
          return [matrix, 2 * (rowStep[200] + colStep[250]) + 1]
        },
      },
      {
        label: '400 rows by 500 columns, the target is one of the values',
        make: (g) => {
          const rowStep = g.increasing(400, 0, 9)
          const colStep = g.increasing(500, 0, 9)
          const matrix = rowStep.map((a) => colStep.map((b) => 2 * (a + b)))
          return [matrix, matrix[g.int(0, 399)][g.int(0, 499)]]
        },
      },
    ],
    target: { time: 'O(m + n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Look at every cell',
        time: 'O(m * n)',
        space: 'O(1)',
        idea: 'Compare every cell with the target. Neither sorted direction is used.',
      },
      {
        name: 'Binary search each row',
        time: 'O(m log n)',
        space: 'O(1)',
        idea: 'Each row is sorted on its own, so binary search every row for the target. This uses the order inside the rows but ignores the order of the columns.',
      },
      {
        name: 'Staircase from the top-right corner',
        time: 'O(m + n)',
        space: 'O(1)',
        idea: 'Stand on the top-right cell. If it is larger than the target, step left; if it is smaller, step down. Every step throws away a whole column or a whole row.',
      },
    ],
    hints: [
      'Stand on the top-right cell. Nothing to its left is larger and nothing below it is smaller. What does one comparison with the target let you throw away?',
      'Each step removes a whole row or a whole column. How many steps can there be before you leave the grid?',
      'Why does the same walk not work from the top-left corner? Look at which way the values grow in the two directions you could step.',
    ],
    why: 'Look at the top-right cell of the part of the grid that is still in play: nothing to its left in that row is larger, and nothing below it in that column is smaller. If the cell is larger than the target, so is everything below it, and the column can go. If it is smaller, so is everything to its left, and the row can go. Either way the target, if it is present, is still in what remains, and after at most m + n steps nothing remains.',
    solutions: {
      java: String.raw`class Solution {
    public boolean searchMatrix(int[][] matrix, int target) {
        int row = 0, col = matrix[0].length - 1;    // start on the top-right cell
        while (row < matrix.length && col >= 0) {
            int value = matrix[row][col];
            if (value == target) return true;
            if (value > target) col--;              // everything below is at least as large: drop this column
            else row++;                             // everything to the left is at most as large: drop this row
        }
        return false;
    }
}`,
      js: String.raw`function searchMatrix(matrix, target) {
  let row = 0, col = matrix[0].length - 1;    // start on the top-right cell
  while (row < matrix.length && col >= 0) {
    const value = matrix[row][col];
    if (value === target) return true;
    if (value > target) col--;                // everything below is at least as large: drop this column
    else row++;                               // everything to the left is at most as large: drop this row
  }
  return false;
}`,
    },
  },
]
