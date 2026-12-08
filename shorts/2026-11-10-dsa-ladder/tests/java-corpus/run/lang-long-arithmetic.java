public class Main {
    static long f(long x) { return x * 2; }
    public static void main(String[] args) {
        long m = Long.MAX_VALUE;
        System.out.println("max " + m + " min " + Long.MIN_VALUE);
        System.out.println("max+1 " + (m + 1));
        System.out.println("min-1 " + (Long.MIN_VALUE - 1));
        System.out.println("max*2 " + (m * 2));
        System.out.println("max*max " + (m * m));
        System.out.println("neg-min " + (-Long.MIN_VALUE));
        System.out.println("abs-min " + Math.abs(Long.MIN_VALUE));
        int a = 100000, b = 100000;
        System.out.println("int-prod " + (a * b));
        System.out.println("cast-after " + (long) (a * b));
        System.out.println("cast-before " + ((long) a * b));
        System.out.println("L-suffix " + (a * 100000L) + " " + (100000 * 100000) + " " + (100000L * 100000));
        long big = 3_000_000_000L;
        System.out.println("big " + big + " " + (big * 3) + " " + (big * big) + " " + (big * big * 2));
        System.out.println("int-lit " + (int) big + " " + (int) (big + 1) + " " + (int) (big * 4));
        long sum = 0;
        for (int i = 1; i <= 100000; i++) sum += i * i;
        System.out.println("sum-int-sq " + sum);
        sum = 0;
        for (int i = 1; i <= 100000; i++) sum += (long) i * i;
        System.out.println("sum-long-sq " + sum);
        long fact = 1;
        for (int i = 1; i <= 25; i++) { fact *= i; if (i >= 19) System.out.println("fact " + i + " " + fact); }
        long fib0 = 0, fib1 = 1;
        for (int i = 0; i < 92; i++) { long t = fib0 + fib1; fib0 = fib1; fib1 = t; }
        System.out.println("fib93 " + fib0 + " " + fib1);
        fib1 = fib0 + fib1;
        System.out.println("fib-over " + fib1);
        long mod = 1_000_000_007L;
        long r = 1, base = 2;
        for (int e = 0; e < 100; e++) r = r * base % mod;
        System.out.println("2^100 mod " + r);
        long mix = 5 + 3L * 2;
        System.out.println("mix " + mix + " " + (mix / 2) + " " + (mix / 2.0) + " " + (1 + mix));
        int i = 10;
        i += 5000000000L;
        System.out.println("i+=long " + i);
        i = 7; i *= 1_000_000_000L;
        System.out.println("i*=long " + i);
        long w = Integer.MAX_VALUE;
        w++;
        System.out.println("w " + w + " " + (int) w);
        System.out.println("cmp " + (big > Integer.MAX_VALUE) + " " + (big == 3000000000L) + " " + (5 == 5L));
        System.out.println("f " + f(Integer.MAX_VALUE) + " " + f(m));
        System.out.println("hash-like " + (31L * 1234567890123L + 7));
        System.out.println("div " + (m / 1000) + " " + (m % 1000) + " " + (-m / 7) + " " + (-m % 7));
        System.out.println("shift " + (1L << 62) + " " + ((1L << 62) * 2) + " " + ((1L << 62) * 4));
        long x = 1L << 53;
        System.out.println("2^53 " + x + " " + (x + 1) + " " + (x + 1 == x) + " " + (double) (x + 1));
        long c = 0;
        for (long q = 4_000_000_000L; q < 4_000_000_005L; q++) c += q;
        System.out.println("loop " + c);
        System.out.println("compare " + Long.compare(m, -m) + " " + (m + 1 < 0));
        long z = -1;
        System.out.println("tostr " + z + " " + Long.toString(z) + " " + (z + "") + " " + (char) ('0' + 5L));
    }
}
