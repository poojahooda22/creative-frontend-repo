import java.util.*;

public class Main {
    static int calls = 0;

    static long fact(int n) { return n <= 1 ? 1 : n * fact(n - 1); }
    static int factInt(int n) { return n <= 1 ? 1 : n * factInt(n - 1); }
    static int fib(int n) { calls++; return n < 2 ? n : fib(n - 1) + fib(n - 2); }
    static long fibMemo(int n, long[] memo) {
        if (n < 2) return n;
        if (memo[n] != 0) return memo[n];
        return memo[n] = fibMemo(n - 1, memo) + fibMemo(n - 2, memo);
    }
    static long power(long b, int e) {
        if (e == 0) return 1;
        long h = power(b, e / 2);
        return e % 2 == 0 ? h * h : h * h * b;
    }
    static long powMod(long b, long e, long m) {
        if (e == 0) return 1;
        long h = powMod(b, e / 2, m);
        h = h * h % m;
        return e % 2 == 1 ? h * b % m : h;
    }
    static int gcd(int a, int b) { return b == 0 ? a : gcd(b, a % b); }
    static int hanoi(int n, char from, char to, char via, StringBuilder log) {
        if (n == 0) return 0;
        int c = hanoi(n - 1, from, via, to, log);
        if (log.length() < 40) log.append(from).append("->").append(to).append(' ');
        return c + 1 + hanoi(n - 1, via, to, from, log);
    }
    static void permute(String prefix, String rest, List<String> out) {
        if (rest.isEmpty()) { out.add(prefix); return; }
        for (int i = 0; i < rest.length(); i++) permute(prefix + rest.charAt(i), rest.substring(0, i) + rest.substring(i + 1), out);
    }
    static boolean isEven(int n) { return n == 0 ? true : isOdd(n - 1); }
    static boolean isOdd(int n) { return n == 0 ? false : isEven(n - 1); }
    static int sumDigits(int n) { return n < 10 ? n : n % 10 + sumDigits(n / 10); }
    static String reverse(String s) { return s.isEmpty() ? "" : reverse(s.substring(1)) + s.charAt(0); }
    static boolean isPal(String s, int i, int j) { return i >= j || (s.charAt(i) == s.charAt(j) && isPal(s, i + 1, j - 1)); }
    static int ackermann(int m, int n) { return m == 0 ? n + 1 : n == 0 ? ackermann(m - 1, 1) : ackermann(m - 1, ackermann(m, n - 1)); }
    static void subsets(int[] a, int i, String cur, List<String> out) {
        if (i == a.length) { out.add("{" + cur.trim() + "}"); return; }
        subsets(a, i + 1, cur, out);
        subsets(a, i + 1, cur + a[i] + " ", out);
    }
    static int depth(int n) { return n == 0 ? 0 : 1 + depth(n - 1); }
    static int collatz(long n) { return n == 1 ? 0 : 1 + collatz(n % 2 == 0 ? n / 2 : 3 * n + 1); }
    static int binSearch(int[] a, int t, int lo, int hi) {
        if (lo > hi) return -1;
        int mid = lo + (hi - lo) / 2;
        return a[mid] == t ? mid : a[mid] < t ? binSearch(a, t, mid + 1, hi) : binSearch(a, t, lo, mid - 1);
    }

    public static void main(String[] args) {
        System.out.println("fact " + fact(0) + " " + fact(5) + " " + fact(20) + " " + fact(21) + " " + fact(25));
        System.out.println("factInt " + factInt(12) + " " + factInt(13) + " " + factInt(20));
        System.out.println("fib " + fib(20) + " calls " + calls);
        System.out.println("fibMemo " + fibMemo(90, new long[91]) + " " + fibMemo(92, new long[93]));
        System.out.println("power " + power(2, 10) + " " + power(3, 40) + " " + power(2, 62) + " " + power(2, 63) + " " + power(2, 64) + " " + power(-2, 3));
        System.out.println("powMod " + powMod(2, 1000, 1_000_000_007L) + " " + powMod(3, 0, 7) + " " + powMod(5, 117, 19));
        System.out.println("gcd " + gcd(48, 18) + " " + gcd(17, 5) + " " + gcd(0, 9) + " " + gcd(100, 100));
        StringBuilder log = new StringBuilder();
        System.out.println("hanoi " + hanoi(10, 'A', 'C', 'B', log) + " " + hanoi(3, 'A', 'C', 'B', new StringBuilder()));
        System.out.println(log.toString().trim());
        List<String> perms = new ArrayList<>();
        permute("", "abc", perms);
        System.out.println("perms " + perms);
        List<String> p4 = new ArrayList<>();
        permute("", "aab", p4);
        System.out.println("dups " + p4 + " " + new TreeSet<>(p4));
        System.out.println("even/odd " + isEven(10) + " " + isOdd(7) + " " + isEven(7) + " " + isOdd(0));
        System.out.println("digits " + sumDigits(98765) + " " + sumDigits(0) + " " + sumDigits(Integer.MAX_VALUE));
        System.out.println("rev " + reverse("recursion") + " [" + reverse("") + "] " + isPal("racecar", 0, 6) + " " + isPal("ab", 0, 1));
        System.out.println("ack " + ackermann(2, 3) + " " + ackermann(3, 3));
        List<String> subs = new ArrayList<>();
        subsets(new int[]{1, 2, 3}, 0, "", subs);
        System.out.println("subsets " + subs.size() + " " + subs);
        System.out.println("depth " + depth(5000));
        System.out.println("collatz " + collatz(27) + " " + collatz(1) + " " + collatz(97));
        int[] sorted = {1, 3, 5, 7, 9, 11};
        System.out.println("bs " + binSearch(sorted, 7, 0, 5) + " " + binSearch(sorted, 4, 0, 5) + " " + binSearch(sorted, 1, 0, 5) + " " + binSearch(sorted, 11, 0, 5));
    }
}
