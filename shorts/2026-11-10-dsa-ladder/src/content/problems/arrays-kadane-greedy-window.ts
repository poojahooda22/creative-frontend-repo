// Arrays, part two: best-so-far scans (Kadane), greedy passes and sliding windows.
import type { Problem } from '../types.ts'

export const problems: Problem[] = [
  {
    id: 'lc53',
    title: 'Maximum Subarray',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-kadane',
    links: [
      { site: 'LeetCode', url: 'https://leetcode.com/problems/maximum-subarray/' },
      { site: 'GeeksforGeeks', url: 'https://www.geeksforgeeks.org/problems/kadanes-algorithm-1587115620/1' },
    ],
    statement: [
      'Given an array of integers `nums`, find the subarray with the largest sum and return that sum.',
      'A subarray is a run of neighbouring elements and must hold at least one element. So when every number is negative, the answer is the largest single number, not 0.',
    ],
    examples: [
      { args: [[3, -4, 5, -1, 2, -6, 1]], expected: 6, explain: 'The run 5, -1, 2 adds up to 6. Stretching it in either direction only lowers the sum.' },
      { args: [[-3, -1, -2]], expected: -1, explain: 'Every number is negative, so the best run is the single element -1.' },
      { args: [[2, 3, 1]], expected: 6, explain: 'With no negative numbers the whole array is the answer.' },
    ],
    constraints: ['1 <= nums.length <= 200000', '-10000 <= nums[i] <= 10000'],
    signature: { name: 'maxSubArray', params: [{ name: 'nums', type: 'int[]' }], returns: 'int' },
    tests: [
      { args: [[5]], expected: 5, note: 'one element' },
      { args: [[-7]], expected: -7, note: 'one negative element' },
      { args: [[-4, -2, -9, -3]], expected: -2, note: 'all negative: the answer is the largest single number' },
      { args: [[1, 2, 3, 4]], expected: 10, note: 'all positive: the whole array' },
      { args: [[4, -1, 3, -2]], expected: 6, note: 'a small dip that is worth crossing' },
      { args: [[2, -5, 6, -1]], expected: 6, note: 'a deep dip: starting fresh is better' },
      { args: [[-1, 0, -2]], expected: 0, note: 'a zero among negatives' },
      { args: [[1, -3, 2, 1, -1, 3, -6, 4]], expected: 5, note: 'the best run sits in the middle' },
      { args: [[10000, -10000, 10000, 10000]], expected: 20000, note: 'values at the limits' },
    ],
    scale: [
      { label: 'n = 200,000 random values from -10,000 to 10,000', make: (g) => [g.ints(200000, -10000, 10000)] },
      { label: 'n = 200,000, every value negative', make: (g) => [g.ints(200000, -10000, -1)] },
    ],
    target: { time: 'O(n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Add up every subarray',
        time: 'O(n^3)',
        space: 'O(1)',
        idea: 'For every start and every end, add the elements between them from scratch.',
      },
      {
        name: 'Grow from each start',
        time: 'O(n^2)',
        space: 'O(1)',
        idea: 'Fix the start and move the end one step at a time, adding one element to a running sum. Each subarray now costs a single addition.',
      },
      {
        name: 'Best sum ending here (Kadane)',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'Walk once and keep the best sum of a subarray that ends at the current index: the previous best plus this element, or this element alone. The answer is the largest value that number ever takes.',
      },
    ],
    hints: [
      'At each index: extend the previous subarray, or start fresh here. When is starting fresh better?',
      'Keep two numbers: the best sum of a subarray that ends at the current index, and the best sum seen so far. Start both at the first element, not at 0, so an all-negative array still works.',
    ],
    why: 'Every subarray that ends at index i is either `nums[i]` alone or a subarray ending at i - 1 with `nums[i]` added on. So the best sum ending at i is `nums[i]` plus the best sum ending at i - 1 when that sum is positive, and `nums[i]` alone otherwise: a run with a negative sum can only pull down whatever follows it. The best subarray overall ends somewhere, so the largest of these values is the answer.',
    solutions: {
      java: String.raw`class Solution {
    public int maxSubArray(int[] nums) {
        int endingHere = nums[0], best = nums[0];
        for (int i = 1; i < nums.length; i++) {
            endingHere = Math.max(nums[i], endingHere + nums[i]);   // extend the run, or start fresh at i
            if (endingHere > best) best = endingHere;
        }
        return best;
    }
}`,
      js: String.raw`function maxSubArray(nums) {
  let endingHere = nums[0], best = nums[0];
  for (let i = 1; i < nums.length; i++) {
    endingHere = Math.max(nums[i], endingHere + nums[i]);   // extend the run, or start fresh at i
    if (endingHere > best) best = endingHere;
  }
  return best;
}`,
    },
    slow: String.raw`function maxSubArray(nums) {
  let best = nums[0];
  for (let i = 0; i < nums.length; i++) {
    let sum = 0;
    for (let j = i; j < nums.length; j++) {
      sum += nums[j];
      if (sum > best) best = sum;
    }
  }
  return best;
}`,
  },

  {
    id: 'lc122',
    title: 'Best Time to Buy and Sell Stock II',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-kadane',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/best-time-to-buy-and-sell-stock-ii/' }],
    statement: [
      'The array `prices` holds the price of one share on each day, in day order. You may buy and sell on any days you like, as often as you like, but you can never hold more than one share at a time.',
      'Selling a share and buying one again on the same day is allowed.',
      'Return the largest total profit you can end up with. If no trade makes money, return 0.',
    ],
    examples: [
      {
        args: [[3, 8, 2, 5, 4, 9]],
        expected: 13,
        explain: 'Buy at 3 and sell at 8, buy at 2 and sell at 5, buy at 4 and sell at 9. The profits are 5 + 3 + 5 = 13.',
      },
      { args: [[1, 2, 3, 4]], expected: 3, explain: 'Buy on the first day and sell on the last. Selling and buying again on the days in between gives the same 3.' },
      { args: [[9, 6, 4]], expected: 0, explain: 'The price only falls, so the best choice is not to trade at all.' },
    ],
    constraints: ['1 <= prices.length <= 200000', '0 <= prices[i] <= 10000'],
    signature: { name: 'maxProfit', params: [{ name: 'prices', type: 'int[]' }], returns: 'int' },
    tests: [
      { args: [[7]], expected: 0, note: 'one day: nothing to sell' },
      { args: [[5, 4, 3, 2, 1]], expected: 0, note: 'falling all the way' },
      { args: [[1, 2, 3, 4, 5]], expected: 4, note: 'rising all the way' },
      { args: [[3, 3, 3]], expected: 0, note: 'flat prices' },
      { args: [[1, 7, 2, 8]], expected: 12, note: 'two trades beat one long hold' },
      { args: [[2, 1, 2, 0, 1]], expected: 2, note: 'two small rises with falls around them' },
      { args: [[2, 2, 5, 5, 1]], expected: 3, note: 'equal neighbours around a rise' },
      { args: [[6, 1, 3, 2, 4, 7]], expected: 7, note: 'a fall first, then a climb with a dip in it' },
      { args: [[0, 10000, 0, 10000]], expected: 20000, note: 'prices at the limits' },
    ],
    scale: [
      { label: 'n = 200,000 random prices from 0 to 10,000', make: (g) => [g.ints(200000, 0, 10000)] },
      { label: 'n = 200,000, the price jumps between 0 and 10,000 every day', make: () => [Array.from({ length: 200000 }, (_, i) => (i % 2) * 10000)] },
    ],
    target: { time: 'O(n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Try every choice',
        time: 'O(2^n)',
        space: 'O(n)',
        idea: 'On each day, branch on trading or waiting and keep the best result. Every extra day doubles the work.',
      },
      {
        name: 'Best profit up to each day',
        time: 'O(n^2)',
        space: 'O(n)',
        idea: 'Store the most profit that can be made by the end of each day with no share in hand. For each selling day, try every earlier buying day and add the best profit made before that purchase.',
      },
      {
        name: 'Add up every rise',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'Compare each day with the day before. Whenever the price went up, add the difference. Falls are skipped.',
      },
    ],
    hints: [
      'You can trade many times. Draw the prices as a line. Which parts of the line make you money?',
      'A climb from a low to a high over several days is worth exactly the sum of its day-to-day rises. Do you still need to find where each climb starts and ends?',
    ],
    why: 'The profit of one trade, bought on day i and sold on day j, equals the sum of the day-to-day price changes between those two days. Because you hold at most one share, any set of trades collects each daily change at most once, so no plan can earn more than the sum of all the positive changes. Holding a share exactly on the days before a rise collects all of those and none of the falls, so that sum is reached.',
    solutions: {
      java: String.raw`class Solution {
    public int maxProfit(int[] prices) {
        int profit = 0;
        for (int i = 1; i < prices.length; i++) {
            if (prices[i] > prices[i - 1]) profit += prices[i] - prices[i - 1];   // collect every rise, skip every fall
        }
        return profit;
    }
}`,
      js: String.raw`function maxProfit(prices) {
  let profit = 0;
  for (let i = 1; i < prices.length; i++) {
    if (prices[i] > prices[i - 1]) profit += prices[i] - prices[i - 1];   // collect every rise, skip every fall
  }
  return profit;
}`,
    },
    slow: String.raw`function maxProfit(prices) {
  const n = prices.length;
  const best = new Array(n).fill(0);   // best[i] = most profit by the end of day i with no share in hand
  for (let i = 1; i < n; i++) {
    best[i] = best[i - 1];
    for (let j = 0; j < i; j++) {
      const profit = best[j] + prices[i] - prices[j];   // the last trade buys on day j and sells on day i
      if (profit > best[i]) best[i] = profit;
    }
  }
  return best[n - 1];
}`,
  },

  {
    id: 'lc152',
    title: 'Maximum Product Subarray',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-kadane',
    links: [
      { site: 'LeetCode', url: 'https://leetcode.com/problems/maximum-product-subarray/' },
      { site: 'GeeksforGeeks', url: 'https://www.geeksforgeeks.org/problems/maximum-product-subarray3604/1' },
    ],
    statement: [
      'Given an array of integers `nums`, find the subarray with the largest product and return that product.',
      'A subarray is a run of neighbouring elements and must hold at least one element.',
      'In every test, the product of every subarray fits in a 32-bit signed integer, so `int` is enough.',
    ],
    examples: [
      { args: [[2, -3, 4, -1]], expected: 24, explain: 'The whole array: the two negative numbers cancel out, so 2 * -3 * 4 * -1 = 24.' },
      { args: [[3, -1, 4]], expected: 4, explain: 'Any run that crosses the -1 has a negative product, so the best run is the 4 alone.' },
      { args: [[-2, 0, -5]], expected: 0, explain: 'Every run of two or more elements includes the 0. The single elements are -2, 0 and -5, so the best product is 0.' },
    ],
    constraints: ['1 <= nums.length <= 200000', '-10 <= nums[i] <= 10', 'The product of every subarray fits in a 32-bit signed integer'],
    signature: { name: 'maxProduct', params: [{ name: 'nums', type: 'int[]' }], returns: 'int' },
    tests: [
      { args: [[5]], expected: 5, note: 'one element' },
      { args: [[-4]], expected: -4, note: 'one negative element: the answer is negative' },
      { args: [[-2, 3, -4]], expected: 24, note: 'two negatives make the whole array the best' },
      { args: [[2, -5, 3, 4]], expected: 12, note: 'one negative splits the array' },
      { args: [[-1, -2, -3]], expected: 6, note: 'an odd number of negatives: one end must be dropped' },
      { args: [[3, 0, 2, 5]], expected: 10, note: 'a zero resets the product' },
      { args: [[1, -2, -3, 0, 7, -8, -2]], expected: 112, note: 'two stretches split by a zero' },
      { args: [[10, 10, 10, 10, 10, 10, 10, 10, 10]], expected: 1000000000, note: 'a product close to the int limit' },
      { args: [[-10, 10, -10, 10, -10, 10, -10, 10, -10]], expected: 100000000, note: 'the smallest product falls to -1,000,000,000 along the way' },
    ],
    scale: [
      {
        label: 'n = 200,000 values of 1 and -1, thirty of them doubled',
        make: (g) => {
          const nums = Array.from({ length: 200000 }, () => g.pick([-1, 1]))
          // One doubled value in each of thirty separate stretches, so no product is larger than 2^30 in size.
          for (let t = 0; t < 30; t++) nums[t * 6000 + g.int(0, 5999)] *= 2
          return [nums]
        },
      },
      {
        label: 'n = 200,000 values from -3 to 3, with a zero at least every 20 elements',
        make: (g) => {
          const nums = g.ints(200000, -3, 3)
          // At most 19 values between two zeros, so no product is larger than 3^19 in size.
          for (let i = 19; i < nums.length; i += 20) nums[i] = 0
          return [nums]
        },
      },
    ],
    target: { time: 'O(n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Multiply every subarray',
        time: 'O(n^3)',
        space: 'O(1)',
        idea: 'For every start and every end, multiply the elements between them from scratch.',
      },
      {
        name: 'Grow from each start',
        time: 'O(n^2)',
        space: 'O(1)',
        idea: 'Fix the start and move the end one step at a time, multiplying one more element into a running product.',
      },
      {
        name: 'Largest and smallest product ending here',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'Walk once and keep two values for the current index: the largest and the smallest product of a subarray that ends there. A negative element turns the smallest into the largest, so both are needed.',
      },
    ],
    hints: [
      'A negative times a negative is big. Why might you need to track the smallest product too?',
      'At each index there are three candidates for the largest product ending there: the element alone, the element times the largest product ending just before it, and the element times the smallest product ending just before it.',
      'Work out the new largest and the new smallest from the old pair before you overwrite either one.',
    ],
    why: 'A subarray that ends at index i is `nums[i]` alone or a subarray ending at i - 1 multiplied by `nums[i]`. Multiplying by a positive number keeps the order of two products and multiplying by a negative number reverses it, so the largest product ending at i always comes from the largest or the smallest product ending at i - 1. Keeping those two values is therefore enough. A zero needs no special case, because the element alone is always one of the candidates.',
    solutions: {
      java: String.raw`class Solution {
    public int maxProduct(int[] nums) {
        int high = nums[0], low = nums[0], best = nums[0];
        for (int i = 1; i < nums.length; i++) {
            int x = nums[i];
            int a = high * x, b = low * x;         // both from the old pair, before either is overwritten
            high = Math.max(x, Math.max(a, b));    // largest product of a subarray ending at i
            low = Math.min(x, Math.min(a, b));     // smallest one: the next negative can turn it into the largest
            if (high > best) best = high;
        }
        return best;
    }
}`,
      js: String.raw`function maxProduct(nums) {
  let high = nums[0], low = nums[0], best = nums[0];
  for (let i = 1; i < nums.length; i++) {
    const x = nums[i];
    const a = high * x, b = low * x;   // both from the old pair, before either is overwritten
    high = Math.max(x, a, b);          // largest product of a subarray ending at i
    low = Math.min(x, a, b);           // smallest one: the next negative can turn it into the largest
    if (high > best) best = high;
  }
  return best;
}`,
    },
    slow: String.raw`function maxProduct(nums) {
  let best = nums[0];
  for (let i = 0; i < nums.length; i++) {
    let product = 1;
    for (let j = i; j < nums.length; j++) {
      product *= nums[j];
      if (product > best) best = product;
    }
  }
  return best;
}`,
  },

  {
    id: 'lc918',
    title: 'Maximum Sum Circular Subarray',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-kadane',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/maximum-sum-circular-subarray/' }],
    statement: [
      'The array `nums` is arranged in a ring: the element after the last one is the first one. Return the largest sum of a subarray of this ring.',
      'A subarray is a run of neighbouring elements. Here it may run past the end of the array and carry on from the start, but it uses each position at most once and must hold at least one element.',
    ],
    examples: [
      { args: [[4, -6, 3]], expected: 7, explain: 'The run starts at the 3, wraps past the end and takes the 4: 3 + 4 = 7.' },
      { args: [[2, -1, 5, -9]], expected: 6, explain: 'The best run is 2, -1, 5. It does not need to wrap.' },
      { args: [[-4, -2, -8]], expected: -2, explain: 'Every number is negative, so the best run is the single element -2. An empty run is not allowed.' },
    ],
    constraints: ['1 <= nums.length <= 100000', '-10000 <= nums[i] <= 10000'],
    signature: { name: 'maxSubarraySumCircular', params: [{ name: 'nums', type: 'int[]' }], returns: 'int' },
    tests: [
      { args: [[5]], expected: 5, note: 'one element' },
      { args: [[-7]], expected: -7, note: 'one negative element' },
      { args: [[-3, -2, -5]], expected: -2, note: 'all negative: the total minus the smallest part would be an empty run' },
      { args: [[1, 2, 3]], expected: 6, note: 'all positive: the whole ring' },
      { args: [[6, -4, 5]], expected: 11, note: 'the best run wraps around the end' },
      { args: [[-5, 4, 6, -8, -1]], expected: 10, note: 'the best run does not wrap' },
      { args: [[3, -2, -3, 4, -1]], expected: 6, note: 'the part left out is in the middle' },
      { args: [[-1, 0, -2]], expected: 0, note: 'a zero among negatives' },
      { args: [[10000, -10000, 10000]], expected: 20000, note: 'values at the limits' },
    ],
    scale: [
      { label: 'n = 100,000 random values from -10,000 to 10,000', make: (g) => [g.ints(100000, -10000, 10000)] },
      { label: 'n = 100,000, every value negative', make: (g) => [g.ints(100000, -10000, -1)] },
    ],
    target: { time: 'O(n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Walk the ring from every start',
        time: 'O(n^2)',
        space: 'O(1)',
        idea: 'From each start, step around the ring up to n times with a running sum and keep the largest sum seen.',
      },
      {
        name: 'Best suffix plus best prefix',
        time: 'O(n)',
        space: 'O(n)',
        idea: 'A run that wraps is a suffix of the array joined to a prefix. Store the best prefix sum up to each index, then pair every suffix with the best prefix that ends before it. Compare the result with the plain Kadane answer.',
      },
      {
        name: 'Largest sum, or total minus smallest sum',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'In one pass find the largest subarray sum, the smallest subarray sum and the total. A run that wraps is the total minus an ordinary middle part, so the answer is the larger of the largest sum and the total minus the smallest sum.',
      },
    ],
    hints: [
      'A wrapping subarray is the total minus some middle part. Which middle part should you remove?',
      'One pass can run Kadane twice: once for the largest subarray sum and once for the smallest. The wrapping candidate is the total minus the smallest.',
      'If every number is negative, the smallest subarray is the whole array. What would the wrapping candidate stand for then, and what should you return instead?',
    ],
    why: 'A run on the ring either stays inside the array or wraps around the end. A run that wraps leaves out a middle part that is an ordinary subarray, so its sum is the total minus that part, and it is largest when the part left out has the smallest possible sum. The one trap is an array of only negative numbers: the smallest part is then the whole array, the wrapping run would be empty, and the plain largest sum is the answer.',
    solutions: {
      java: String.raw`class Solution {
    public int maxSubarraySumCircular(int[] nums) {
        int total = 0;
        int curMax = 0, best = nums[0];
        int curMin = 0, worst = nums[0];
        for (int x : nums) {
            curMax = Math.max(curMax + x, x);
            if (curMax > best) best = curMax;      // largest sum of a run that does not wrap
            curMin = Math.min(curMin + x, x);
            if (curMin < worst) worst = curMin;    // smallest sum of a middle part to leave out
            total += x;
        }
        // All negative: leaving out the smallest part would leave nothing, so the plain best stands.
        return best < 0 ? best : Math.max(best, total - worst);
    }
}`,
      js: String.raw`function maxSubarraySumCircular(nums) {
  let total = 0;
  let curMax = 0, best = nums[0];
  let curMin = 0, worst = nums[0];
  for (const x of nums) {
    curMax = Math.max(curMax + x, x);
    if (curMax > best) best = curMax;      // largest sum of a run that does not wrap
    curMin = Math.min(curMin + x, x);
    if (curMin < worst) worst = curMin;    // smallest sum of a middle part to leave out
    total += x;
  }
  // All negative: leaving out the smallest part would leave nothing, so the plain best stands.
  return best < 0 ? best : Math.max(best, total - worst);
}`,
    },
    slow: String.raw`function maxSubarraySumCircular(nums) {
  const n = nums.length;
  let best = nums[0];
  for (let start = 0; start < n; start++) {
    let sum = 0;
    for (let len = 0; len < n; len++) {
      sum += nums[(start + len) % n];
      if (sum > best) best = sum;
    }
  }
  return best;
}`,
  },

  {
    id: 'lc55',
    title: 'Jump Game',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-greedy',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/jump-game/' }],
    statement: [
      'You stand on index 0 of the array `nums`. The number at each index is the longest jump you may make forward from there, and any shorter jump is allowed too.',
      'Return `true` if you can reach the last index, and `false` if you cannot.',
    ],
    examples: [
      { args: [[2, 3, 0, 1, 2]], expected: true, explain: 'Jump one step to index 1, then three steps to the last index.' },
      { args: [[2, 1, 0, 4]], expected: false, explain: 'Every path ends on index 2, where the jump length is 0.' },
      { args: [[0]], expected: true, explain: 'You start on the last index.' },
    ],
    constraints: ['1 <= nums.length <= 200000', '0 <= nums[i] <= 200000'],
    signature: { name: 'canJump', params: [{ name: 'nums', type: 'int[]' }], returns: 'boolean' },
    tests: [
      { args: [[0, 1]], expected: false, note: 'stuck on the first index' },
      { args: [[1, 0]], expected: true, note: 'a zero on the last index does not matter' },
      { args: [[2, 0, 0]], expected: true, note: 'a jump over a zero' },
      { args: [[1, 1, 0, 1]], expected: false, note: 'a zero that cannot be crossed' },
      { args: [[4, 3, 2, 1, 0, 9]], expected: false, note: 'every jump lands on the same zero' },
      { args: [[5, 0, 0, 0, 0, 0]], expected: true, note: 'one long jump lands exactly on the end' },
      { args: [[1, 2, 0, 0, 1]], expected: false, note: 'the reach stops one short of the end' },
      { args: [[2, 0, 2, 0, 1]], expected: true, note: 'zeros that can be stepped over' },
      { args: [[200000, 0, 0]], expected: true, note: 'a jump far past the end' },
    ],
    scale: [
      {
        label: 'n = 200,000, every jump lands on a zero just before the end',
        make: () => [Array.from({ length: 200000 }, (_, i) => Math.max(0, 199998 - i))],
      },
      { label: 'n = 200,000 random jump lengths from 1 to 3', make: (g) => [g.ints(200000, 1, 3)] },
    ],
    target: { time: 'O(n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Try every jump',
        time: 'O(2^n)',
        space: 'O(n)',
        idea: 'From each index, try every allowed jump length and recurse. The same indexes are explored again and again.',
      },
      {
        name: 'Mark the indexes that can reach the end',
        time: 'O(n^2)',
        space: 'O(n)',
        idea: 'Work from right to left. An index is good when one of its jumps lands on a good index.',
      },
      {
        name: 'Farthest reach',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'Walk left to right and keep the farthest index that can be reached so far. If the walk arrives at an index beyond that reach, the end cannot be reached.',
      },
    ],
    hints: [
      'You do not need the path, only whether the end can be reached. If you can reach index i, which earlier indexes can you reach as well?',
      'Keep one number: the farthest index you can reach so far. How does index i change it, and what does it mean when i is larger than that number?',
    ],
    why: 'Shorter jumps are always allowed, so the reachable indexes form one unbroken block that starts at index 0: if an index can be reached, so can every index before it. One number, the far end of that block, therefore describes everything that is reachable. An index inside the block can push the far end out to `i + nums[i]`, and an index outside it can never be reached, nor can anything after it.',
    solutions: {
      java: String.raw`class Solution {
    public boolean canJump(int[] nums) {
        int farthest = 0;                                  // the last index known to be reachable
        for (int i = 0; i < nums.length; i++) {
            if (i > farthest) return false;                // nothing before i can get this far
            farthest = Math.max(farthest, i + nums[i]);
        }
        return true;
    }
}`,
      js: String.raw`function canJump(nums) {
  let farthest = 0;                                  // the last index known to be reachable
  for (let i = 0; i < nums.length; i++) {
    if (i > farthest) return false;                  // nothing before i can get this far
    farthest = Math.max(farthest, i + nums[i]);
  }
  return true;
}`,
    },
    slow: String.raw`function canJump(nums) {
  const n = nums.length;
  const good = new Array(n).fill(false);   // good[i]: the end can be reached from i
  good[n - 1] = true;
  for (let i = n - 2; i >= 0; i--) {
    const far = Math.min(n - 1, i + nums[i]);
    for (let j = i + 1; j <= far; j++) {
      if (good[j]) {
        good[i] = true;
        break;
      }
    }
  }
  return good[0];
}`,
  },

  {
    id: 'lc45',
    title: 'Jump Game II',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-greedy',
    links: [
      { site: 'LeetCode', url: 'https://leetcode.com/problems/jump-game-ii/' },
      { site: 'GeeksforGeeks', url: 'https://www.geeksforgeeks.org/problems/minimum-number-of-jumps-1587115620/1' },
    ],
    statement: [
      'You stand on index 0 of the array `nums`. The number at each index is the longest jump you may make forward from there, and any shorter jump is allowed too.',
      'Return the smallest number of jumps that takes you to the last index. Every test is built so that the last index can be reached.',
    ],
    examples: [
      {
        args: [[2, 4, 1, 1, 1, 1]],
        expected: 2,
        explain: 'Jump one step to index 1, then four steps to the last index. Jumping two steps first would need four jumps in total.',
      },
      { args: [[1, 1, 1]], expected: 2, explain: 'Every jump moves one step.' },
      { args: [[0]], expected: 0, explain: 'You start on the last index, so no jump is needed.' },
    ],
    constraints: ['1 <= nums.length <= 200000', '0 <= nums[i] <= 100000', 'The last index can always be reached'],
    signature: { name: 'jump', params: [{ name: 'nums', type: 'int[]' }], returns: 'int' },
    tests: [
      { args: [[2, 1]], expected: 1, note: 'two elements' },
      { args: [[1, 1, 1, 1]], expected: 3, note: 'steps of one' },
      { args: [[5, 1, 1, 1]], expected: 1, note: 'one long jump' },
      { args: [[4, 1, 1, 3, 1, 1, 1]], expected: 2, note: 'the longest first jump is not the best one' },
      { args: [[3, 4, 3, 3, 1, 1, 1]], expected: 2, note: 'the largest number in range is not the best landing spot' },
      { args: [[2, 0, 2, 0, 1]], expected: 2, note: 'zeros that must be jumped over' },
      { args: [[1, 3, 1, 1, 1, 1]], expected: 3, note: 'a long jump in the middle' },
      { args: [[2, 3, 1, 1, 2, 4, 2, 0, 1, 1]], expected: 4, note: 'several rounds' },
      { args: [[100000, 1, 1]], expected: 1, note: 'a jump far past the end' },
    ],
    scale: [
      { label: 'n = 200,000 random jump lengths from 1 to 100,000', make: (g) => [g.ints(200000, 1, 100000)] },
      { label: 'n = 200,000 random jump lengths from 1 to 3', make: (g) => [g.ints(200000, 1, 3)] },
    ],
    target: { time: 'O(n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Try every jump',
        time: 'O(2^n)',
        space: 'O(n)',
        idea: 'From each index, try every allowed jump length, recurse, and keep the smallest count.',
      },
      {
        name: 'Fewest jumps to every index',
        time: 'O(n^2)',
        space: 'O(n)',
        idea: 'Store the smallest jump count for each index. From every index, offer its count plus one to each index it can reach.',
      },
      {
        name: 'Rounds of reach',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'The indexes reachable in a given number of jumps form one block. Scan the current block while tracking the farthest index any of its positions can reach. That index is the end of the next block, and each new block costs one jump.',
      },
    ],
    hints: [
      'Think in rounds, not in single jumps. Which indexes can you reach with one jump? With two? What decides where the next round ends?',
      'Scan left to right with two numbers: where the current round ends, and the farthest index that any position seen so far can reach. When the scan stands on the end of the round, one more jump is needed and the farthest reach becomes the new end.',
      'Stop the scan before the last index. No jump is ever taken from there.',
    ],
    why: 'Because shorter jumps are allowed, the indexes reachable with at most j jumps form one unbroken block that starts at index 0. The block for j + 1 jumps ends at the farthest index that any position in the j-jump block can reach, so every block is as large as it can possibly be. The counter goes up only when the scan passes the end of a block, which is exactly when one more jump cannot be avoided.',
    solutions: {
      java: String.raw`class Solution {
    public int jump(int[] nums) {
        int jumps = 0, end = 0, farthest = 0;
        for (int i = 0; i < nums.length - 1; i++) {        // stop before the last index: no jump starts there
            farthest = Math.max(farthest, i + nums[i]);
            if (i == end) {                                // every index of this round has been seen
                jumps++;
                end = farthest;                            // the next round reaches this far
            }
        }
        return jumps;
    }
}`,
      js: String.raw`function jump(nums) {
  let jumps = 0, end = 0, farthest = 0;
  for (let i = 0; i < nums.length - 1; i++) {        // stop before the last index: no jump starts there
    farthest = Math.max(farthest, i + nums[i]);
    if (i === end) {                                 // every index of this round has been seen
      jumps++;
      end = farthest;                                // the next round reaches this far
    }
  }
  return jumps;
}`,
    },
    slow: String.raw`function jump(nums) {
  const n = nums.length;
  const steps = new Array(n).fill(Infinity);   // steps[i] = fewest jumps found so far to reach i
  steps[0] = 0;
  for (let i = 0; i < n; i++) {
    const far = Math.min(n - 1, i + nums[i]);
    for (let j = i + 1; j <= far; j++) {
      if (steps[i] + 1 < steps[j]) steps[j] = steps[i] + 1;
    }
  }
  return steps[n - 1];
}`,
  },

  {
    id: 'lc134',
    title: 'Gas Station',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-greedy',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/gas-station/' }],
    statement: [
      'There are n fuel stations along a one-way circular road. At station `i` you can take on `gas[i]` units of fuel, and driving from station `i` to the next one uses `cost[i]` units. The station after the last one is station 0.',
      'You pick a station and start there with an empty tank that has no size limit. Return the index of the station from which you can drive all the way around and arrive back where you started, or -1 if no station works. Arriving somewhere with exactly 0 units left is fine.',
      'Every test has at most one station that works.',
    ],
    examples: [
      {
        args: [
          [1, 2, 7],
          [3, 3, 4],
        ],
        expected: 2,
        explain: 'Start at station 2 and take on 7 units. You arrive at station 0 with 3 left, at station 1 with 1 left, and back at station 2 with 0 left.',
      },
      {
        args: [
          [3, 1, 2],
          [1, 2, 3],
        ],
        expected: 0,
        explain: 'From station 0 the tank holds 2, then 1, then 0 after the three legs. Any other start runs dry on its first leg.',
      },
      {
        args: [
          [4, 2, 1],
          [3, 3, 3],
        ],
        expected: -1,
        explain: 'The stations hold 7 units in total but the whole circle costs 9, so no start can work.',
      },
    ],
    constraints: ['1 <= gas.length <= 200000', 'cost.length == gas.length', '0 <= gas[i], cost[i] <= 10000', 'At most one station works as a start'],
    signature: {
      name: 'canCompleteCircuit',
      params: [
        { name: 'gas', type: 'int[]' },
        { name: 'cost', type: 'int[]' },
      ],
      returns: 'int',
    },
    tests: [
      { args: [[5], [4]], expected: 0, note: 'one station with fuel to spare' },
      { args: [[2], [3]], expected: -1, note: 'one station that cannot pay for its own road' },
      {
        args: [
          [2, 3],
          [3, 2],
        ],
        expected: 1,
        note: 'the tank ends at exactly zero',
      },
      {
        args: [
          [4, 5, 1],
          [5, 1, 5],
        ],
        expected: -1,
        note: 'one rich station cannot cover a total shortfall',
      },
      {
        args: [
          [4, 1, 1],
          [1, 2, 3],
        ],
        expected: 0,
        note: 'the start is station 0',
      },
      {
        args: [
          [1, 1, 4],
          [2, 2, 2],
        ],
        expected: 2,
        note: 'the start is the last station',
      },
      {
        args: [
          [3, 1, 1, 6, 1],
          [1, 2, 5, 1, 3],
        ],
        expected: 3,
        note: 'an early start looks fine, then runs dry two stations later',
      },
      {
        args: [
          [1, 4, 2, 0, 5, 1, 3],
          [2, 3, 4, 1, 1, 4, 1],
        ],
        expected: 4,
        note: 'several failed starts before the right one',
      },
      {
        args: [
          [0, 10000, 5000],
          [10000, 0, 5000],
        ],
        expected: 1,
        note: 'values at the limits',
      },
    ],
    scale: [
      {
        label: 'n = 200,000, the tank climbs for half the trip and then drains to exactly zero',
        make: (g) => {
          const n = 200000
          const half = n / 2
          const start = g.int(n - 1000, n - 1) // the only station that works, placed near the end
          const rise = g.ints(half, 1, 50)
          const gas = new Array<number>(n)
          const cost = new Array<number>(n)
          for (let leg = 0; leg < n; leg++) {
            // Counted from the start, the first half of the legs gain fuel and the second half gives the same amounts back in reverse.
            const gain = leg < half ? rise[leg] : -rise[n - 1 - leg]
            const base = g.int(0, 9950)
            const i = (start + leg) % n
            gas[i] = base + Math.max(gain, 0)
            cost[i] = base + Math.max(-gain, 0)
          }
          return [gas, cost]
        },
      },
      {
        label: 'n = 200,000, the total fuel is one unit short of the total cost',
        make: (g) => {
          const gas = g.ints(200000, 0, 9999)
          const cost = g.shuffle(gas.slice()) // the same amounts in another order ...
          cost[g.int(0, 199999)] += 1 // ... plus one extra unit somewhere
          return [gas, cost]
        },
      },
    ],
    target: { time: 'O(n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Drive the circle from every station',
        time: 'O(n^2)',
        space: 'O(1)',
        idea: 'For each start, simulate the trip station by station and give up as soon as the tank would go below zero.',
      },
      {
        name: 'One pass, restart after each failure',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'Drive from a candidate start and track the tank. When it goes below zero on the leg out of station i, no station from the candidate up to i can be the start, so the next candidate is i + 1. Whether any start works at all is decided by the total fuel against the total cost.',
      },
    ],
    hints: [
      'Compare the total fuel with the total cost first. What do you know when the fuel is less? What might be true when it is not?',
      'Drive from a candidate start. If the tank goes below zero on the way out of station i, can any station between the candidate and i be a better start?',
      'After a failure, make i + 1 the next candidate and empty the tank. One pass over the stations is enough.',
    ],
    why: 'Say the tank first goes below zero on the leg out of station i, having started from s. Every station between s and i was reached with zero or more fuel in the tank, so starting from one of them with an empty tank does no better and fails on the same leg. That is why one failure rules out the whole stretch and the next candidate is i + 1. When the total fuel covers the total cost, the last candidate works: each stretch that was ruled out dips below zero only on its final leg, and the surplus collected from the candidate to the end of the array is enough to cover all of those dips.',
    solutions: {
      java: String.raw`class Solution {
    public int canCompleteCircuit(int[] gas, int[] cost) {
        int total = 0, tank = 0, start = 0;
        for (int i = 0; i < gas.length; i++) {
            int gain = gas[i] - cost[i];
            total += gain;
            tank += gain;
            if (tank < 0) {       // the trip from start breaks on this leg, and so would a trip from any station in between
                start = i + 1;
                tank = 0;
            }
        }
        return total >= 0 ? start : -1;   // enough fuel overall means the last candidate works
    }
}`,
      js: String.raw`function canCompleteCircuit(gas, cost) {
  let total = 0, tank = 0, start = 0;
  for (let i = 0; i < gas.length; i++) {
    const gain = gas[i] - cost[i];
    total += gain;
    tank += gain;
    if (tank < 0) {       // the trip from start breaks on this leg, and so would a trip from any station in between
      start = i + 1;
      tank = 0;
    }
  }
  return total >= 0 ? start : -1;   // enough fuel overall means the last candidate works
}`,
    },
    slow: String.raw`function canCompleteCircuit(gas, cost) {
  const n = gas.length;
  for (let start = 0; start < n; start++) {
    let tank = 0;
    let ok = true;
    for (let leg = 0; leg < n; leg++) {
      const i = (start + leg) % n;
      tank += gas[i] - cost[i];
      if (tank < 0) {
        ok = false;
        break;
      }
    }
    if (ok) return start;
  }
  return -1;
}`,
  },

  {
    id: 'lc135',
    title: 'Candy',
    difficulty: 'Hard',
    concept: 'arrays',
    pattern: 'arr-greedy',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/candy/' }],
    statement: [
      'Children stand in a line, and child `i` has the rating `ratings[i]`. You hand out candies under two rules.',
      '- Every child gets at least one candy.',
      '- A child with a higher rating than a neighbour standing next to them gets more candies than that neighbour.',
      'Return the smallest total number of candies that satisfies both rules. Two neighbours with the same rating put no rule on each other.',
    ],
    examples: [
      { args: [[3, 1, 4]], expected: 5, explain: 'The candies are 2, 1, 2. The middle child has the lowest rating and gets one candy.' },
      {
        args: [[1, 3, 3]],
        expected: 4,
        explain: 'The candies are 1, 2, 1. The last child has the same rating as the one before, so no rule links them and one candy is enough.',
      },
      {
        args: [[1, 4, 3, 2, 1]],
        expected: 11,
        explain: 'The candies are 1, 4, 3, 2, 1. The second child stands above three falling ratings, so two candies would not be enough.',
      },
    ],
    constraints: ['1 <= ratings.length <= 200000', '0 <= ratings[i] <= 10000', 'The answer fits in a 32-bit signed integer'],
    signature: { name: 'candy', params: [{ name: 'ratings', type: 'int[]' }], returns: 'int' },
    tests: [
      { args: [[5]], expected: 1, note: 'one child' },
      { args: [[1, 2, 3, 4]], expected: 10, note: 'rising all the way' },
      { args: [[4, 3, 2, 1]], expected: 10, note: 'falling all the way' },
      { args: [[7, 7, 7]], expected: 3, note: 'all equal: one candy each' },
      { args: [[1, 2, 3, 1]], expected: 7, note: 'a peak with the longer slope on its left' },
      { args: [[1, 3, 2, 1]], expected: 7, note: 'a peak with the longer slope on its right' },
      { args: [[1, 5, 9, 9, 9, 4, 2]], expected: 13, note: 'equal ratings on top of a hill' },
      { args: [[5, 3, 1, 2, 4, 4, 0]], expected: 14, note: 'a valley, a tie and a drop at the end' },
      { args: [[0, 10000, 0, 10000, 0]], expected: 7, note: 'ratings at the limits' },
    ],
    scale: [
      {
        label: 'n = 200,000, long climbs and falls of 5,000 to 10,000 children each',
        make: (g) => {
          const ratings: number[] = []
          let rising = true
          while (ratings.length < 200000) {
            const run = Math.min(g.int(5000, 10000), 200000 - ratings.length)
            // A run walks through the ratings 1..run, upward or downward.
            for (let step = 1; step <= run; step++) ratings.push(rising ? step : run + 1 - step)
            rising = !rising
          }
          return [ratings]
        },
      },
      { label: 'n = 200,000 random ratings from 0 to 4, so many neighbours are equal', make: (g) => [g.ints(200000, 0, 4)] },
    ],
    target: { time: 'O(n)', space: 'O(n)' },
    ladder: [
      {
        name: 'Fix broken rules until none is left',
        time: 'O(n^2)',
        space: 'O(n)',
        idea: 'Give everyone one candy. Sweep the line again and again, raising any child who breaks a rule, until a full sweep changes nothing. A long falling run needs one sweep per child.',
      },
      {
        name: 'Two passes',
        time: 'O(n)',
        space: 'O(n)',
        idea: 'Left to right, give a child one more than the left neighbour when their rating is higher, otherwise one. Then right to left, do the same against the right neighbour and keep the larger of the two counts.',
      },
      {
        name: 'One pass, counting slopes',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'Walk once and track the length of the current rising run and the current falling run. Each child on a slope costs its position in the run, and the peak gets one more whenever the fall becomes longer than the rise before it. No array is needed, but the two-pass version above is the one to know.',
      },
    ],
    hints: [
      'Handle one rule at a time. If only the left neighbour mattered, how many candies would each child need? One left-to-right pass answers that.',
      'Do the same for the right neighbour with a right-to-left pass. A child has to satisfy both sides, so which of the two counts do they get?',
    ],
    why: 'The left-to-right pass gives each child the length of the rising run that ends at them, which is the least the left-neighbour rule allows, and the right-to-left pass does the same for the right neighbour. Every child needs at least the larger of the two counts, so no total can be smaller. Giving exactly the larger count also breaks no rule: when one child is rated above a neighbour, one pass gives that child one more than the neighbour, and the other pass gives the neighbour just 1, so the gap between them stays.',
    solutions: {
      java: String.raw`class Solution {
    public int candy(int[] ratings) {
        int n = ratings.length;
        int[] give = new int[n];
        Arrays.fill(give, 1);
        for (int i = 1; i < n; i++) {
            if (ratings[i] > ratings[i - 1]) give[i] = give[i - 1] + 1;                      // the rule against the left neighbour
        }
        int total = give[n - 1];
        for (int i = n - 2; i >= 0; i--) {
            if (ratings[i] > ratings[i + 1]) give[i] = Math.max(give[i], give[i + 1] + 1);   // the rule against the right neighbour, keeping the larger count
            total += give[i];
        }
        return total;
    }
}`,
      js: String.raw`function candy(ratings) {
  const n = ratings.length;
  const give = new Array(n).fill(1);
  for (let i = 1; i < n; i++) {
    if (ratings[i] > ratings[i - 1]) give[i] = give[i - 1] + 1;                      // the rule against the left neighbour
  }
  let total = give[n - 1];
  for (let i = n - 2; i >= 0; i--) {
    if (ratings[i] > ratings[i + 1]) give[i] = Math.max(give[i], give[i + 1] + 1);   // the rule against the right neighbour, keeping the larger count
    total += give[i];
  }
  return total;
}`,
    },
    slow: String.raw`function candy(ratings) {
  const n = ratings.length;
  const give = new Array(n).fill(1);
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < n; i++) {
      if (i > 0 && ratings[i] > ratings[i - 1] && give[i] <= give[i - 1]) {
        give[i] = give[i - 1] + 1;
        changed = true;
      }
      if (i + 1 < n && ratings[i] > ratings[i + 1] && give[i] <= give[i + 1]) {
        give[i] = give[i + 1] + 1;
        changed = true;
      }
    }
  }
  let total = 0;
  for (let i = 0; i < n; i++) total += give[i];
  return total;
}`,
  },

  {
    id: 'lc209',
    title: 'Minimum Size Subarray Sum',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-window',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/minimum-size-subarray-sum/' }],
    statement: [
      'Given an array of positive integers `nums` and a positive integer `target`, find the shortest subarray whose sum is at least `target` and return its length.',
      'A subarray is a run of neighbouring elements. If no subarray reaches `target`, return 0.',
    ],
    examples: [
      { args: [9, [3, 1, 4, 1, 5, 2]], expected: 3, explain: 'The run 4, 1, 5 adds up to 10. No run of two elements reaches 9.' },
      { args: [5, [1, 6, 2]], expected: 1, explain: 'The 6 alone is at least 5.' },
      { args: [20, [4, 5, 6]], expected: 0, explain: 'The whole array adds up to 15, which is less than 20.' },
    ],
    constraints: ['1 <= target <= 1000000000', '1 <= nums.length <= 200000', '1 <= nums[i] <= 10000'],
    signature: {
      name: 'minSubArrayLen',
      params: [
        { name: 'target', type: 'int' },
        { name: 'nums', type: 'int[]' },
      ],
      returns: 'int',
    },
    tests: [
      { args: [7, [7]], expected: 1, note: 'one element equal to the target' },
      { args: [8, [7]], expected: 0, note: 'one element that is too small' },
      { args: [10, [1, 2, 3, 4]], expected: 4, note: 'only the whole array reaches the target' },
      { args: [11, [1, 2, 3, 4]], expected: 0, note: 'the whole array falls one short' },
      { args: [15, [1, 2, 3, 4, 5, 10]], expected: 2, note: 'the best window is at the very end' },
      { args: [12, [8, 5, 1, 1, 1, 1]], expected: 2, note: 'the best window is at the very start' },
      { args: [6, [1, 1, 1, 1, 7]], expected: 1, note: 'the left edge must move several steps at once' },
      { args: [6, [2, 2, 2, 2, 2]], expected: 3, note: 'equal values' },
      { args: [20000, [10000, 9999, 10000, 10000]], expected: 2, note: 'values at the limits' },
    ],
    scale: [
      { label: 'n = 200,000 values from 1 to 10,000, target 400,000,000', make: (g) => [400000000, g.ints(200000, 1, 10000)] },
      { label: 'n = 200,000 values from 1 to 1,000, target larger than the whole sum', make: (g) => [1000000000, g.ints(200000, 1, 1000)] },
    ],
    target: { time: 'O(n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Grow from every start',
        time: 'O(n^2)',
        space: 'O(1)',
        idea: 'From each start, add elements until the sum reaches the target and note the length.',
      },
      {
        name: 'Prefix sums and binary search',
        time: 'O(n log n)',
        space: 'O(n)',
        idea: 'Prefix sums of positive numbers only grow. For each start, binary search for the first prefix sum that is large enough.',
      },
      {
        name: 'Sliding window',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'Move the right edge one step at a time and keep the window sum. While the sum is at least the target, record the length and move the left edge forward.',
      },
    ],
    hints: [
      'Once the window sum reaches the target, how far can you shrink from the left and still be valid?',
      'Every number is positive, so adding an element always raises the sum and dropping one always lowers it. Why does that mean the left edge never has to move back?',
      'Record the window length inside the shrinking loop, each time before you drop the left element.',
    ],
    why: 'Every number is positive, so the sum of a window only grows when the right edge moves and only shrinks when the left edge moves. For each right edge, the loop pushes the left edge forward for as long as the sum is still at least `target`, which finds the shortest valid window ending there. A start that has given a valid window can then be dropped for good, because with any later right edge it would only give a longer one. So neither edge ever moves back, and each element is added once and removed at most once.',
    solutions: {
      java: String.raw`class Solution {
    public int minSubArrayLen(int target, int[] nums) {
        int best = Integer.MAX_VALUE;
        int sum = 0, left = 0;
        for (int right = 0; right < nums.length; right++) {
            sum += nums[right];
            while (sum >= target) {                          // valid: record it, then try a shorter window
                best = Math.min(best, right - left + 1);
                sum -= nums[left++];
            }
        }
        return best == Integer.MAX_VALUE ? 0 : best;
    }
}`,
      js: String.raw`function minSubArrayLen(target, nums) {
  let best = Infinity;
  let sum = 0, left = 0;
  for (let right = 0; right < nums.length; right++) {
    sum += nums[right];
    while (sum >= target) {                          // valid: record it, then try a shorter window
      best = Math.min(best, right - left + 1);
      sum -= nums[left++];
    }
  }
  return best === Infinity ? 0 : best;
}`,
    },
    slow: String.raw`function minSubArrayLen(target, nums) {
  let best = 0;
  for (let i = 0; i < nums.length; i++) {
    let sum = 0;
    for (let j = i; j < nums.length; j++) {
      sum += nums[j];
      if (sum >= target) {
        if (best === 0 || j - i + 1 < best) best = j - i + 1;
        break;
      }
    }
  }
  return best;
}`,
  },

  {
    id: 'lc1004',
    title: 'Max Consecutive Ones III',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-window',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/max-consecutive-ones-iii/' }],
    statement: [
      'The array `nums` holds only 0s and 1s. You may change at most `k` of the 0s into 1s.',
      'Return the length of the longest run of neighbouring 1s that the array can hold after those changes.',
    ],
    examples: [
      { args: [[1, 0, 1, 1, 0, 0, 1], 1], expected: 4, explain: 'Change the 0 at index 1. Indexes 0 to 3 then hold four 1s in a row.' },
      { args: [[0, 0, 1], 0], expected: 1, explain: 'No change is allowed, so the answer is the longest run that is already there.' },
      { args: [[0, 1, 0], 2], expected: 3, explain: 'Both 0s can be changed.' },
    ],
    constraints: ['1 <= nums.length <= 200000', 'nums[i] is 0 or 1', '0 <= k <= nums.length'],
    signature: {
      name: 'longestOnes',
      params: [
        { name: 'nums', type: 'int[]' },
        { name: 'k', type: 'int' },
      ],
      returns: 'int',
    },
    tests: [
      { args: [[1], 0], expected: 1, note: 'a single 1' },
      { args: [[0], 0], expected: 0, note: 'a single 0 and no change allowed' },
      { args: [[0], 1], expected: 1, note: 'a single 0 and one change' },
      { args: [[1, 1, 1, 1], 2], expected: 4, note: 'no 0s: the changes go unused' },
      { args: [[0, 0, 0, 0], 2], expected: 2, note: 'only 0s' },
      { args: [[1, 0, 1, 1, 0, 1], 0], expected: 2, note: 'k = 0: the longest run already there' },
      { args: [[0, 1, 0, 1, 0], 5], expected: 5, note: 'k is larger than the number of 0s' },
      { args: [[1, 1, 0, 0, 1, 1, 1, 0, 1], 1], expected: 5, note: 'the best window is at the end' },
      { args: [[0, 0, 1, 1, 1, 0, 0], 3], expected: 6, note: 'one 0 too many for the whole array' },
    ],
    scale: [
      { label: 'n = 200,000 random 0s and 1s, k = 50,000', make: (g) => [g.ints(200000, 0, 1), 50000] },
      { label: 'n = 200,000 random 0s and 1s, k = 0', make: (g) => [g.ints(200000, 0, 1), 0] },
    ],
    target: { time: 'O(n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Grow from every start',
        time: 'O(n^2)',
        space: 'O(1)',
        idea: 'From each start, extend right while the run holds at most k zeros and note how far it gets.',
      },
      {
        name: 'Guess the length',
        time: 'O(n log n)',
        space: 'O(1)',
        idea: 'If some window of length L holds at most k zeros, so does some window of every shorter length. Binary search on L and check each guess with one pass of a fixed-size window.',
      },
      {
        name: 'Sliding window',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'Move the right edge one step at a time and count the zeros inside the window. When the count passes k, move the left edge until a zero has dropped out.',
      },
    ],
    hints: [
      'Reword it: the longest window with at most k zeros. What do you do when the zero count goes over k?',
      'Nothing has to be changed for real. The window only needs to know how many 0s it holds.',
      'When the count passes k, move the left edge forward until one 0 has left the window. The window is valid again at that point.',
    ],
    why: 'A run of 1s made with at most `k` changes is the same thing as a window that holds at most `k` zeros, so the task is to find the longest such window. For each right edge, the loop keeps the leftmost left edge whose window is still valid, which gives the longest valid window ending there. Moving the right edge can only add zeros, so that left edge never needs to move back.',
    solutions: {
      java: String.raw`class Solution {
    public int longestOnes(int[] nums, int k) {
        int best = 0, zeros = 0, left = 0;
        for (int right = 0; right < nums.length; right++) {
            if (nums[right] == 0) zeros++;
            while (zeros > k) {                  // too many zeros: move the left edge until one of them is gone
                if (nums[left] == 0) zeros--;
                left++;
            }
            best = Math.max(best, right - left + 1);
        }
        return best;
    }
}`,
      js: String.raw`function longestOnes(nums, k) {
  let best = 0, zeros = 0, left = 0;
  for (let right = 0; right < nums.length; right++) {
    if (nums[right] === 0) zeros++;
    while (zeros > k) {                  // too many zeros: move the left edge until one of them is gone
      if (nums[left] === 0) zeros--;
      left++;
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
    },
    slow: String.raw`function longestOnes(nums, k) {
  let best = 0;
  for (let i = 0; i < nums.length; i++) {
    let zeros = 0;
    let j = i;
    while (j < nums.length) {
      if (nums[j] === 0) {
        if (zeros === k) break;
        zeros++;
      }
      j++;
    }
    if (j - i > best) best = j - i;
  }
  return best;
}`,
  },

  {
    id: 'lc904',
    title: 'Fruit Into Baskets',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-window',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/fruit-into-baskets/' }],
    statement: [
      'A row of fruit trees is given as the array `fruits`, where `fruits[i]` is the type of fruit on tree `i`. You carry two baskets. Each basket holds only one type of fruit, but as many pieces of it as you like.',
      'Start at any tree you choose. Take exactly one fruit from every tree while you walk to the right, and stop at the first tree whose fruit fits in neither basket.',
      'Return the largest number of fruits you can collect.',
    ],
    examples: [
      {
        args: [[3, 3, 1, 2, 1, 1]],
        expected: 4,
        explain: 'Start at tree 2 and collect the types 1, 2, 1, 1. Starting at tree 0 gives only three fruits, because tree 3 brings a third type.',
      },
      { args: [[2, 2, 2]], expected: 3, explain: 'One type needs only one basket, so every tree is picked.' },
      { args: [[0, 1, 2]], expected: 2, explain: 'Any two neighbouring trees can be picked, but never all three.' },
    ],
    constraints: ['1 <= fruits.length <= 200000', '0 <= fruits[i] < fruits.length'],
    signature: { name: 'totalFruit', params: [{ name: 'fruits', type: 'int[]' }], returns: 'int' },
    tests: [
      { args: [[0]], expected: 1, note: 'one tree' },
      { args: [[0, 1]], expected: 2, note: 'two types, two baskets' },
      { args: [[2, 2, 2, 2]], expected: 4, note: 'one type only' },
      { args: [[0, 1, 2, 3, 4]], expected: 2, note: 'all different' },
      { args: [[0, 1, 0, 1, 2]], expected: 4, note: 'the third type arrives at the end' },
      { args: [[2, 0, 0, 1, 1, 1]], expected: 5, note: 'the best run starts after the first tree' },
      { args: [[1, 0, 1, 4, 1, 4, 1, 2, 3]], expected: 5, note: 'one tree belongs to two runs' },
      { args: [[1, 1, 1, 0, 2, 0, 0, 2, 1, 1, 3]], expected: 5, note: 'the best run is in the middle' },
      { args: [[4, 4, 0, 4, 3]], expected: 4, note: 'the largest type allowed, fruits.length - 1' },
    ],
    scale: [
      {
        label: 'n = 200,000 trees of types 0 and 1, with two trees of type 2 among them',
        make: (g) => {
          const fruits = g.ints(200000, 0, 1)
          // One tree of a third type in each half, so the longest runs are tens of thousands of trees long.
          fruits[g.int(0, 99999)] = 2
          fruits[g.int(100000, 199999)] = 2
          return [fruits]
        },
      },
      { label: 'n = 200,000 random types from 0 to 199,999', make: (g) => [g.ints(200000, 0, 199999)] },
    ],
    target: { time: 'O(n)', space: 'O(n)' },
    ladder: [
      {
        name: 'Start at every tree',
        time: 'O(n^2)',
        space: 'O(1)',
        idea: 'From each tree, walk right and remember the two types seen so far. Stop at the third type and note how many fruits were picked.',
      },
      {
        name: 'Sliding window with a count per type',
        time: 'O(n)',
        space: 'O(n)',
        idea: 'Keep a window, an int array that counts each type inside it, and the number of types whose count is above zero. When a third type enters, move the left edge until one type has dropped to zero.',
      },
    ],
    hints: [
      'Take the story away. What must be true of a run of neighbouring trees so that you can pick all of it?',
      'It is the longest window with at most two different types. Count how many trees of each type the window holds, and how many types have a count above zero.',
      'When a third type enters, move the left edge forward, lowering counts as trees leave, until one type drops to zero.',
    ],
    why: 'Reworded, the task asks for the longest window that holds at most two different types. For each right edge, the loop keeps the leftmost left edge whose window is still valid, so it finds the longest valid window ending at every tree. Moving the right edge can only add types, so the left edge never has to move back and each tree enters and leaves the window once. The types are smaller than the array length, so a plain int array does the counting and no HashMap is needed.',
    solutions: {
      java: String.raw`class Solution {
    public int totalFruit(int[] fruits) {
        int[] count = new int[fruits.length];        // count[t] = trees of type t inside the window
        int types = 0, left = 0, best = 0;
        for (int right = 0; right < fruits.length; right++) {
            if (count[fruits[right]]++ == 0) types++;
            while (types > 2) {                      // a third type: drop trees from the left until one type is gone
                if (--count[fruits[left]] == 0) types--;
                left++;
            }
            best = Math.max(best, right - left + 1);
        }
        return best;
    }
}`,
      js: String.raw`function totalFruit(fruits) {
  const count = new Array(fruits.length).fill(0);   // count[t] = trees of type t inside the window
  let types = 0, left = 0, best = 0;
  for (let right = 0; right < fruits.length; right++) {
    if (count[fruits[right]]++ === 0) types++;
    while (types > 2) {                             // a third type: drop trees from the left until one type is gone
      if (--count[fruits[left]] === 0) types--;
      left++;
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
    },
    slow: String.raw`function totalFruit(fruits) {
  let best = 0;
  for (let i = 0; i < fruits.length; i++) {
    const first = fruits[i];
    let second = -1;   // no second type picked yet
    let j = i;
    while (j < fruits.length) {
      const f = fruits[j];
      if (f !== first && f !== second) {
        if (second !== -1) break;   // a third type
        second = f;
      }
      j++;
    }
    if (j - i > best) best = j - i;
  }
  return best;
}`,
  },

  {
    id: 'lc239',
    title: 'Sliding Window Maximum',
    difficulty: 'Hard',
    concept: 'arrays',
    pattern: 'arr-window',
    links: [
      { site: 'LeetCode', url: 'https://leetcode.com/problems/sliding-window-maximum/' },
      { site: 'GeeksforGeeks', url: 'https://www.geeksforgeeks.org/problems/maximum-of-all-subarrays-of-size-k3101/1' },
    ],
    needs: 'deque',
    statement: [
      'A window of `k` neighbouring elements starts at the left end of the array `nums` and slides right one position at a time until it reaches the right end.',
      'Return an array with the largest value of every window, in the order the windows appear. An array of n elements has n - k + 1 windows.',
    ],
    examples: [
      { args: [[4, 2, 7, 1, 3, 6], 3], expected: [7, 7, 7, 6], explain: 'The windows are [4, 2, 7], [2, 7, 1], [7, 1, 3] and [1, 3, 6].' },
      { args: [[5, 3, 4], 1], expected: [5, 3, 4], explain: 'With k = 1 every element is its own window.' },
      { args: [[1, -1], 2], expected: [1], explain: 'One window covers the whole array.' },
    ],
    constraints: ['1 <= nums.length <= 200000', '-100000 <= nums[i] <= 100000', '1 <= k <= nums.length'],
    signature: {
      name: 'maxSlidingWindow',
      params: [
        { name: 'nums', type: 'int[]' },
        { name: 'k', type: 'int' },
      ],
      returns: 'int[]',
    },
    tests: [
      { args: [[5], 1], expected: [5], note: 'one element' },
      { args: [[1, 2, 3, 4, 5], 2], expected: [2, 3, 4, 5], note: 'rising: the newest value is always the largest' },
      { args: [[5, 4, 3, 2, 1], 2], expected: [5, 4, 3, 2], note: 'falling: the largest value leaves at every step' },
      { args: [[2, 2, 2, 2], 3], expected: [2, 2], note: 'equal values' },
      { args: [[-4, -9, -1, -7], 2], expected: [-4, -1, -1], note: 'negative values' },
      { args: [[1, 3, 1, 2, 0, 5], 3], expected: [3, 3, 2, 5], note: 'when the largest leaves, an older smaller value takes over' },
      { args: [[9, 1, 1, 1, 8], 4], expected: [9, 8], note: 'a window almost as long as the array' },
      { args: [[3, 1, 2, 4], 4], expected: [4], note: 'k equals the array length' },
      { args: [[100000, -100000, 99999], 2], expected: [100000, 99999], note: 'values at the limits' },
    ],
    scale: [
      { label: 'n = 200,000 random values, k = 100,000', make: (g) => [g.ints(200000, -100000, 100000), 100000] },
      {
        label: 'n = 200,000 strictly falling values, k = 100,000',
        make: () => [Array.from({ length: 200000 }, (_, i) => 100000 - i), 100000],
      },
    ],
    target: { time: 'O(n)', space: 'O(k) extra, not counting the output' },
    ladder: [
      {
        name: 'Scan every window',
        time: 'O(n * k)',
        space: 'O(1) extra, not counting the output',
        idea: 'For each of the n - k + 1 windows, look at all k elements and take the largest.',
      },
      {
        name: 'Heap of candidates',
        time: 'O(n log n)',
        space: 'O(n)',
        idea: 'Push every value with its index into a max-heap. Before reading the top for a window, pop the entries whose index has already slid out.',
      },
      {
        name: 'Deque of falling values',
        time: 'O(n)',
        space: 'O(k) extra, not counting the output',
        idea: 'Keep a deque of indexes whose values fall from front to back. A new value first removes every smaller or equal value from the back, so the front is always the largest value of the window.',
      },
    ],
    hints: [
      'If a newer number is bigger than an older one, can the older one ever be the maximum again?',
      'Keep the indexes of the values that can still become a maximum, oldest first. What order are their values in?',
      'Before you add a new index at the back, remove every index at the back whose value is smaller or equal. Remove the front index once it has slid out of the window. The front is then the maximum.',
    ],
    why: 'A value that has a newer value after it which is at least as large can never be a window maximum again: every later window that holds the older one also holds the newer one. Throwing such values away leaves indexes in increasing order whose values strictly fall, so the front of the deque is the largest value of the current window once indexes that slid out are removed. Each index is added once and removed at most once, so the pass costs O(n) however large `k` is.',
    solutions: {
      java: String.raw`class Solution {
    public int[] maxSlidingWindow(int[] nums, int k) {
        int n = nums.length;
        int[] res = new int[n - k + 1];
        ArrayDeque<Integer> deque = new ArrayDeque<>();   // indexes; their values fall from front to back
        for (int i = 0; i < n; i++) {
            if (!deque.isEmpty() && deque.peekFirst() <= i - k) deque.pollFirst();            // the front slid out of the window
            while (!deque.isEmpty() && nums[deque.peekLast()] <= nums[i]) deque.pollLast();   // older and not larger: never the maximum again
            deque.addLast(i);
            if (i >= k - 1) res[i - k + 1] = nums[deque.peekFirst()];
        }
        return res;
    }
}`,
      js: String.raw`function maxSlidingWindow(nums, k) {
  const res = [];
  const deque = [];   // indexes; their values fall from front to back
  let head = 0;       // JavaScript has no deque: the front is deque[head], the back is the end of the array
  for (let i = 0; i < nums.length; i++) {
    if (head < deque.length && deque[head] <= i - k) head++;                                   // the front slid out of the window
    while (head < deque.length && nums[deque[deque.length - 1]] <= nums[i]) deque.pop();       // older and not larger: never the maximum again
    deque.push(i);
    if (i >= k - 1) res.push(nums[deque[head]]);
  }
  return res;
}`,
    },
    slow: String.raw`function maxSlidingWindow(nums, k) {
  const res = [];
  for (let i = 0; i + k <= nums.length; i++) {
    let max = nums[i];
    for (let j = i + 1; j < i + k; j++) {
      if (nums[j] > max) max = nums[j];
    }
    res.push(max);
  }
  return res;
}`,
  },

  {
    id: 'lc992',
    title: 'Subarrays with K Different Integers',
    difficulty: 'Hard',
    concept: 'arrays',
    pattern: 'arr-window',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/subarrays-with-k-different-integers/' }],
    statement: [
      'Given an array of integers `nums` and an integer `k`, count the subarrays that hold exactly `k` different values.',
      'A subarray is a run of neighbouring elements. Two subarrays at different positions are counted separately, even when they hold the same numbers.',
    ],
    examples: [
      { args: [[1, 2, 1, 3], 2], expected: 4, explain: 'The four subarrays are [1, 2], [1, 2, 1], [2, 1] and [1, 3].' },
      { args: [[2, 2, 2], 1], expected: 6, explain: 'Every subarray holds one value, and an array of 3 elements has 6 subarrays.' },
      { args: [[1, 2, 3], 3], expected: 1, explain: 'Only the whole array holds three different values.' },
    ],
    constraints: ['1 <= nums.length <= 60000', '1 <= nums[i] <= nums.length', '1 <= k <= nums.length', 'The answer fits in a 32-bit signed integer'],
    signature: {
      name: 'subarraysWithKDistinct',
      params: [
        { name: 'nums', type: 'int[]' },
        { name: 'k', type: 'int' },
      ],
      returns: 'int',
    },
    tests: [
      { args: [[1], 1], expected: 1, note: 'one element' },
      { args: [[1, 2], 2], expected: 1, note: 'only the whole array' },
      { args: [[1, 2, 3, 4, 5], 1], expected: 5, note: 'all different, k = 1' },
      { args: [[1, 1, 2], 3], expected: 0, note: 'k is more than the number of different values' },
      { args: [[2, 1, 1, 1, 2], 1], expected: 8, note: 'k = 1 with a run in the middle' },
      { args: [[1, 2, 1, 2, 1], 2], expected: 10, note: 'two values taking turns' },
      { args: [[1, 2, 1, 3, 3], 2], expected: 5, note: 'a repeated value at the end' },
      { args: [[3, 1, 4, 1, 5, 4], 3], expected: 7, note: 'windows that grow and shrink' },
      { args: [[4, 4, 1, 4], 2], expected: 5, note: 'the largest value allowed, nums.length' },
    ],
    scale: [
      { label: 'n = 60,000 random values from 1 to 8, k = 8', make: (g) => [g.ints(60000, 1, 8), 8] },
      { label: 'n = 60,000 random values from 1 to 60,000, k = 200', make: (g) => [g.ints(60000, 1, 60000), 200] },
    ],
    target: { time: 'O(n)', space: 'O(n)' },
    ladder: [
      {
        name: 'Check every subarray on its own',
        time: 'O(n^3)',
        space: 'O(n)',
        idea: 'For every start and every end, count the different values between them from scratch.',
      },
      {
        name: 'Grow from every start',
        time: 'O(n^2)',
        space: 'O(n)',
        idea: 'From each start, extend right while keeping a count per value. Add one to the answer each time exactly k values are present, and stop as soon as there are more than k.',
      },
      {
        name: 'At most k, minus at most k - 1',
        time: 'O(n)',
        space: 'O(n)',
        idea: 'A sliding window can count the subarrays that hold at most k different values. Run it once for k and once for k - 1, then subtract.',
      },
    ],
    hints: [
      'A window with exactly k different values is awkward: adding an element may or may not break it, and so may removing one. Is there a nearby question that a sliding window answers easily?',
      'Count the subarrays with at most k different values. How does that count, taken for k and for k - 1, give the answer?',
      'For each right edge, find the leftmost left edge whose window holds at most k different values. Every start from there up to the right edge gives a valid subarray. The values lie between 1 and `nums.length`, so an int array can count them.',
    ],
    why: 'A subarray holds exactly `k` different values when it holds at most `k` but not at most `k - 1`, so the answer is the difference of two simpler counts. "At most k" suits a sliding window because it survives shrinking: if the window from left to right is valid, so is every subarray that ends at right and starts later. So for each right edge the window finds the leftmost valid start and counts right - left + 1 subarrays in one step.',
    solutions: {
      java: String.raw`class Solution {
    public int subarraysWithKDistinct(int[] nums, int k) {
        return atMost(nums, k) - atMost(nums, k - 1);   // exactly k = at most k, minus at most k - 1
    }

    // Number of subarrays that hold at most limit different values.
    private int atMost(int[] nums, int limit) {
        int[] count = new int[nums.length + 1];         // count[v] = copies of v inside the window
        int kinds = 0, left = 0, total = 0;
        for (int right = 0; right < nums.length; right++) {
            if (count[nums[right]]++ == 0) kinds++;
            while (kinds > limit) {
                if (--count[nums[left]] == 0) kinds--;
                left++;
            }
            total += right - left + 1;                  // every start from left to right gives a valid subarray ending here
        }
        return total;
    }
}`,
      js: String.raw`function subarraysWithKDistinct(nums, k) {
  // Number of subarrays that hold at most limit different values.
  const atMost = (limit) => {
    const count = new Array(nums.length + 1).fill(0);   // count[v] = copies of v inside the window
    let kinds = 0, left = 0, total = 0;
    for (let right = 0; right < nums.length; right++) {
      if (count[nums[right]]++ === 0) kinds++;
      while (kinds > limit) {
        if (--count[nums[left]] === 0) kinds--;
        left++;
      }
      total += right - left + 1;                        // every start from left to right gives a valid subarray ending here
    }
    return total;
  };
  return atMost(k) - atMost(k - 1);                     // exactly k = at most k, minus at most k - 1
}`,
    },
    slow: String.raw`function subarraysWithKDistinct(nums, k) {
  const n = nums.length;
  let total = 0;
  for (let i = 0; i < n; i++) {
    const count = new Array(n + 1).fill(0);
    let kinds = 0;
    for (let j = i; j < n; j++) {
      if (count[nums[j]]++ === 0) kinds++;
      if (kinds > k) break;
      if (kinds === k) total++;
    }
  }
  return total;
}`,
  },
]
