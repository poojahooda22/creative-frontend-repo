import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public class Main {
    static int[] pairSum(int[] a, int target) {
        int i = 0, j = a.length - 1;
        while (i < j) {
            int s = a[i] + a[j];
            if (s == target) return new int[] {i, j};
            if (s < target) i++;
            else j--;
        }
        return new int[] {-1, -1};
    }

    static int removeDuplicates(int[] a) {
        if (a.length == 0) return 0;
        int w = 1;
        for (int r = 1; r < a.length; r++) {
            if (a[r] != a[w - 1]) a[w++] = a[r];
        }
        return w;
    }

    static int maxArea(int[] h) {
        int i = 0, j = h.length - 1, best = 0;
        while (i < j) {
            best = Math.max(best, Math.min(h[i], h[j]) * (j - i));
            if (h[i] < h[j]) i++;
            else j--;
        }
        return best;
    }

    static List<List<Integer>> threeSum(int[] nums) {
        int[] a = nums.clone();
        Arrays.sort(a);
        List<List<Integer>> out = new ArrayList<>();
        for (int i = 0; i < a.length - 2; i++) {
            if (i > 0 && a[i] == a[i - 1]) continue;
            int lo = i + 1, hi = a.length - 1;
            while (lo < hi) {
                int s = a[i] + a[lo] + a[hi];
                if (s == 0) {
                    out.add(Arrays.asList(a[i], a[lo], a[hi]));
                    lo++;
                    hi--;
                    while (lo < hi && a[lo] == a[lo - 1]) lo++;
                    while (lo < hi && a[hi] == a[hi + 1]) hi--;
                } else if (s < 0) {
                    lo++;
                } else {
                    hi--;
                }
            }
        }
        return out;
    }

    static String reverseWords(String s) {
        String[] parts = s.trim().split("\\s+");
        StringBuilder sb = new StringBuilder();
        for (int i = parts.length - 1; i >= 0; i--) {
            sb.append(parts[i]);
            if (i > 0) sb.append(' ');
        }
        return sb.toString();
    }

    public static void main(String[] args) {
        System.out.println(Arrays.toString(pairSum(new int[] {1, 3, 4, 6, 9}, 10)));
        System.out.println(Arrays.toString(pairSum(new int[] {1, 2}, 10)));
        System.out.println(Arrays.toString(pairSum(new int[0], 0)));
        int[] d = {1, 1, 2, 2, 2, 3, 5, 5};
        int k = removeDuplicates(d);
        System.out.println(k + " " + Arrays.toString(Arrays.copyOf(d, k)));
        System.out.println(removeDuplicates(new int[0]));
        System.out.println(removeDuplicates(new int[] {4}));
        System.out.println(maxArea(new int[] {1, 8, 6, 2, 5, 4, 8, 3, 7}));
        System.out.println(maxArea(new int[] {5}));
        System.out.println(threeSum(new int[] {-1, 0, 1, 2, -1, -4}));
        System.out.println(threeSum(new int[] {0, 0, 0, 0}));
        System.out.println(threeSum(new int[] {1, 2}));
        System.out.println("[" + reverseWords("  the sky  is blue ") + "]");
        System.out.println("[" + reverseWords("one") + "]");
    }
}
