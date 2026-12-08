import java.util.ArrayList;
import java.util.List;

public class Main {
    static int single(int[] a) {
        int x = 0;
        for (int v : a) x ^= v;
        return x;
    }

    static int countBits(int n) {
        int c = 0;
        while (n != 0) {
            n &= n - 1;
            c++;
        }
        return c;
    }

    static boolean powerOfTwo(int n) {
        return n > 0 && (n & (n - 1)) == 0;
    }

    static int reverseBits(int n) {
        int r = 0;
        for (int i = 0; i < 32; i++) {
            r = (r << 1) | (n & 1);
            n >>>= 1;
        }
        return r;
    }

    static List<List<Integer>> subsets(int[] a) {
        List<List<Integer>> out = new ArrayList<>();
        for (int mask = 0; mask < (1 << a.length); mask++) {
            List<Integer> s = new ArrayList<>();
            for (int i = 0; i < a.length; i++) {
                if ((mask & (1 << i)) != 0) s.add(a[i]);
            }
            out.add(s);
        }
        return out;
    }

    static int missing(int[] a) {
        int x = a.length;
        for (int i = 0; i < a.length; i++) x ^= i ^ a[i];
        return x;
    }

    public static void main(String[] args) {
        System.out.println(single(new int[] {4, 1, 2, 1, 2}) + " " + single(new int[] {-7}) + " " + single(new int[] {5, -5, 5}));
        for (int n : new int[] {0, 1, 7, 8, 255, -1, Integer.MIN_VALUE, Integer.MAX_VALUE}) {
            System.out.println(n + " bits=" + countBits(n) + " lib=" + Integer.bitCount(n) + " pow2=" + powerOfTwo(n));
        }
        System.out.println(reverseBits(1) + " " + reverseBits(43261596) + " " + reverseBits(-1) + " " + reverseBits(0));
        System.out.println(Integer.toBinaryString(5) + " " + Integer.toBinaryString(-8).length() + " " + Integer.toHexString(255) + " " + Integer.toHexString(-1));
        System.out.println(subsets(new int[] {1, 2, 3}));
        System.out.println(subsets(new int[0]));
        System.out.println(missing(new int[] {3, 0, 1}) + " " + missing(new int[] {0}) + " " + missing(new int[] {1}) + " " + missing(new int[0]));
        System.out.println((-17 >> 2) + " " + (-17 >>> 28) + " " + (1 << 33) + " " + (1L << 33) + " " + (5 ^ 3) + " " + (~5));
        long mask = 0;
        for (int i = 0; i < 64; i += 9) mask |= 1L << i;
        System.out.println(mask + " " + Long.bitCount(mask) + " " + Long.toBinaryString(mask).length());
        byte b = (byte) 200;
        short s = (short) 70000;
        char c = (char) 65601;
        System.out.println(b + " " + s + " " + (int) c + " " + (b & 0xFF));
    }
}
