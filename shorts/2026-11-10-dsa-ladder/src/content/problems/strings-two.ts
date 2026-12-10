// Strings, part two: ordering and greedy scans, parsing and simulation, and pattern matching.
import type { Problem } from '../types.ts'

export const problems: Problem[] = [
  {
    id: 'lc763',
    title: 'Partition Labels',
    difficulty: 'Medium',
    concept: 'strings',
    pattern: 'str-greedy',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/partition-labels/' }],
    statement: [
      'Cut the string `s` into as many pieces as possible so that every letter appears in at most one piece. The pieces are taken in order, so joining them again gives back `s`.',
      'Return the lengths of the pieces, from left to right.',
      'Only one way of cutting gives the most pieces, so there is exactly one correct list.',
    ],
    examples: [
      {
        args: ['abacbdedf'],
        expected: [5, 3, 1],
        explain: 'The pieces are "abacb", "ded" and "f". The first piece cannot stop at the second a, because b has already started and its last copy comes later.',
      },
      { args: ['abcda'], expected: [5], explain: 'The letter a is both first and last, so everything between its two copies is locked into one piece.' },
      { args: ['abc'], expected: [1, 1, 1], explain: 'No letter repeats, so every letter is its own piece.' },
    ],
    constraints: ['1 <= s.length <= 200000', 's holds only lowercase English letters'],
    signature: { name: 'partitionLabels', params: [{ name: 's', type: 'String' }], returns: 'List<Integer>' },
    tests: [
      { args: ['a'], expected: [1], note: 'one character' },
      { args: ['zzzz'], expected: [4], note: 'one letter repeated' },
      { args: ['abcdef'], expected: [1, 1, 1, 1, 1, 1], note: 'no letter repeats' },
      { args: ['aabbcc'], expected: [2, 2, 2], note: 'runs that sit side by side' },
      { args: ['abab'], expected: [4], note: 'two letters interleaved' },
      { args: ['abbcacddd'], expected: [6, 3], note: 'a letter inside the piece pushes its end further' },
      { args: ['zabcabcy'], expected: [1, 6, 1], note: 'single letters on both sides of a tangled block' },
      { args: ['qwertyqxzzxmnmn'], expected: [7, 4, 4], note: 'the first piece is held together by its first letter alone' },
    ],
    scale: [
      {
        label: 'n = 200,000: ten blocks of 20,000, each mixing two letters of its own',
        make: (g) => [Array.from({ length: 10 }, (_, k) => g.str(20000, 'abcdefghijklmnopqrst'.slice(2 * k, 2 * k + 2))).join('')],
      },
      { label: 'n = 200,000 random lowercase letters', make: (g) => [g.str(200000)] },
    ],
    target: { time: 'O(n)', space: 'O(1), a table of 26 positions' },
    ladder: [
      {
        name: 'Search for the last copy every time',
        time: 'O(n^2)',
        space: 'O(1)',
        idea: 'Walk through the string and, for each character, scan the rest of the string to find where that letter appears last. Stretch the current piece to that position, and cut when the walk reaches the end of the piece.',
      },
      {
        name: 'Merge letter intervals',
        time: 'O(n)',
        space: 'O(1), at most 26 intervals',
        idea: 'Record the first and last position of each letter, which gives at most 26 intervals. Sort them by start and merge the ones that overlap. Each merged interval is one piece.',
      },
      {
        name: 'Last positions, then one greedy scan',
        time: 'O(n)',
        space: 'O(1), a table of 26 positions',
        idea: 'One pass records the last position of every letter. A second pass keeps the furthest last position among the letters seen in the current piece, and closes the piece when the index reaches it.',
      },
    ],
    hints: [
      'If a piece contains the letter at index i, which other index must it also contain?',
      'Scan from the left and keep one number: the furthest last position of any letter seen in the current piece. What do you know when the scan index reaches that number?',
    ],
    why: 'A cut after index i is legal exactly when no letter appears on both sides of it, and whether one cut is legal does not depend on any other cut. So the most pieces come from using every legal cut. The scan finds them all: the index catches up with the furthest last position of the letters seen so far exactly when nothing to its left appears again to its right.',
    solutions: {
      java: String.raw`class Solution {
    public List<Integer> partitionLabels(String s) {
        int[] last = new int[26];
        for (int i = 0; i < s.length(); i++) last[s.charAt(i) - 'a'] = i;   // where each letter appears for the last time
        List<Integer> res = new ArrayList<>();
        int start = 0, end = 0;
        for (int i = 0; i < s.length(); i++) {
            end = Math.max(end, last[s.charAt(i) - 'a']);   // the piece must reach the last copy of every letter in it
            if (i == end) {                                 // nothing in the piece appears later, so cut here
                res.add(end - start + 1);
                start = i + 1;
            }
        }
        return res;
    }
}`,
      js: String.raw`function partitionLabels(s) {
  const last = new Array(26).fill(0);
  for (let i = 0; i < s.length; i++) last[s.charCodeAt(i) - 97] = i;   // where each letter appears for the last time
  const res = [];
  let start = 0, end = 0;
  for (let i = 0; i < s.length; i++) {
    end = Math.max(end, last[s.charCodeAt(i) - 97]);   // the piece must reach the last copy of every letter in it
    if (i === end) {                                   // nothing in the piece appears later, so cut here
      res.push(end - start + 1);
      start = i + 1;
    }
  }
  return res;
}`,
    },
    slow: String.raw`function partitionLabels(s) {
  const res = [];
  let start = 0, end = 0;
  for (let i = 0; i < s.length; i++) {
    let last = i;
    for (let j = i + 1; j < s.length; j++) {
      if (s[j] === s[i]) last = j;
    }
    end = Math.max(end, last);
    if (i === end) {
      res.push(end - start + 1);
      start = i + 1;
    }
  }
  return res;
}`,
  },

  {
    id: 'lc179',
    title: 'Largest Number',
    difficulty: 'Medium',
    concept: 'strings',
    pattern: 'str-greedy',
    links: [
      { site: 'LeetCode', url: 'https://leetcode.com/problems/largest-number/' },
      { site: 'GeeksforGeeks', url: 'https://www.geeksforgeeks.org/problems/largest-number-formed-from-an-array1117/1' },
    ],
    statement: [
      'Given an array of non-negative integers `nums`, write all of them next to each other in the order that gives the largest possible number. Every number is used exactly once and its digits stay together.',
      'Return the result as a string, because it can have far more digits than an `int` or a `long` can hold.',
      'The result has no extra leading zeros: when every number is 0, return "0" and not "000".',
    ],
    examples: [
      { args: [[10, 2]], expected: '210', explain: '"2" then "10" gives 210, which beats "10" then "2" = 102.' },
      { args: [[12, 121]], expected: '12121', explain: '12 goes first although it is the smaller number: 12121 beats 12112.' },
      { args: [[0, 0]], expected: '0', explain: 'Joining the zeros would give "00", which is written as "0".' },
    ],
    constraints: ['1 <= nums.length <= 50000', '0 <= nums[i] <= 2^31 - 1'],
    signature: { name: 'largestNumber', params: [{ name: 'nums', type: 'int[]' }], returns: 'String' },
    tests: [
      { args: [[0]], expected: '0', note: 'a single zero' },
      { args: [[0, 0, 0]], expected: '0', note: 'all zeros must give "0", not "000"' },
      { args: [[0, 0, 1]], expected: '100', note: 'zeros go last when another number is present' },
      { args: [[4, 40, 45, 6, 8]], expected: '8645440', note: 'one number is the start of another' },
      { args: [[824, 8247]], expected: '8248247', note: 'the shorter number wins a shared start' },
      { args: [[432, 43243]], expected: '43243432', note: 'the longer number wins a shared start' },
      { args: [[10, 100, 1000]], expected: '101001000', note: 'same leading digits, different lengths' },
      { args: [[5, 5, 50, 56]], expected: '565550', note: 'duplicates' },
      { args: [[2147483647, 2147483646]], expected: '21474836472147483646', note: 'values at the int limit: joining two of them as a number overflows even a long' },
    ],
    scale: [
      { label: 'n = 50,000 values with one to ten digits', make: (g) => [Array.from({ length: 50000 }, () => g.int(0, 10 ** g.int(1, 9)))] },
      { label: 'n = 50,000, only the values 0 to 120', make: (g) => [g.ints(50000, 0, 120)] },
    ],
    target: { time: 'O(n log n)', space: 'O(n)' },
    ladder: [
      {
        name: 'Try every order',
        time: 'O(n! * n)',
        space: 'O(n)',
        idea: 'Build the number for every arrangement and keep the largest. It only works for a handful of numbers.',
      },
      {
        name: 'Pick the best front number each time',
        time: 'O(n^2)',
        space: 'O(n)',
        idea: 'For two numbers a and b, a belongs in front when the text a then b is larger than b then a. Use that rule to pick the best remaining number again and again, which is a selection sort.',
      },
      {
        name: 'Sort with that rule',
        time: 'O(n log n)',
        space: 'O(n)',
        idea: 'Turn the numbers into strings and give the same pairwise rule to the library sort as its comparator. Join the sorted strings, and return "0" when the first one is "0".',
      },
    ],
    hints: [
      'Sorting by value does not work: 9 must come before 34, and 3 must come before 30. With only two numbers a and b, how would you decide which goes first?',
      'Compare the two joins, a then b against b then a. They have the same length, so the larger text is the larger number.',
      'What does the joined result look like when every number is 0?',
    ],
    why: 'The texts a + b and b + a have the same length, so the larger text is the larger number, and putting a first is right exactly when a + b is the larger one. This rule is a consistent order: if a goes before b and b goes before c, then a goes before c, so sorting by it is well defined. In any arrangement that is not sorted this way some neighbouring pair is in the wrong order, and swapping that pair makes the whole number larger without moving any other digit.',
    solutions: {
      java: String.raw`class Solution {
    public String largestNumber(int[] nums) {
        String[] parts = new String[nums.length];
        for (int i = 0; i < nums.length; i++) parts[i] = String.valueOf(nums[i]);
        // a goes first when "a then b" is the larger join. Both joins have the same length, so text order is number order.
        Arrays.sort(parts, (a, b) -> (b + a).compareTo(a + b));
        if (parts[0].equals("0")) return "0";   // the largest part is 0, so every part is 0
        StringBuilder sb = new StringBuilder();
        for (String part : parts) sb.append(part);
        return sb.toString();
    }
}`,
      js: String.raw`function largestNumber(nums) {
  const parts = nums.map(String);
  parts.sort((a, b) => {
    const ab = a + b, ba = b + a;            // same length, so text order is number order
    return ab > ba ? -1 : ab < ba ? 1 : 0;   // a goes first when "a then b" is the larger join
  });
  if (parts[0] === '0') return '0';          // the largest part is 0, so every part is 0
  return parts.join('');
}`,
    },
    slow: String.raw`function largestNumber(nums) {
  const parts = nums.map(String);
  for (let i = 0; i < parts.length; i++) {
    let best = i;
    for (let j = i + 1; j < parts.length; j++) {
      if (parts[j] + parts[best] > parts[best] + parts[j]) best = j;
    }
    const t = parts[i];
    parts[i] = parts[best];
    parts[best] = t;
  }
  if (parts[0] === '0') return '0';
  return parts.join('');
}`,
  },

  {
    id: 'lc32',
    title: 'Longest Valid Parentheses',
    difficulty: 'Hard',
    concept: 'strings',
    pattern: 'str-greedy',
    links: [
      { site: 'LeetCode', url: 'https://leetcode.com/problems/longest-valid-parentheses/' },
      { site: 'GeeksforGeeks', url: 'https://www.geeksforgeeks.org/problems/longest-valid-parentheses5657/1' },
    ],
    statement: [
      'The string `s` holds only the characters `(` and `)`. Return the length of the longest substring that is a correctly matched run of brackets.',
      'A run is correctly matched when every `(` is closed by a later `)` and every `)` closes an earlier `(`. So "()", "(())" and "()()" are matched, while ")(" and "(()" are not.',
      'A substring is a run of neighbouring characters. Return 0 when no matched substring exists.',
    ],
    examples: [
      { args: ['(()'], expected: 2, explain: 'The last two characters form "()". The first bracket is never closed.' },
      { args: [')()())'], expected: 4, explain: 'The matched part is "()()" in the middle.' },
      { args: [')('], expected: 0, explain: 'The two brackets are in the wrong order, so nothing is matched.' },
    ],
    constraints: ['0 <= s.length <= 200000', 's holds only the characters ( and )'],
    signature: { name: 'longestValidParentheses', params: [{ name: 's', type: 'String' }], returns: 'int' },
    tests: [
      { args: [''], expected: 0, note: 'empty string' },
      { args: ['('], expected: 0, note: 'a single bracket' },
      { args: ['()'], expected: 2, note: 'the smallest matched run' },
      { args: ['()(()'], expected: 2, note: 'an unclosed bracket keeps two runs apart' },
      { args: ['((())'], expected: 4, note: 'more opens than closes: counting from the left never sees equal counts' },
      { args: ['(()))())('], expected: 4, note: 'an extra close ends the first run' },
      { args: ['()(())'], expected: 6, note: 'side by side and nested runs join into one' },
      { args: [')()())()()()'], expected: 6, note: 'the longer run comes second' },
      { args: ['(()(((()'], expected: 2, note: 'two short runs separated by unclosed opens' },
    ],
    scale: [
      { label: 'n = 200,000: 100,000 opening brackets, then 100,000 closing', make: () => ['('.repeat(100000) + ')'.repeat(100000)] },
      { label: 'n = 200,000 random brackets', make: (g) => [g.str(200000, '()')] },
    ],
    target: { time: 'O(n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Count from every start',
        time: 'O(n^2)',
        space: 'O(1)',
        idea: 'From each start index walk right with a balance counter: plus one for an open, minus one for a close. Record the length whenever the balance is zero, and stop as soon as it goes negative.',
      },
      {
        name: 'Stack of indexes',
        time: 'O(n)',
        space: 'O(n)',
        idea: 'Push the index of every open bracket and pop on every close. Keep the index just before the current run at the bottom of the stack, so after a pop the run length is the current index minus the index on top.',
      },
      {
        name: 'Two counter passes',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'Count opens and closes from the left: equal counts mark a matched run, and more closes than opens resets both counters. That pass misses runs that have unclosed opens in front of them, so repeat it from the right with the roles swapped.',
      },
    ],
    hints: [
      'Walk left to right counting opens and closes. What do you know when the two counts are equal? What must you do when the closes get ahead?',
      'That pass returns 0 for "(()", because the counts never become equal. What would the same walk see if it started at the right end?',
      'If you solve it with a stack first: store indexes, not characters, and keep the index just before the current run as a base at the bottom.',
    ],
    why: 'Pair up every bracket that can be paired. The brackets left over are some `)` followed by some `(`, and the matched runs are exactly the stretches between leftovers. A run with a leftover `)` or the start of the string on its left is measured exactly by the left-to-right pass, which restarts at every leftover `)`. Every other run has only a leftover `(` or the end of the string on its right, and the right-to-left pass measures it the same way.',
    solutions: {
      java: String.raw`class Solution {
    public int longestValidParentheses(String s) {
        int best = 0;
        int open = 0, close = 0;
        for (int i = 0; i < s.length(); i++) {                     // left to right
            if (s.charAt(i) == '(') open++;
            else close++;
            if (open == close) best = Math.max(best, 2 * close);   // everything since the last reset is matched
            else if (close > open) open = close = 0;               // this ) has no partner, so no run can contain it
        }
        open = close = 0;
        for (int i = s.length() - 1; i >= 0; i--) {                // right to left, with the roles swapped
            if (s.charAt(i) == '(') open++;
            else close++;
            if (open == close) best = Math.max(best, 2 * open);
            else if (open > close) open = close = 0;               // this ( has no partner to its right
        }
        return best;
    }
}`,
      js: String.raw`function longestValidParentheses(s) {
  let best = 0;
  let open = 0, close = 0;
  for (let i = 0; i < s.length; i++) {                      // left to right
    if (s[i] === '(') open++;
    else close++;
    if (open === close) best = Math.max(best, 2 * close);   // everything since the last reset is matched
    else if (close > open) open = close = 0;                // this ) has no partner, so no run can contain it
  }
  open = close = 0;
  for (let i = s.length - 1; i >= 0; i--) {                 // right to left, with the roles swapped
    if (s[i] === '(') open++;
    else close++;
    if (open === close) best = Math.max(best, 2 * open);
    else if (open > close) open = close = 0;                // this ( has no partner to its right
  }
  return best;
}`,
    },
    slow: String.raw`function longestValidParentheses(s) {
  let best = 0;
  for (let i = 0; i < s.length; i++) {
    let balance = 0;
    for (let j = i; j < s.length; j++) {
      balance += s[j] === '(' ? 1 : -1;
      if (balance < 0) break;
      if (balance === 0) best = Math.max(best, j - i + 1);
    }
  }
  return best;
}`,
  },

  {
    id: 'lc8',
    title: 'String to Integer (atoi)',
    difficulty: 'Medium',
    concept: 'strings',
    pattern: 'str-parsing',
    links: [
      { site: 'LeetCode', url: 'https://leetcode.com/problems/string-to-integer-atoi/' },
      { site: 'GeeksforGeeks', url: 'https://www.geeksforgeeks.org/problems/implement-atoi/1' },
    ],
    statement: [
      'Read a 32-bit signed integer from the start of the string `s` and return it. The rules follow the C function `atoi` and apply in this order:',
      '- Skip any spaces at the start.',
      '- Read one optional sign, `+` or `-`. Without a sign the number is positive.',
      '- Read digits until the first character that is not a digit, or until the string ends. Everything after the digits is ignored.',
      'If no digit was read, return 0. If the number is below -2^31, return -2^31, which is -2147483648. If it is above 2^31 - 1, return 2^31 - 1, which is 2147483647.',
    ],
    examples: [
      { args: ['   -17 apples'], expected: -17, explain: 'The spaces are skipped, the sign is read, then the digits 1 and 7. Reading stops at the space after them.' },
      { args: ['apples 17'], expected: 0, explain: 'The first character is not a space, a sign or a digit, so no digit is read.' },
      { args: ['4000000000'], expected: 2147483647, explain: 'The value is above 2^31 - 1, so the largest int is returned.' },
    ],
    constraints: ['0 <= s.length <= 200000', 's holds English letters, digits, spaces and the characters +, - and .'],
    signature: { name: 'myAtoi', params: [{ name: 's', type: 'String' }], returns: 'int' },
    tests: [
      { args: [''], expected: 0, note: 'empty string' },
      { args: ['     '], expected: 0, note: 'only spaces' },
      { args: ['+7'], expected: 7, note: 'an explicit plus sign' },
      { args: ['-+12'], expected: 0, note: 'a second sign is not a digit, so no digit is read' },
      { args: ['  0000000000012345678 km'], expected: 12345678, note: 'leading zeros are not overflow, and text after the digits is ignored' },
      { args: ['0-1'], expected: 0, note: 'a sign after the first digit ends the number' },
      { args: ['2147483648'], expected: 2147483647, note: 'one above the largest int' },
      { args: ['-2147483648'], expected: -2147483648, note: 'exactly the smallest int' },
      { args: ['-99999999999999999999'], expected: -2147483648, note: 'twenty digits: the value must be clamped before it overflows a long' },
    ],
    scale: [
      {
        label: 'n = 200,000: spaces, a plus sign, 100,000 zeros, then 2147483646 and letters',
        make: (g) => [' '.repeat(50000) + '+' + '0'.repeat(100000) + '2147483646' + g.str(49989)],
      },
      {
        label: 'n = 200,000: 100,000 spaces, a minus sign, then 99,999 random digits',
        make: (g) => [' '.repeat(100000) + '-' + g.str(99999, '0123456789')],
      },
    ],
    target: { time: 'O(n)', space: 'O(1)' },
    ladder: [
      {
        name: 'Cut out the number, then convert it',
        time: 'O(n)',
        space: 'O(n)',
        idea: 'Skip the spaces, copy the sign and the digits into a new string, and convert that string with a wider type. It needs extra memory, and twenty digits overflow even a long, so the copy still needs its own length check.',
      },
      {
        name: 'One pass with a check before every digit',
        time: 'O(n)',
        space: 'O(1)',
        idea: 'Keep the value so far in an int. Before adding a digit, test whether value * 10 + digit would pass 2^31 - 1, and if so return the limit for the sign. Nothing is copied and nothing overflows.',
      },
    ],
    hints: [
      'Handle the three stages strictly in order: spaces, one sign, digits. What should happen when the string ends in the middle of a stage?',
      'An int cannot tell you that it has overflowed, so test before you multiply. When is value * 10 + digit greater than 2^31 - 1? Rearrange the test so that no step of it overflows.',
      'Does -2147483648 need a case of its own? Compare its size with the largest positive int.',
    ],
    why: 'The value grows by one digit at a time and the test runs before the multiplication, so the running value never leaves the `int` range. A size above 2^31 - 1 is replaced by the limit for its sign, and that is also right for -2^31 itself, whose size is exactly one more than the largest positive value. The three stages run strictly in order and each character is read once, so the first character that does not fit the current stage ends the number.',
    solutions: {
      java: String.raw`class Solution {
    public int myAtoi(String s) {
        int n = s.length(), i = 0;
        while (i < n && s.charAt(i) == ' ') i++;                      // stage 1: leading spaces
        boolean negative = false;
        if (i < n && (s.charAt(i) == '+' || s.charAt(i) == '-')) {    // stage 2: one optional sign
            negative = s.charAt(i) == '-';
            i++;
        }
        int value = 0;
        while (i < n && s.charAt(i) >= '0' && s.charAt(i) <= '9') {   // stage 3: digits, until anything else
            int digit = s.charAt(i) - '0';
            // value * 10 + digit > MAX_VALUE, rearranged so that nothing overflows
            if (value > (Integer.MAX_VALUE - digit) / 10) {
                return negative ? Integer.MIN_VALUE : Integer.MAX_VALUE;
            }
            value = value * 10 + digit;
            i++;
        }
        return negative ? -value : value;
    }
}`,
      js: String.raw`function myAtoi(s) {
  const n = s.length;
  let i = 0;
  while (i < n && s[i] === ' ') i++;                  // stage 1: leading spaces
  let negative = false;
  if (i < n && (s[i] === '+' || s[i] === '-')) {      // stage 2: one optional sign
    negative = s[i] === '-';
    i++;
  }
  const MAX = 2147483647;
  let value = 0;
  while (i < n && s[i] >= '0' && s[i] <= '9') {       // stage 3: digits, until anything else
    const digit = s.charCodeAt(i) - 48;
    // value * 10 + digit > MAX, rearranged the same way as in a language with a real int
    if (value > Math.floor((MAX - digit) / 10)) return negative ? -2147483648 : MAX;
    value = value * 10 + digit;
    i++;
  }
  return negative ? -value : value;
}`,
    },
  },

  {
    id: 'lc12',
    title: 'Integer to Roman',
    difficulty: 'Medium',
    concept: 'strings',
    pattern: 'str-parsing',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/integer-to-roman/' }],
    statement: [
      'Given an integer `num` from 1 to 3999, return it written as a Roman numeral.',
      'There are seven symbols: I = 1, V = 5, X = 10, L = 50, C = 100, D = 500 and M = 1000. A numeral is written from the largest value to the smallest and the values are added, so 8 is VIII and 2026 is MMXXVI.',
      'A symbol is never written four times in a row. Instead, a 4 or a 9 in any decimal place is written as a smaller symbol in front of a larger one, which subtracts it: IV = 4, IX = 9, XL = 40, XC = 90, CD = 400 and CM = 900. These six pairs are the only ones allowed.',
    ],
    examples: [
      { args: [14], expected: 'XIV', explain: 'X = 10, then IV = 4.' },
      { args: [2026], expected: 'MMXXVI', explain: 'MM = 2000, XX = 20 and VI = 6. The zero in the hundreds place adds nothing.' },
      { args: [949], expected: 'CMXLIX', explain: 'CM = 900, XL = 40 and IX = 9.' },
    ],
    constraints: ['1 <= num <= 3999'],
    signature: { name: 'intToRoman', params: [{ name: 'num', type: 'int' }], returns: 'String' },
    tests: [
      { args: [1], expected: 'I', note: 'smallest value' },
      { args: [3999], expected: 'MMMCMXCIX', note: 'largest value' },
      { args: [3888], expected: 'MMMDCCCLXXXVIII', note: 'the longest numeral in range, 15 symbols' },
      { args: [444], expected: 'CDXLIV', note: 'a 4 in every place' },
      { args: [999], expected: 'CMXCIX', note: 'a 9 in every place' },
      { args: [49], expected: 'XLIX', note: 'not IL: only the six listed pairs exist' },
      { args: [1666], expected: 'MDCLXVI', note: 'every symbol once, from largest to smallest' },
      { args: [1000], expected: 'M', note: 'a round thousand' },
      { args: [2005], expected: 'MMV', note: 'two zero digits in the middle' },
    ],
    scale: [
      { label: 'a random value from 1,000 to 3,999', make: (g) => [g.int(1000, 3999)] },
      { label: 'a random value from 1 to 999', make: (g) => [g.int(1, 999)] },
    ],
    target: { time: 'O(1)', space: 'O(1)' },
    ladder: [
      {
        name: 'Digit by digit with special cases',
        time: 'O(1)',
        space: 'O(1)',
        idea: 'Split the number into thousands, hundreds, tens and ones. Write each digit with its own if-else rules for 4, for 9 and for 5 to 8. It works, but the same logic is written out three times with different symbols.',
      },
      {
        name: 'One table per decimal place',
        time: 'O(1)',
        space: 'O(1)',
        idea: 'Store the ten numerals for each place, for example "", "X", "XX", "XXX", "XL" and so on for the tens. The answer is four lookups joined together.',
      },
      {
        name: 'Greedy over 13 values',
        time: 'O(1), at most 15 symbols are written',
        space: 'O(1)',
        idea: 'List the seven symbols and the six subtractive pairs from 1000 down to 1. Keep writing the largest value that still fits and subtract it from the number.',
      },
    ],
    hints: [
      'Treat IV, IX, XL, XC, CD and CM as symbols in their own right. How many values does the table hold then?',
      'Walk the table from the largest value down. While the value fits into what is left of num, write its symbol and subtract it.',
    ],
    why: 'The standard numeral for a number always begins with the largest of the 13 listed values that fits into it: a leading 9 or 4 begins with its subtractive pair, a leading 5 to 8 with the five-symbol, and a leading 1 to 3 with the one-symbol. Taking that value away leaves a smaller number whose numeral is the rest of the answer, so repeating the step spells the whole numeral. The table has 13 entries and no value is taken more than three times, so the work does not grow with the input.',
    solutions: {
      java: String.raw`class Solution {
    public String intToRoman(int num) {
        // the seven symbols plus the six subtractive pairs, largest first
        int[] values = {1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1};
        String[] symbols = {"M", "CM", "D", "CD", "C", "XC", "L", "XL", "X", "IX", "V", "IV", "I"};
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < values.length; i++) {
            while (num >= values[i]) {   // the largest value that fits is always the next part of the numeral
                sb.append(symbols[i]);
                num -= values[i];
            }
        }
        return sb.toString();
    }
}`,
      js: String.raw`function intToRoman(num) {
  // the seven symbols plus the six subtractive pairs, largest first
  const values = [1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1];
  const symbols = ['M', 'CM', 'D', 'CD', 'C', 'XC', 'L', 'XL', 'X', 'IX', 'V', 'IV', 'I'];
  let out = '';
  for (let i = 0; i < values.length; i++) {
    while (num >= values[i]) {   // the largest value that fits is always the next part of the numeral
      out += symbols[i];
      num -= values[i];
    }
  }
  return out;
}`,
    },
  },

  {
    id: 'lc6',
    title: 'Zigzag Conversion',
    difficulty: 'Medium',
    concept: 'strings',
    pattern: 'str-parsing',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/zigzag-conversion/' }],
    statement: [
      'Write the characters of `s` in a zigzag over `numRows` rows: straight down from the top row to the bottom row, then diagonally back up one row at a time, then down again, until the string ends.',
      'Now read the rows from top to bottom, each one from left to right, skipping the gaps. Return the characters in that order as one string.',
      'With 3 rows, the letters of "ABCDEFG" land on rows 1, 2, 3, 2, 1, 2, 3. Row 1 gets A and E, row 2 gets B, D and F, and row 3 gets C and G, so the answer is "AEBDFCG".',
    ],
    examples: [
      {
        args: ['ABCDEFGHIJ', 4],
        expected: 'AGBFHCEIDJ',
        explain: 'The letters land on rows 1, 2, 3, 4, 3, 2, 1, 2, 3, 4. Row 1 holds A, G. Row 2 holds B, F, H. Row 3 holds C, E, I. Row 4 holds D, J.',
      },
      { args: ['ABCDEF', 2], expected: 'ACEBDF', explain: 'With two rows the letters simply alternate between the rows.' },
      { args: ['HELLO', 1], expected: 'HELLO', explain: 'With one row there is no zigzag, so the string is unchanged.' },
    ],
    constraints: ['1 <= s.length <= 200000', '1 <= numRows <= 200000', 's holds English letters and the characters , and .'],
    signature: {
      name: 'convert',
      params: [
        { name: 's', type: 'String' },
        { name: 'numRows', type: 'int' },
      ],
      returns: 'String',
    },
    tests: [
      { args: ['A', 1], expected: 'A', note: 'one character, one row' },
      { args: ['AB', 1], expected: 'AB', note: 'one row: there is no direction to flip' },
      { args: ['ABC', 5], expected: 'ABC', note: 'more rows than characters' },
      { args: ['ABCDEF', 6], expected: 'ABCDEF', note: 'exactly as many rows as characters' },
      { args: ['ABCD', 2], expected: 'ACBD', note: 'two rows' },
      { args: ['ABCDE', 4], expected: 'ABCED', note: 'the string ends on the way back up' },
      { args: ['ABCDEFGHIJKLMNOP', 5], expected: 'AIBHJPCGKODFLNEM', note: 'two full trips over five rows' },
      { args: ['Hi,there.', 3], expected: 'Hh.itee,r', note: 'commas and full stops are ordinary characters' },
    ],
    scale: [
      { label: 'n = 200,000 letters over 20,000 rows', make: (g) => [g.str(200000), 20000] },
      { label: 'n = 200,000 letters over 3 rows', make: (g) => [g.str(200000), 3] },
      { label: 'n = 200,000 letters over 199,999 rows', make: (g) => [g.str(200000), 199999] },
    ],
    target: { time: 'O(n)', space: 'O(1) extra, not counting the output' },
    ladder: [
      {
        name: 'Draw the grid',
        time: 'O(n * numRows)',
        space: 'O(n * numRows)',
        idea: 'Fill a grid with numRows rows by moving down and then diagonally up, then read it row by row and skip the empty cells. Most of the grid is empty, so most of the work is wasted.',
      },
      {
        name: 'One bucket per row',
        time: 'O(n)',
        space: 'O(n)',
        idea: 'Keep a StringBuilder for each row, a current row and a direction. Append each character to its row and flip the direction at the top and bottom rows. Join the rows at the end.',
      },
      {
        name: 'Jump along each row by the cycle length',
        time: 'O(n)',
        space: 'O(1) extra, not counting the output',
        idea: 'One trip down and back up uses 2 * numRows - 2 characters, then the pattern repeats. So the indexes that land on a row can be computed directly: one per cycle on the way down and, for the middle rows, one more on the way up.',
      },
    ],
    hints: [
      'How many characters are written before the zigzag is back on the top row? Call that the cycle length, and check what it is when numRows is 1.',
      'A simple way first: keep one bucket per row and walk the string with a current row and a direction that flips at the top and bottom.',
      'To do without the buckets: inside one cycle, which offsets land on row r? The top and bottom rows get one character per cycle, the rows between them get two.',
    ],
    why: 'One trip down and back up covers 2 * numRows - 2 characters, and after that the pattern repeats exactly, so the row of the character at index i depends only on i modulo that cycle length. Inside one cycle, row r is visited at offset r on the way down and, when it is not the top or bottom row, at offset cycle - r on the way up. Reading those two offsets cycle by cycle lists each row from left to right, which is the order the answer needs.',
    solutions: {
      java: String.raw`class Solution {
    public String convert(String s, int numRows) {
        int n = s.length();
        if (numRows == 1 || numRows >= n) return s;   // one row, or a single trip down: nothing moves
        int cycle = 2 * numRows - 2;                  // characters in one trip down and back up
        StringBuilder sb = new StringBuilder(n);
        for (int row = 0; row < numRows; row++) {
            for (int j = row; j < n; j += cycle) {
                sb.append(s.charAt(j));               // written on the way down
                int up = j + cycle - 2 * row;         // written on the way back up, in the same cycle
                if (row > 0 && row < numRows - 1 && up < n) sb.append(s.charAt(up));
            }
        }
        return sb.toString();
    }
}`,
      js: String.raw`function convert(s, numRows) {
  const n = s.length;
  if (numRows === 1 || numRows >= n) return s;   // one row, or a single trip down: nothing moves
  const cycle = 2 * numRows - 2;                 // characters in one trip down and back up
  const out = [];
  for (let row = 0; row < numRows; row++) {
    for (let j = row; j < n; j += cycle) {
      out.push(s[j]);                            // written on the way down
      const up = j + cycle - 2 * row;            // written on the way back up, in the same cycle
      if (row > 0 && row < numRows - 1 && up < n) out.push(s[up]);
    }
  }
  return out.join('');
}`,
    },
    slow: String.raw`function convert(s, numRows) {
  if (numRows === 1) return s;
  const cycle = 2 * numRows - 2;
  const out = [];
  for (let row = 0; row < numRows; row++) {
    for (let i = 0; i < s.length; i++) {
      const offset = i % cycle;
      const r = offset < numRows ? offset : cycle - offset;
      if (r === row) out.push(s[i]);
    }
  }
  return out.join('');
}`,
  },

  {
    id: 'lc165',
    title: 'Compare Version Numbers',
    difficulty: 'Medium',
    concept: 'strings',
    pattern: 'str-parsing',
    links: [{ site: 'LeetCode', url: 'https://leetcode.com/problems/compare-version-numbers/' }],
    statement: [
      'A version number is a list of revisions separated by dots, such as "1.20.3". Each revision is a whole number written in digits, and it may have leading zeros.',
      'Compare `version1` with `version2` revision by revision, from left to right. Revisions are compared as numbers, so "01" equals "1". When one version has fewer revisions than the other, its missing revisions count as 0.',
      'Return -1 if `version1` is the smaller version, 1 if it is the larger, and 0 if the two are equal.',
    ],
    examples: [
      { args: ['2.5', '2.12'], expected: -1, explain: 'The second revisions are 5 and 12, and 5 is smaller. Comparing the text "5" with "12" would get this wrong.' },
      { args: ['3.07', '3.7'], expected: 0, explain: 'Leading zeros are ignored, so both second revisions are 7.' },
      { args: ['1.0.1', '1'], expected: 1, explain: 'The missing revisions of "1" count as 0, and the third revision of version1 is 1.' },
    ],
    constraints: [
      '1 <= version1.length, version2.length <= 300000',
      'Both versions hold only digits and dots, start and end with a digit, and never have two dots in a row',
      'Every revision fits in a 32-bit signed integer once its leading zeros are dropped',
    ],
    signature: {
      name: 'compareVersion',
      params: [
        { name: 'version1', type: 'String' },
        { name: 'version2', type: 'String' },
      ],
      returns: 'int',
    },
    tests: [
      { args: ['0', '0'], expected: 0, note: 'smallest input' },
      { args: ['1.10', '1.9'], expected: 1, note: 'numbers, not text: 10 is greater than 9' },
      { args: ['7.5.2.4', '7.5.3'], expected: -1, note: 'decided at the third revision, although version1 has more revisions' },
      { args: ['1', '1.0.0.0'], expected: 0, note: 'extra revisions that are all zero' },
      { args: ['1.0.0.1', '1'], expected: 1, note: 'a non-zero revision far past the end of the shorter version' },
      { args: ['0001.02', '1.2'], expected: 0, note: 'leading zeros in every revision' },
      { args: ['1.2147483647', '1.2147483646'], expected: 1, note: 'revisions at the int limit' },
      { args: ['3.00000000000000000000004', '3.5'], expected: -1, note: 'a long run of leading zeros must not overflow' },
      { args: ['0.9', '1.0'], expected: -1, note: 'the first revision decides, whatever comes after it' },
    ],
    scale: [
      {
        label: '40,000 equal revisions, one side written with leading zeros, then a final revision of 1 against nothing',
        make: (g) => {
          const parts = g.ints(40000, 0, 9999)
          return [parts.join('.'), parts.map((p) => '00' + p).join('.') + '.0.0.1']
        },
      },
      {
        label: '40,000 equal revisions, one side written with leading zeros and three extra zero revisions',
        make: (g) => {
          const parts = g.ints(40000, 0, 9999)
          return [parts.map((p) => '00' + p).join('.') + '.0.0.0', parts.join('.')]
        },
      },
    ],
    target: { time: 'O(n + m) for versions of n and m characters', space: 'O(1)' },
    ladder: [
      {
        name: 'Split, then compare the lists',
        time: 'O(n + m)',
        space: 'O(n + m)',
        idea: 'Split both strings at the dots, convert each piece to a number and compare position by position, using 0 past the end of the shorter list.',
      },
      {
        name: 'Two pointers, parse as you go',
        time: 'O(n + m) for versions of n and m characters',
        space: 'O(1)',
        idea: 'Keep one index in each string. Build the next revision of each as a number, digit by digit, until a dot or the end of the string. Compare the two numbers, then step over the dots.',
      },
    ],
    hints: [
      'Why does comparing the two strings as text fail for "1.2" and "1.10"?',
      'You do not need split. Keep an index in each string and build the next revision as a number, digit by digit, until you reach a dot or the end.',
      'What number should a version give once it has no revisions left?',
    ],
    why: 'The two versions are equal in every revision compared so far, so the first pair of revisions that differs decides the answer and nothing after it can change it. Building each revision as a number makes leading zeros vanish, and a version that has run out of characters yields 0 for every further revision, which is exactly the padding rule. Each character is read once and no pieces are stored.',
    solutions: {
      java: String.raw`class Solution {
    public int compareVersion(String version1, String version2) {
        int n1 = version1.length(), n2 = version2.length();
        int i = 0, j = 0;
        while (i < n1 || j < n2) {
            int a = 0, b = 0;                            // a version that has run out contributes 0
            while (i < n1 && version1.charAt(i) != '.') {
                a = a * 10 + (version1.charAt(i) - '0');   // leading zeros add nothing
                i++;
            }
            while (j < n2 && version2.charAt(j) != '.') {
                b = b * 10 + (version2.charAt(j) - '0');
                j++;
            }
            if (a != b) return a < b ? -1 : 1;           // the first revision that differs decides
            i++;                                         // step over the dots
            j++;
        }
        return 0;
    }
}`,
      js: String.raw`function compareVersion(version1, version2) {
  const n1 = version1.length, n2 = version2.length;
  let i = 0, j = 0;
  while (i < n1 || j < n2) {
    let a = 0, b = 0;                               // a version that has run out contributes 0
    while (i < n1 && version1[i] !== '.') {
      a = a * 10 + (version1.charCodeAt(i) - 48);   // leading zeros add nothing
      i++;
    }
    while (j < n2 && version2[j] !== '.') {
      b = b * 10 + (version2.charCodeAt(j) - 48);
      j++;
    }
    if (a !== b) return a < b ? -1 : 1;             // the first revision that differs decides
    i++;                                            // step over the dots
    j++;
  }
  return 0;
}`,
    },
  },
]
