import java.util.*;

public class Main {
    public static void main(String[] args) {
        int[] a = new int[6];
        Arrays.fill(a, 7);
        System.out.println("fill " + Arrays.toString(a));
        Arrays.fill(a, 1, 4, 0);
        System.out.println("fill-range " + Arrays.toString(a));
        long[] big = new long[3];
        Arrays.fill(big, Long.MAX_VALUE);
        System.out.println("fill-long " + Arrays.toString(big));
        boolean[] seen = new boolean[3];
        Arrays.fill(seen, true);
        seen[1] = false;
        System.out.println("boolean " + Arrays.toString(seen));
        int[][] grid = new int[2][3];
        for (int[] row : grid) Arrays.fill(row, -1);
        System.out.println("grid " + Arrays.deepToString(grid));
        int[] src = {1, 2, 3, 4, 5};
        System.out.println("copyOf-short " + Arrays.toString(Arrays.copyOf(src, 3)));
        System.out.println("copyOf-long " + Arrays.toString(Arrays.copyOf(src, 8)));
        System.out.println("copyOf-zero " + Arrays.toString(Arrays.copyOf(src, 0)));
        System.out.println("copyOfRange " + Arrays.toString(Arrays.copyOfRange(src, 1, 4)) + " " + Arrays.toString(Arrays.copyOfRange(src, 3, 8)) + " " + Arrays.toString(Arrays.copyOfRange(src, 5, 5)));
        System.out.println("copyOf-string " + Arrays.toString(Arrays.copyOf(new String[]{"a", "b"}, 4)));
        System.out.println("copyOf-double " + Arrays.toString(Arrays.copyOf(new double[]{1.5}, 3)));
        System.out.println("copyOf-char " + Arrays.toString(Arrays.copyOf(new char[]{'q'}, 1)));
        System.out.println("copyOf-boolean " + Arrays.toString(Arrays.copyOf(new boolean[]{true}, 3)));
        System.out.println("toString-long " + Arrays.toString(new long[]{1L, -2L}));
        System.out.println("toString-double " + Arrays.toString(new double[]{1.0, 2.5, -0.0, 1e10}));
        System.out.println("toString-char " + Arrays.toString(new char[]{'a', 'b'}));
        System.out.println("toString-string " + Arrays.toString(new String[]{"x", null, ""}));
        System.out.println("toString-byte " + Arrays.toString(new byte[]{1, -1, 127}));
        System.out.println("toString-short " + Arrays.toString(new short[]{1, -1}));
        System.out.println("toString-empty " + Arrays.toString(new int[0]));
        int[] nul = null;
        System.out.println("toString-null " + Arrays.toString(nul));
        System.out.println("deepToString " + Arrays.deepToString(new int[][]{{1, 2}, {}, {3}}) + " " + Arrays.deepToString(new String[][]{{"a"}, {"b", null}}));
        System.out.println("deepToString-3d " + Arrays.deepToString(new int[2][2][1]));
        System.out.println("equals " + Arrays.equals(new int[]{1, 2}, new int[]{1, 2}) + " " + Arrays.equals(new int[]{1, 2}, new int[]{2, 1}) + " " + Arrays.equals(new int[]{1}, new int[]{1, 2}) + " " + Arrays.equals(nul, nul) + " " + Arrays.equals(new String[]{"a"}, new String[]{"a"}));
        System.out.println("deepEquals " + Arrays.deepEquals(new int[][]{{1}, {2}}, new int[][]{{1}, {2}}) + " " + Arrays.deepEquals(new int[][]{{1}}, new int[][]{{2}}));
        System.out.println("equals-nested " + Arrays.equals(new int[][]{{1}}, new int[][]{{1}}));
        System.out.println("hashCode " + Arrays.hashCode(new int[]{1, 2, 3}) + " " + Arrays.hashCode(new int[0]) + " " + Arrays.hashCode(nul) + " " + Arrays.hashCode(new String[]{"a", "b"}) + " " + Arrays.hashCode(new long[]{1L << 40}));
        System.out.println("hashCode-deep " + Arrays.deepHashCode(new int[][]{{1, 2}, {3}}) + " " + Arrays.hashCode(new double[]{1.5}) + " " + Arrays.hashCode(new char[]{'a'}) + " " + Arrays.hashCode(new boolean[]{true, false}));
        String[] names = {"x", "y", "z"};
        List<String> view = Arrays.asList(names);
        System.out.println("asList " + view + " " + view.size());
        names[0] = "CHANGED";
        System.out.println("asList-after-array-write " + view);
        view.set(2, "viaList");
        System.out.println("asList-after-list-write " + Arrays.toString(names));
        Collections.reverse(view);
        System.out.println("asList-reversed " + Arrays.toString(names) + " " + view);
        List<Integer> nums = Arrays.asList(3, 1, 2);
        Collections.sort(nums);
        System.out.println("asList-varargs " + nums);
        try {
            view.add("boom");
        } catch (UnsupportedOperationException e) {
            System.out.println("asList-add UnsupportedOperationException");
        }
        int[] x = {1, 2, 3, 4, 5, 6};
        System.arraycopy(x, 0, x, 1, 5);
        System.out.println("overlap-right " + Arrays.toString(x));
        int[] y = {1, 2, 3, 4, 5, 6};
        System.arraycopy(y, 2, y, 0, 4);
        System.out.println("overlap-left " + Arrays.toString(y));
        int[] z = new int[5];
        System.arraycopy(new int[]{9, 8, 7}, 1, z, 2, 2);
        System.out.println("arraycopy " + Arrays.toString(z));
        System.arraycopy(z, 0, z, 0, 0);
        char[] cc = "abcdef".toCharArray();
        System.arraycopy(cc, 0, cc, 2, 3);
        System.out.println("arraycopy-char " + new String(cc));
        int[] cloned = src.clone();
        cloned[0] = 99;
        System.out.println("clone " + Arrays.toString(src) + " " + Arrays.toString(cloned));
        int[][] shallow = {{1}, {2}};
        int[][] copy = shallow.clone();
        copy[0][0] = 42;
        System.out.println("clone-shallow " + Arrays.deepToString(shallow));
        System.out.println("asList-len " + Arrays.asList(1, 2, 3).size() + " " + Arrays.asList().size() + " " + Arrays.asList("a").get(0));
    }
}
