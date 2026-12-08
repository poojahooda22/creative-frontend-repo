import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

public class Main {
    static Map<String, Integer> lcsMemo = new HashMap<>();

    static int lcs(String a, int i, String b, int j) {
        if (i == a.length() || j == b.length()) return 0;
        String key = i + "," + j;
        Integer hit = lcsMemo.get(key);
        if (hit != null) return hit;
        int r;
        if (a.charAt(i) == b.charAt(j)) r = 1 + lcs(a, i + 1, b, j + 1);
        else r = Math.max(lcs(a, i + 1, b, j), lcs(a, i, b, j + 1));
        lcsMemo.put(key, r);
        return r;
    }

    static Map<Long, Long> fibMemo = new HashMap<>();

    static long fib(long n) {
        if (n < 2) return n;
        Long hit = fibMemo.get(n);
        if (hit != null) return hit;
        long r = fib(n - 1) + fib(n - 2);
        fibMemo.put(n, r);
        return r;
    }

    static Integer[][] grid;

    static int paths(int r, int c) {
        if (r == 0 || c == 0) return 1;
        if (grid[r][c] != null) return grid[r][c];
        int v = paths(r - 1, c) + paths(r, c - 1);
        grid[r][c] = v;
        return v;
    }

    static int uniquePaths(int rows, int cols) {
        grid = new Integer[rows][cols];
        return paths(rows - 1, cols - 1);
    }

    static boolean wordBreak(String s, Set<String> dict, int start, Boolean[] memo) {
        if (start == s.length()) return true;
        if (memo[start] != null) return memo[start];
        boolean ok = false;
        for (int end = start + 1; end <= s.length() && !ok; end++) {
            if (dict.contains(s.substring(start, end)) && wordBreak(s, dict, end, memo)) ok = true;
        }
        memo[start] = ok;
        return ok;
    }

    static boolean wordBreak(String s, String... words) {
        Set<String> dict = new HashSet<>();
        for (String w : words) dict.add(w);
        return wordBreak(s, dict, 0, new Boolean[s.length()]);
    }

    public static void main(String[] args) {
        System.out.println(lcs("abcbdab", 0, "bdcaba", 0));
        System.out.println("cache entries " + lcsMemo.size());
        lcsMemo.clear();
        System.out.println(lcs("", 0, "abc", 0) + " " + lcs("a", 0, "a", 0));
        System.out.println(fib(10) + " " + fib(50) + " " + fib(90));
        System.out.println("fib cache " + fibMemo.size());
        System.out.println(fib(0) + " " + fib(1));
        System.out.println(uniquePaths(3, 7) + " " + uniquePaths(3, 2) + " " + uniquePaths(1, 1) + " " + uniquePaths(1, 5));
        System.out.println(uniquePaths(10, 10));
        System.out.println(grid[9][9] + " " + grid[0][0]);
        System.out.println(wordBreak("leetcode", "leet", "code"));
        System.out.println(wordBreak("applepenapple", "apple", "pen"));
        System.out.println(wordBreak("catsandog", "cats", "dog", "sand", "and", "cat"));
        System.out.println(wordBreak("", "a"));
        System.out.println(wordBreak("aaaaaaaaaaaaaaaaaaaaaab", "a", "aa", "aaa"));
    }
}
