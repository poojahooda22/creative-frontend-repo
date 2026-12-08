import java.util.Arrays;

public class Main {
    static final long MOD = 1_000_000_007L;

    static int reverse(int x) {
        int r = 0;
        while (x != 0) {
            int d = x % 10;
            if (r > Integer.MAX_VALUE / 10 || (r == Integer.MAX_VALUE / 10 && d > 7)) return 0;
            if (r < Integer.MIN_VALUE / 10 || (r == Integer.MIN_VALUE / 10 && d < -8)) return 0;
            r = r * 10 + d;
            x /= 10;
        }
        return r;
    }

    static long power(long base, long exp, long mod) {
        long result = 1;
        base %= mod;
        if (base < 0) base += mod;
        while (exp > 0) {
            if ((exp & 1) == 1) result = result * base % mod;
            base = base * base % mod;
            exp >>= 1;
        }
        return result;
    }

    static long gcd(long a, long b) {
        return b == 0 ? Math.abs(a) : gcd(b, a % b);
    }

    static long lcm(long a, long b) {
        if (a == 0 || b == 0) return 0;
        return Math.abs(a / gcd(a, b) * b);
    }

    static int countPrimes(int n) {
        if (n < 3) return 0;
        boolean[] composite = new boolean[n];
        int count = 0;
        for (int i = 2; i < n; i++) {
            if (composite[i]) continue;
            count++;
            for (long j = (long) i * i; j < n; j += i) composite[(int) j] = true;
        }
        return count;
    }

    static long[][] pascal(int rows) {
        long[][] t = new long[rows][];
        for (int i = 0; i < rows; i++) {
            t[i] = new long[i + 1];
            t[i][0] = t[i][i] = 1;
            for (int j = 1; j < i; j++) t[i][j] = t[i - 1][j - 1] + t[i - 1][j];
        }
        return t;
    }

    public static void main(String[] args) {
        for (int x : new int[] {123, -123, 120, 0, 1534236469, 1463847412, -1463847412, -2147483648, 2147483647}) {
            System.out.println("reverse(" + x + ") = " + reverse(x));
        }
        System.out.println(power(2, 10, MOD) + " " + power(2, 0, MOD) + " " + power(0, 5, MOD));
        System.out.println(power(2, 1_000_000_000_000L, MOD) + " " + power(3, MOD - 2, MOD));
        System.out.println(power(-2, 3, MOD) + " " + power(MOD + 5, 2, MOD));
        System.out.println(gcd(48, 18) + " " + gcd(0, 5) + " " + gcd(7, 0) + " " + gcd(-12, 18) + " " + gcd(1L << 40, 1L << 20));
        System.out.println(lcm(4, 6) + " " + lcm(0, 3) + " " + lcm(1_000_000_007L, 998_244_353L) + " " + lcm(-4, 6));
        for (int n : new int[] {0, 2, 3, 10, 100, 1000, 100000}) {
            System.out.println("primes below " + n + ": " + countPrimes(n));
        }
        long[][] p = pascal(8);
        for (long[] row : p) System.out.println(Arrays.toString(row));
        long[][] big = pascal(68);
        System.out.println(big[67][33] + " " + big[66][33]);
        int ov = Integer.MAX_VALUE;
        ov++;
        long widened = (long) Integer.MAX_VALUE + 1;
        System.out.println(ov + " " + widened + " " + (Integer.MAX_VALUE * 2) + " " + Math.abs(Integer.MIN_VALUE) + " " + (-7 / 2) + " " + (-7 % 3) + " " + Math.floorMod(-7, 3));
        System.out.println(pascal(0).length + " " + pascal(1)[0][0]);
    }
}
