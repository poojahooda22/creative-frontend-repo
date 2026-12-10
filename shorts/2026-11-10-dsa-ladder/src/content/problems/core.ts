// Five problems written first, one for each shape the judge supports:
// a list of lists in any order, an in-place edit, a plain return, several valid answers, and a returned length plus an edited array.
import type { Problem } from '../types.ts'

export const problems: Problem[] = [
  {
    id: 'lc15',
    title: '3Sum',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-two-pointers',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/3sum/' }],
    statement: [
      'Given an array of integers `nums`, return every set of three numbers that adds up to zero.',
      'Each triplet uses three different positions in the array. The result must not contain the same triplet twice, even when the array holds duplicate values.',
      'The triplets can be returned in any order, and so can the three numbers inside each one.',
    ],
    examples: [
      {
        args: [[-1, 0, 1, 2, -1, -4]],
        expected: [
          [-1, -1, 2],
          [-1, 0, 1],
        ],
        explain: 'The value -1 appears at two positions, so one triplet can use it twice. No other three positions add up to 0.',
      },
      { args: [[0, 1, 1]], expected: [], explain: 'No three numbers add up to 0.' },
      { args: [[0, 0, 0]], expected: [[0, 0, 0]] },
    ],
    constraints: ['3 <= nums.length <= 3000', '-100000 <= nums[i] <= 100000'],
    signature: { name: 'threeSum', params: [{ name: 'nums', type: 'int[]' }], returns: 'List<List<Integer>>' },
    compare: 'anyOrderNested',
    tests: [
      { args: [[0, 0, 0, 0]], expected: [[0, 0, 0]], note: 'four zeros still give one triplet' },
      { args: [[1, 2, -2, -1]], expected: [], note: 'pairs cancel but no triplet does' },
      {
        args: [[-2, 0, 1, 1, 2]],
        expected: [
          [-2, 0, 2],
          [-2, 1, 1],
        ],
        note: 'a triplet that reuses a value',
      },
      {
        args: [[3, 0, -2, -1, 1, 2]],
        expected: [
          [-2, -1, 3],
          [-2, 0, 2],
          [-1, 0, 1],
        ],
        note: 'unsorted input',
      },
      {
        args: [[-4, -2, -2, -2, 0, 1, 2, 2, 2, 3, 3, 4, 4, 6, 6]],
        expected: [
          [-4, -2, 6],
          [-4, 0, 4],
          [-4, 1, 3],
          [-4, 2, 2],
          [-2, -2, 4],
          [-2, 0, 2],
        ],
        note: 'many duplicates',
      },
      { args: [[-1, -1, -1, 2, 2]], expected: [[-1, -1, 2]], note: 'the same triplet reachable several ways' },
    ],
    scale: [
      { label: 'n = 3,000, values spread from -100,000 to 100,000', make: (g) => [g.ints(3000, -100000, 100000)] },
      { label: 'n = 3,000, only eleven different values', make: (g) => [g.ints(3000, -5, 5)] },
    ],
    target: { time: 'O(n^2)', space: 'O(1) extra, not counting the output' },
    ladder: [
      {
        name: 'Try every triple',
        time: 'O(n^3)',
        space: 'O(k) for k answers',
        idea: 'Three nested loops over positions i < j < k. Sort each hit and keep it in a set so a repeated triplet is stored once.',
      },
      {
        name: 'Fix one, hash the rest',
        time: 'O(n^2)',
        space: 'O(n)',
        idea: 'For each first number, solve Two Sum on the rest with a HashSet. It still needs a set of triplets to drop duplicates.',
      },
      {
        name: 'Sort, then two pointers',
        time: 'O(n^2)',
        space: 'O(1) extra, not counting the output',
        idea: 'Sort once. For each first number, move a left and a right pointer toward each other. Skipping equal neighbours removes duplicates with no set at all.',
      },
    ],
    hints: [
      'Sort first. Fix one number, then the problem becomes 2Sum on a sorted range. How do you skip duplicates?',
      'After you record a triplet, move both pointers, then keep moving each one while it still sits on the value it just left.',
    ],
    why: 'Once the array is sorted and the first number is fixed, the sum only moves one way per pointer: a sum that is too small can only be fixed by moving the left pointer right, and one that is too large only by moving the right pointer left. Each pointer takes at most n steps per first number, so the whole search is n^2. Equal values sit next to each other after sorting, so stepping past them is enough to never report a triplet twice.',
    solutions: {
      java: String.raw`class Solution {
    public List<List<Integer>> threeSum(int[] nums) {
        Arrays.sort(nums);
        List<List<Integer>> res = new ArrayList<>();
        int n = nums.length;
        for (int i = 0; i < n - 2; i++) {
            if (nums[i] > 0) break;                          // the smallest of the three cannot be positive
            if (i > 0 && nums[i] == nums[i - 1]) continue;   // same first number as the last round
            int lo = i + 1, hi = n - 1;
            while (lo < hi) {
                int sum = nums[i] + nums[lo] + nums[hi];
                if (sum < 0) {
                    lo++;
                } else if (sum > 0) {
                    hi--;
                } else {
                    res.add(Arrays.asList(nums[i], nums[lo], nums[hi]));
                    lo++;
                    hi--;
                    while (lo < hi && nums[lo] == nums[lo - 1]) lo++;
                    while (lo < hi && nums[hi] == nums[hi + 1]) hi--;
                }
            }
        }
        return res;
    }
}`,
      js: String.raw`function threeSum(nums) {
  nums.sort((a, b) => a - b);
  const res = [];
  const n = nums.length;
  for (let i = 0; i < n - 2; i++) {
    if (nums[i] > 0) break;                          // the smallest of the three cannot be positive
    if (i > 0 && nums[i] === nums[i - 1]) continue;  // same first number as the last round
    let lo = i + 1, hi = n - 1;
    while (lo < hi) {
      const sum = nums[i] + nums[lo] + nums[hi];
      if (sum < 0) {
        lo++;
      } else if (sum > 0) {
        hi--;
      } else {
        res.push([nums[i], nums[lo], nums[hi]]);
        lo++;
        hi--;
        while (lo < hi && nums[lo] === nums[lo - 1]) lo++;
        while (lo < hi && nums[hi] === nums[hi + 1]) hi--;
      }
    }
  }
  return res;
}`,
    },
    slow: String.raw`function threeSum(nums) {
  const seen = new Set();
  const res = [];
  const n = nums.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let k = j + 1; k < n; k++) {
        if (nums[i] + nums[j] + nums[k] !== 0) continue;
        const t = [nums[i], nums[j], nums[k]].sort((a, b) => a - b);
        const key = t.join(',');
        if (!seen.has(key)) {
          seen.add(key);
          res.push(t);
        }
      }
    }
  }
  return res;
}`,
  },

  {
    id: 'lc75',
    title: 'Sort Colors',
    difficulty: 'Medium',
    concept: 'arrays',
    pattern: 'arr-two-pointers',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/sort-colors/' }],
    statement: [
      'The array `nums` holds only the values 0, 1 and 2, which stand for red, white and blue. Rearrange it in place so all the 0s come first, then the 1s, then the 2s.',
      'Do not call a library sort. The goal is one pass over the array with constant extra memory.',
    ],
    examples: [
      { args: [[2, 0, 2, 1, 1, 0]], expected: [0, 0, 1, 1, 2, 2] },
      { args: [[2, 0, 1]], expected: [0, 1, 2] },
    ],
    constraints: ['1 <= nums.length <= 200000', 'nums[i] is 0, 1 or 2'],
    signature: { name: 'sortColors', params: [{ name: 'nums', type: 'int[]' }], returns: 'void' },
    answer: { from: 'arg', index: 0 },
    tests: [
      { args: [[0]], expected: [0], note: 'one item' },
      { args: [[2, 2, 2]], expected: [2, 2, 2], note: 'one colour only' },
      { args: [[1, 0]], expected: [0, 1], note: 'two items, out of order' },
      { args: [[2, 1, 0]], expected: [0, 1, 2], note: 'fully reversed' },
      { args: [[0, 1, 2, 0, 1, 2, 0, 1, 2]], expected: [0, 0, 0, 1, 1, 1, 2, 2, 2], note: 'repeating pattern' },
      { args: [[1, 2, 0, 0, 2, 1, 1]], expected: [0, 0, 1, 1, 1, 2, 2], note: 'a 2 swapped to the back brings a 0 forward' },
      { args: [[2, 0, 2, 0]], expected: [0, 0, 2, 2], note: 'no 1s at all' },
    ],
    scale: [{ label: 'n = 200,000 random colours', make: (g) => [g.ints(200000, 0, 2)] }],
    target: { time: 'O(n)', space: 'O(1)' },
    ladder: [
      {
        name: 'A simple sort written by hand',
        time: 'O(n^2)',
        space: 'O(1)',
        idea: 'Bubble or selection sort works, but it ignores the fact that there are only three values.',
      },
      {
        name: 'Count, then overwrite',
        time: 'O(n), two passes',
        space: 'O(1)',
        idea: 'Count the 0s, 1s and 2s, then write that many of each back into the array.',
      },
      {
        name: 'Three regions in one pass',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'Keep the 0s on the left, the 2s on the right and the unknown values in the middle. One index scans the middle and swaps each value into its region.',
      },
    ],
    hints: [
      'Use three regions: 0s, unknown, 2s. Where do you send a 0? A 2? What happens to the pointer after each swap?',
      'When you swap a 2 to the back, the value that comes forward has not been looked at yet, so the scanning index must stay where it is.',
    ],
    why: 'The loop keeps three facts true: everything before `low` is 0, everything after `high` is 2, and everything between `low` and `mid` is 1. Each step either shrinks the unknown middle from the left or from the right, so after at most n steps there is no unknown value left and the three facts describe a sorted array.',
    solutions: {
      java: String.raw`class Solution {
    public void sortColors(int[] nums) {
        int low = 0, mid = 0, high = nums.length - 1;
        while (mid <= high) {
            if (nums[mid] == 0) {
                swap(nums, low++, mid++);   // a 0 joins the left region; the value swapped back is a known 1
            } else if (nums[mid] == 2) {
                swap(nums, mid, high--);    // a 2 joins the right region; do not advance mid, the new value is unseen
            } else {
                mid++;
            }
        }
    }

    private void swap(int[] a, int i, int j) {
        int t = a[i];
        a[i] = a[j];
        a[j] = t;
    }
}`,
      js: String.raw`function sortColors(nums) {
  let low = 0, mid = 0, high = nums.length - 1;
  while (mid <= high) {
    if (nums[mid] === 0) {
      [nums[low], nums[mid]] = [nums[mid], nums[low]];   // a 0 joins the left region
      low++;
      mid++;
    } else if (nums[mid] === 2) {
      [nums[mid], nums[high]] = [nums[high], nums[mid]]; // a 2 joins the right region; the new value is unseen
      high--;
    } else {
      mid++;
    }
  }
}`,
    },
    slow: String.raw`function sortColors(nums) {
  for (let i = 0; i < nums.length; i++) {
    for (let j = 0; j + 1 < nums.length - i; j++) {
      if (nums[j] > nums[j + 1]) {
        const t = nums[j];
        nums[j] = nums[j + 1];
        nums[j + 1] = t;
      }
    }
  }
}`,
  },

  {
    id: 'lc3',
    title: 'Longest Substring Without Repeating Characters',
    difficulty: 'Medium',
    concept: 'strings',
    pattern: 'str-window',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/longest-substring-without-repeating-characters/' }],
    statement: [
      'Given a string `s`, return the length of the longest substring in which no character appears twice.',
      'A substring is a run of neighbouring characters. In "pwwkew" the text "wke" is a substring, but "pwke" is not, because its characters are not next to each other.',
    ],
    examples: [
      { args: ['abcabcbb'], expected: 3, explain: 'The longest run without a repeat is "abc".' },
      { args: ['bbbbb'], expected: 1, explain: 'Every longer run repeats b.' },
      { args: ['pwwkew'], expected: 3, explain: 'The answer is "wke".' },
    ],
    constraints: ['0 <= s.length <= 100000', 's holds printable ASCII characters: letters, digits, symbols and spaces'],
    signature: { name: 'lengthOfLongestSubstring', params: [{ name: 's', type: 'String' }], returns: 'int' },
    tests: [
      { args: [''], expected: 0, note: 'empty string' },
      { args: [' '], expected: 1, note: 'a single space is a character' },
      { args: ['au'], expected: 2, note: 'the whole string' },
      { args: ['dvdf'], expected: 3, note: 'the window must restart after the first d, not after the second' },
      { args: ['abba'], expected: 2, note: 'an old position of a must not pull the left edge backwards' },
      { args: ['tmmzuxt'], expected: 5, note: 'a repeat that lies outside the current window' },
      { args: ['abcdefghijklmnopqrstuvwxyz0123456789'], expected: 36, note: 'no repeats at all' },
      { args: ['aab'], expected: 2, note: 'repeat at the very start' },
    ],
    scale: [
      { label: 'n = 100,000 random lowercase letters', make: (g) => [g.str(100000)] },
      { label: 'n = 100,000, one letter repeated', make: () => ['a'.repeat(100000)] },
    ],
    target: { time: 'O(n)', space: 'O(k) for an alphabet of k characters' },
    ladder: [
      {
        name: 'Check every substring',
        time: 'O(n^3)',
        space: 'O(k)',
        idea: 'For every start and every end, scan the substring with a set to see whether a character repeats.',
      },
      {
        name: 'Grow from each start',
        time: 'O(n * k)',
        space: 'O(k)',
        idea: 'From each start, extend right until the first repeat. Each start stops within k steps, so this is fast for a small alphabet but still restarts work it has already done.',
      },
      {
        name: 'Sliding window with last positions',
        time: 'O(n)',
        space: 'O(k)',
        idea: 'Keep one window with no repeats. Remember where each character was last seen, and when the right edge meets a character already inside the window, jump the left edge just past its previous position.',
      },
    ],
    hints: [
      'Keep a window that never contains a repeat. When the character at the right edge is already inside the window, where must the left edge move to?',
      'Store the last index of each character. An int array of size 128 covers ASCII, so no HashMap is needed. Take care that the left edge never moves backwards.',
    ],
    why: 'The window always holds the longest repeat-free substring that ends at the right edge. A repeat can only be removed by moving the left edge past the earlier copy of that character, and moving it any further would only shorten the window. Both edges only ever move right, so the string is read once.',
    solutions: {
      java: String.raw`class Solution {
    public int lengthOfLongestSubstring(String s) {
        int[] next = new int[128];           // next[c] = index just after the latest c, or 0 if c has not appeared
        int best = 0, left = 0;
        for (int right = 0; right < s.length(); right++) {
            char c = s.charAt(right);
            left = Math.max(left, next[c]);  // jump past the previous c only if it is inside the window
            best = Math.max(best, right - left + 1);
            next[c] = right + 1;
        }
        return best;
    }
}`,
      js: String.raw`function lengthOfLongestSubstring(s) {
  const next = new Array(128).fill(0);   // next[c] = index just after the latest c, or 0 if c has not appeared
  let best = 0, left = 0;
  for (let right = 0; right < s.length; right++) {
    const c = s.charCodeAt(right);
    left = Math.max(left, next[c]);      // jump past the previous c only if it is inside the window
    best = Math.max(best, right - left + 1);
    next[c] = right + 1;
  }
  return best;
}`,
    },
    slow: String.raw`function lengthOfLongestSubstring(s) {
  let best = 0;
  for (let i = 0; i < s.length; i++) {
    for (let j = i; j < s.length; j++) {
      const seen = new Set();
      let ok = true;
      for (let k = i; k <= j; k++) {
        if (seen.has(s[k])) { ok = false; break; }
        seen.add(s[k]);
      }
      if (ok) best = Math.max(best, j - i + 1);
    }
  }
  return best;
}`,
  },

  {
    id: 'lc5',
    title: 'Longest Palindromic Substring',
    difficulty: 'Medium',
    concept: 'strings',
    pattern: 'str-pointers',
    links: [
      { site: 'LeetCode', url: 'https://leetcode.com/problems/longest-palindromic-substring/' },
      { site: 'GeeksforGeeks', url: 'https://www.geeksforgeeks.org/problems/longest-palindrome-in-a-string3411/1' },
    ],
    statement: [
      'Given a string `s`, return the longest substring of `s` that reads the same forwards and backwards.',
      'When several palindromes share the longest length, any one of them is accepted.',
    ],
    examples: [
      { args: ['babad'], expected: 'bab', explain: '"aba" is just as long and is also accepted.' },
      { args: ['cbbd'], expected: 'bb' },
    ],
    constraints: ['1 <= s.length <= 5000', 's holds only lowercase letters and digits'],
    signature: { name: 'longestPalindrome', params: [{ name: 's', type: 'String' }], returns: 'String' },
    check: (args, actual, expected) => {
      const s = args[0] as string
      const want = (expected as string).length
      if (typeof actual !== 'string') return 'Return a string.'
      if (actual.length !== want) return `The longest palindrome here has ${want} characters. Yours has ${actual.length}.`
      if (!s.includes(actual)) return 'That text is not a substring of s.'
      for (let i = 0, j = actual.length - 1; i < j; i++, j--) {
        if (actual[i] !== actual[j]) return 'That substring is not a palindrome.'
      }
      return true
    },
    tests: [
      { args: ['a'], expected: 'a', note: 'one character' },
      { args: ['ac'], expected: 'a', note: 'no palindrome longer than one character' },
      { args: ['racecar'], expected: 'racecar', note: 'the whole string, odd length' },
      { args: ['aaaa'], expected: 'aaaa', note: 'the whole string, even length' },
      { args: ['abb'], expected: 'bb', note: 'an even palindrome at the end' },
      { args: ['abacdfgdcaba'], expected: 'aba', note: 'the reversed string shares a longer common part that is not a palindrome' },
      { args: ['forgeeksskeegfor'], expected: 'geeksskeeg', note: 'a long even palindrome in the middle' },
      { args: ['xabay'], expected: 'aba', note: 'odd palindrome in the middle' },
    ],
    scale: [
      { label: 'n = 5,000, all the same letter', make: () => ['a'.repeat(5000)] },
      { label: 'n = 5,000 random letters from a and b', make: (g) => [g.str(5000, 'ab')] },
    ],
    target: { time: 'O(n^2)', space: 'O(1)' },
    ladder: [
      {
        name: 'Check every substring',
        time: 'O(n^3)',
        space: 'O(1)',
        idea: 'For every start and end, test the substring with two pointers moving inward.',
      },
      {
        name: 'Table of palindromes',
        time: 'O(n^2)',
        space: 'O(n^2)',
        idea: 'A substring is a palindrome when its two ends match and the part between them is one. Fill a table from short substrings to long ones.',
      },
      {
        name: 'Expand around each centre',
        time: 'O(n^2)',
        space: 'O(1)',
        idea: 'A string of length n has 2n - 1 centres: every letter and every gap. From each centre walk outward while the ends match, and remember the longest stretch.',
      },
    ],
    hints: [
      'Every palindrome has a centre. How many centres does a string of length n have if you also count the gaps between letters?',
      'From each centre, walk outward while the two ends match. Keep the best start and length as numbers, and build the string once at the end.',
    ],
    why: 'Every palindrome is found by starting at its centre and growing outward, and a string has only 2n - 1 centres. Growing from one centre costs at most n steps, which gives n^2 in total with no memory beyond a few indexes. Manacher\'s algorithm brings this down to O(n), but interviews accept the centre expansion.',
    solutions: {
      java: String.raw`class Solution {
    public String longestPalindrome(String s) {
        int bestStart = 0, bestLen = 1;
        for (int centre = 0; centre < s.length(); centre++) {
            int odd = expand(s, centre, centre);        // palindrome centred on a letter
            int even = expand(s, centre, centre + 1);   // palindrome centred on a gap
            int len = Math.max(odd, even);
            if (len > bestLen) {
                bestLen = len;
                bestStart = centre - (len - 1) / 2;
            }
        }
        return s.substring(bestStart, bestStart + bestLen);
    }

    // Length of the longest palindrome that grows outward from s[left..right].
    private int expand(String s, int left, int right) {
        while (left >= 0 && right < s.length() && s.charAt(left) == s.charAt(right)) {
            left--;
            right++;
        }
        return right - left - 1;
    }
}`,
      js: String.raw`function longestPalindrome(s) {
  // Length of the longest palindrome that grows outward from s[left..right].
  const expand = (left, right) => {
    while (left >= 0 && right < s.length && s[left] === s[right]) {
      left--;
      right++;
    }
    return right - left - 1;
  };
  let bestStart = 0, bestLen = 1;
  for (let centre = 0; centre < s.length; centre++) {
    const len = Math.max(expand(centre, centre), expand(centre, centre + 1));
    if (len > bestLen) {
      bestLen = len;
      bestStart = centre - ((len - 1) >> 1);
    }
  }
  return s.substring(bestStart, bestStart + bestLen);
}`,
    },
    slow: String.raw`function longestPalindrome(s) {
  let bestStart = 0, bestLen = 1;
  for (let i = 0; i < s.length; i++) {
    for (let j = i; j < s.length; j++) {
      let l = i, r = j, ok = true;
      while (l < r) {
        if (s[l] !== s[r]) ok = false;
        l++;
        r--;
      }
      if (ok && j - i + 1 > bestLen) {
        bestStart = i;
        bestLen = j - i + 1;
      }
    }
  }
  return s.substring(bestStart, bestStart + bestLen);
}`,
  },

  {
    id: 'lc443',
    title: 'String Compression',
    difficulty: 'Medium',
    concept: 'strings',
    pattern: 'str-pointers',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/string-compression/' }],
    statement: [
      'Compress the character array `chars` in place with run-length encoding: each run of one repeated character becomes that character followed by the length of the run.',
      'A run of length 1 is written as the character alone. A length of 10 or more takes one cell per digit.',
      'Write the result into the front of `chars` and return its new length. Use only constant extra memory. The judge reads the first cells of `chars`, up to the length you return, and shows them as one string.',
    ],
    examples: [
      { args: [['a', 'a', 'b', 'b', 'c', 'c', 'c']], expected: 'a2b2c3', explain: 'The function returns 6 and the first six cells hold a, 2, b, 2, c, 3.' },
      { args: [['a']], expected: 'a', explain: 'A single character stays as it is. The function returns 1.' },
      { args: [['a', 'b', 'b', 'b', 'b', 'b', 'b', 'b', 'b', 'b', 'b', 'b', 'b']], expected: 'ab12', explain: 'Twelve b characters need two digit cells.' },
    ],
    constraints: ['1 <= chars.length <= 200000', 'chars[i] is a letter, a digit or a symbol'],
    signature: { name: 'compress', params: [{ name: 'chars', type: 'char[]' }], returns: 'int' },
    answer: { from: 'both', index: 0 },
    view: (answer) => {
      const [length, chars] = answer as [number, string[]]
      if (!Number.isInteger(length) || length < 0 || length > chars.length) throw new Error('bad length')
      return chars.slice(0, length).join('')
    },
    tests: [
      { args: [['a', 'b', 'c']], expected: 'abc', note: 'no run longer than one' },
      { args: [['a', 'a']], expected: 'a2', note: 'one run' },
      { args: [['a', 'a', 'a', 'a', 'a', 'a', 'a', 'a', 'a', 'a']], expected: 'a10', note: 'a run of exactly ten' },
      { args: [['a', 'a', 'a', 'b', 'b', 'a', 'a']], expected: 'a3b2a2', note: 'the same letter in two separate runs' },
      { args: [['x', 'y', 'y', 'z']], expected: 'xy2z', note: 'single characters around a run' },
      { args: [['1', '1', '1', '2']], expected: '132', note: 'digits as data' },
    ],
    scale: [
      { label: 'n = 200,000 random letters from a and b', make: (g) => [g.str(200000, 'ab').split('')] },
      { label: 'n = 200,000, one long run', make: () => [new Array<string>(200000).fill('z')] },
    ],
    target: { time: 'O(n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Build a new string',
        time: 'O(n)',
        space: 'O(n)',
        idea: 'Append each character and its count to a StringBuilder, then copy the result back. Simple, but it breaks the constant-memory rule.',
      },
      {
        name: 'Read index and write index',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'One index reads runs, another writes the compressed form. The written text is never longer than what has been read, so writing in place never destroys unread data.',
      },
    ],
    hints: [
      'Use two indexes: one reads ahead to find where the current run ends, the other marks where the next compressed cell goes.',
      'To write a count such as 12, convert it to text and copy its digits one cell at a time.',
    ],
    why: 'A run of length 1 is written as 1 cell and a longer run of length L as at most 1 plus the number of digits of L, which is never more than L. So the write index can never pass the read index, and the unread part of the array is always intact.',
    solutions: {
      java: String.raw`class Solution {
    public int compress(char[] chars) {
        int write = 0, read = 0;
        while (read < chars.length) {
            char current = chars[read];
            int start = read;
            while (read < chars.length && chars[read] == current) read++;   // read to the end of this run
            chars[write++] = current;
            int length = read - start;
            if (length > 1) {
                for (char digit : String.valueOf(length).toCharArray()) chars[write++] = digit;
            }
        }
        return write;
    }
}`,
      js: String.raw`function compress(chars) {
  let write = 0, read = 0;
  while (read < chars.length) {
    const current = chars[read];
    const start = read;
    while (read < chars.length && chars[read] === current) read++;   // read to the end of this run
    chars[write++] = current;
    const length = read - start;
    if (length > 1) {
      for (const digit of String(length)) chars[write++] = digit;
    }
  }
  return write;
}`,
    },
  },
]
