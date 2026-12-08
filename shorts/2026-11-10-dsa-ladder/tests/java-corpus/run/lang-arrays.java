import java.util.*;

public class Main {
    static void mutate(int[] a) { a[0] = 99; a = new int[]{-1, -1}; a[1] = -5; }
    static int[] grow(int[] a) { int[] r = new int[a.length + 1]; for (int i = 0; i < a.length; i++) r[i] = a[i]; r[a.length] = 7; return r; }

    public static void main(String[] args) {
        int[] ia = new int[3]; long[] la = new long[2]; double[] da = new double[2];
        boolean[] ba = new boolean[2]; char[] ca = new char[2]; byte[] bya = new byte[2]; short[] sa = new short[2];
        String[] sta = new String[2]; Integer[] boxa = new Integer[2];
        System.out.println("defaults " + ia[0] + " " + la[1] + " " + da[0] + " " + ba[1] + " " + (int) ca[0] + " " + bya[1] + " " + sa[0] + " " + sta[0] + " " + boxa[1]);
        int[][] m = new int[2][3];
        m[1][2] = 5;
        System.out.println("2d " + m.length + " " + m[0].length + " " + m[1][2] + " " + Arrays.toString(m[1]) + " " + Arrays.deepToString(m));
        int[][] jag = new int[3][];
        System.out.println("jag null " + (jag[0] == null));
        for (int i = 0; i < 3; i++) { jag[i] = new int[i + 1]; Arrays.fill(jag[i], i); }
        System.out.println("jag " + Arrays.deepToString(jag));
        int[][][] cube = new int[2][2][2];
        cube[1][1][1] = 8;
        int s = 0;
        for (int[][] p : cube) for (int[] r : p) for (int v : r) s += v;
        System.out.println("cube " + s + " " + cube[1].length + " " + cube[1][1].length);
        int[] init = {5, 3, 9};
        int[] init2 = new int[]{1, 2};
        char[] word = {'h', 'i'};
        String[] names = {"x", "yy", null};
        System.out.println("init " + init.length + init2.length + word.length + names.length + " " + names[2]);
        int[] copy = init.clone();
        copy[0] = 100;
        System.out.println("clone " + init[0] + " " + copy[0] + " " + (copy.length == init.length));
        int[][] grid = {{1, 2}, {3, 4}};
        int[][] shallow = grid.clone();
        shallow[0][0] = 77;
        shallow[1] = new int[]{8, 8};
        System.out.println("shallow " + grid[0][0] + " " + grid[1][0] + " " + shallow[1][0]);
        int[] shared = {1, 2};
        int[] alias = shared;
        alias[1] = 50;
        System.out.println("alias " + shared[1] + " " + (alias == shared) + " " + (shared == init.clone()));
        mutate(shared);
        System.out.println("arg " + shared[0] + " " + shared[1]);
        int[] bigger = grow(shared);
        System.out.println("grow " + Arrays.toString(bigger) + " " + shared.length);
        int[][] swap = {{1}, {2, 2}, {3, 3, 3}};
        int[] tmp = swap[0]; swap[0] = swap[2]; swap[2] = tmp;
        System.out.println("swap-rows " + Arrays.deepToString(swap));
        int i = 0;
        int[] t = {10, 20, 30};
        int tt = t[i]; t[i] = t[2]; t[2] = tt;
        System.out.println("swap-el " + Arrays.toString(t));
        System.out.println("eq " + Arrays.equals(new int[]{1, 2}, new int[]{1, 2}) + " " + Arrays.equals(init, copy) + " " + Arrays.deepEquals(new int[][]{{1}}, new int[][]{{1}}));
        char[] chars = "hello".toCharArray();
        Arrays.sort(chars);
        System.out.println("chars " + new String(chars) + " " + chars.length + " " + String.valueOf(chars, 1, 2));
        boolean[] seen = new boolean[5];
        seen[3] = true;
        System.out.println("bool " + Arrays.toString(seen));
        long[] big = new long[3];
        big[0] = Long.MAX_VALUE; big[1] = big[0] + 1; big[2] += 5;
        System.out.println("long " + Arrays.toString(big));
        double[] dv = {1, 2.5, 1e10};
        dv[0] /= 3;
        System.out.println("double " + Arrays.toString(dv));
        String[] sv = new String[3];
        sv[1] = "mid";
        System.out.println("string " + Arrays.toString(sv));
        byte[] bv = new byte[2];
        bv[0] = (byte) 200; bv[1] += 130;
        System.out.println("byte " + Arrays.toString(bv));
        int[] counts = new int[3];
        counts[1]++; counts[1] += 2; --counts[2];
        System.out.println("counts " + Arrays.toString(counts));
        try { int[] e = new int[2]; e[2] = 1; } catch (ArrayIndexOutOfBoundsException e) { System.out.println("aioobe " + e.getMessage()); }
        try { int[] e = new int[2]; System.out.println(e[-1]); } catch (ArrayIndexOutOfBoundsException e) { System.out.println("aioobe " + e.getMessage()); }
        try { int n = -1; int[] e = new int[n]; } catch (NegativeArraySizeException e) { System.out.println("negsize " + e.getMessage()); }
        int[] empty = new int[0];
        System.out.println("empty " + empty.length + " " + Arrays.toString(empty) + " " + new int[0][0].length);
        int[] f = Arrays.copyOf(init, 5);
        int[] g = Arrays.copyOfRange(init, 1, 3);
        System.out.println("copyOf " + Arrays.toString(f) + " " + Arrays.toString(g));
        System.arraycopy(init, 0, f, 2, 3);
        System.out.println("arraycopy " + Arrays.toString(f));
        System.arraycopy(f, 0, f, 1, 4);
        System.out.println("arraycopy-overlap " + Arrays.toString(f));
        Integer[] boxed = {3, 1, 2};
        Arrays.sort(boxed, Collections.reverseOrder());
        System.out.println("boxed " + Arrays.toString(boxed));
        int[][] dp = new int[3][4];
        for (int[] row : dp) Arrays.fill(row, -1);
        dp[2][3] = 0;
        System.out.println("dp " + Arrays.deepToString(dp));
        Object[] objs = {1, "two", 3.0, 'c', null, 5L};
        System.out.println("objs " + Arrays.toString(objs));
    }
}
