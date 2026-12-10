import java.util.Arrays;
import java.util.HashMap;
import java.util.Map;

public class Main {
    static class RangeSum {
        private final long[] prefix;

        RangeSum(int[] a) {
            prefix = new long[a.length + 1];
            for (int i = 0; i < a.length; i++) prefix[i + 1] = prefix[i] + a[i];
        }

        long sum(int l, int r) {
            return prefix[r + 1] - prefix[l];
        }
    }

    static int subarraySumEqualsK(int[] a, int k) {
        Map<Integer, Integer> seen = new HashMap<>();
        seen.put(0, 1);
        int run = 0, count = 0;
        for (int x : a) {
            run += x;
            Integer c = seen.get(run - k);
            if (c != null) count += c;
            seen.put(run, seen.getOrDefault(run, 0) + 1);
        }
        return count;
    }

    static int[] productExceptSelf(int[] a) {
        int n = a.length;
        int[] out = new int[n];
        int left = 1;
        for (int i = 0; i < n; i++) {
            out[i] = left;
            left *= a[i];
        }
        int right = 1;
        for (int i = n - 1; i >= 0; i--) {
            out[i] *= right;
            right *= a[i];
        }
        return out;
    }

    static int[] applyUpdates(int n, int[][] updates) {
        int[] diff = new int[n + 1];
        for (int[] u : updates) {
            diff[u[0]] += u[2];
            diff[u[1] + 1] -= u[2];
        }
        int[] out = new int[n];
        int run = 0;
        for (int i = 0; i < n; i++) {
            run += diff[i];
            out[i] = run;
        }
        return out;
    }

    public static void main(String[] args) {
        RangeSum rs = new RangeSum(new int[] {2000000000, 2000000000, -5, 7});
        System.out.println(rs.sum(0, 1));
        System.out.println(rs.sum(1, 3));
        System.out.println(rs.sum(2, 2));
        System.out.println(subarraySumEqualsK(new int[] {1, 1, 1}, 2));
        System.out.println(subarraySumEqualsK(new int[] {1, 2, 3, -3, 3}, 3));
        System.out.println(subarraySumEqualsK(new int[] {0, 0, 0}, 0));
        System.out.println(subarraySumEqualsK(new int[0], 0));
        System.out.println(Arrays.toString(productExceptSelf(new int[] {1, 2, 3, 4})));
        System.out.println(Arrays.toString(productExceptSelf(new int[] {-1, 1, 0, -3, 3})));
        System.out.println(Arrays.toString(productExceptSelf(new int[] {5})));
        int[][] ups = {{1, 3, 2}, {2, 4, 3}, {0, 2, -2}};
        System.out.println(Arrays.toString(applyUpdates(5, ups)));
        System.out.println(Arrays.toString(applyUpdates(1, new int[0][])));
    }
}
