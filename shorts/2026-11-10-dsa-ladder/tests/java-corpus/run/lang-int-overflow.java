public class Main {
    static int id(int x) { return x; }
    public static void main(String[] args) {
        int max = Integer.MAX_VALUE;
        int min = Integer.MIN_VALUE;
        System.out.println("max+1 " + (max + 1));
        System.out.println("min-1 " + (min - 1));
        System.out.println("max+max " + (max + max));
        System.out.println("min+min " + (min + min));
        System.out.println("max*2 " + (max * 2));
        System.out.println("max*max " + (max * max));
        System.out.println("min*min " + (min * min));
        System.out.println("min*-1 " + (min * -1));
        System.out.println("neg-min " + (-min));
        System.out.println("abs-min " + Math.abs(min));
        System.out.println("min/-1 " + (min / id(-1)));
        System.out.println("min%-1 " + (min % id(-1)));
        int i = max; i++;
        System.out.println("i++ " + i);
        i = min; i--;
        System.out.println("i-- " + i);
        int j = max;
        System.out.println("post " + (j++) + " " + j);
        int k = max;
        System.out.println("pre " + (++k) + " " + k);
        final int MOD = 1_000_000_007;
        int a = 999_999_999, b = 888_888_888;
        System.out.println("a*b " + (a * b));
        System.out.println("a*b%mod " + (a * b % MOD));
        System.out.println("(long)a*b%mod " + ((long) a * b % MOD));
        System.out.println("a+b " + (a + b));
        System.out.println("(a+b)%mod " + ((a + b) % MOD));
        System.out.println("2*mod " + (2 * MOD));
        System.out.println("3*mod " + (3 * MOD));
        int h = 0;
        for (int c = 0; c < 20; c++) h = h * 31 + 'z';
        System.out.println("hash " + h);
        int f = 1;
        for (int n = 1; n <= 15; n++) { f *= n; System.out.println("fact " + n + " " + f); }
        int mid = (1_500_000_000 + 1_500_000_000) / 2;
        System.out.println("badmid " + mid);
        int safe = 1_500_000_000 + (1_500_000_000 - 1_500_000_000) / 2;
        System.out.println("safemid " + safe);
        int p = 1;
        for (int n = 0; n < 40; n++) p *= 3;
        System.out.println("3^40 " + p);
        int sq = 65536;
        System.out.println("65536^2 " + (sq * sq) + " " + (sq * sq - 1));
        System.out.println("46341^2 " + (46341 * 46341));
        short s = (short) 32767; s++;
        System.out.println("short " + s);
        byte by = 127; by++;
        System.out.println("byte " + by);
        int x = Integer.MAX_VALUE;
        x += 1;
        System.out.println("x+=1 " + x + " " + (x < 0));
        System.out.println("cmp " + (max + 1 < max));
    }
}
