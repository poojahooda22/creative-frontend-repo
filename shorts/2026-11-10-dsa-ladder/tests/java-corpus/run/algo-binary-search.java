import java.util.Arrays;
public class Main {
    static int search(int[] a, int t) {
        int lo = 0, hi = a.length - 1;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            if (a[mid] == t) return mid;
            if (a[mid] < t) lo = mid + 1;
            else hi = mid - 1;
        }
        return -1;
    }

    static int lowerBound(int[] a, int t) {
        int lo = 0, hi = a.length;
        while (lo < hi) {
            int mid = (lo + hi) >>> 1;
            if (a[mid] < t) lo = mid + 1;
            else hi = mid;
        }
        return lo;
    }

    static int[] range(int[] a, int t) {
        int first = lowerBound(a, t);
        if (first == a.length || a[first] != t) return new int[] {-1, -1};
        int last = lowerBound(a, t + 1) - 1;
        return new int[] {first, last};
    }

    static int searchRotated(int[] a, int t) {
        int lo = 0, hi = a.length - 1;
        while (lo <= hi) {
            int mid = (lo + hi) / 2;
            if (a[mid] == t) return mid;
            if (a[lo] <= a[mid]) {
                if (a[lo] <= t && t < a[mid]) hi = mid - 1;
                else lo = mid + 1;
            } else {
                if (a[mid] < t && t <= a[hi]) lo = mid + 1;
                else hi = mid - 1;
            }
        }
        return -1;
    }

    static int isqrt(int x) {
        if (x < 2) return x;
        int lo = 1, hi = x / 2, ans = 1;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            if ((long) mid * mid <= x) {
                ans = mid;
                lo = mid + 1;
            } else {
                hi = mid - 1;
            }
        }
        return ans;
    }

    public static void main(String[] args) {
        int[] a = {-5, -2, 0, 3, 3, 3, 8, 12};
        System.out.println("search 8: " + search(a, 8));
        System.out.println("search 4: " + search(a, 4));
        System.out.println("search in empty: " + search(new int[0], 1));
        System.out.println("search single: " + search(new int[] {7}, 7));
        System.out.println("range 3: " + Arrays.toString(range(a, 3)));
        System.out.println("range -5: " + Arrays.toString(range(a, -5)));
        System.out.println("range 9: " + Arrays.toString(range(a, 9)));
        System.out.println("insert 4 at " + lowerBound(a, 4));
        System.out.println("insert 100 at " + lowerBound(a, 100));
        System.out.println("insert -100 at " + lowerBound(a, -100));
        int[] r = {6, 7, 9, 12, 1, 2, 4};
        for (int t : new int[] {9, 1, 4, 5}) {
            System.out.println("rotated " + t + ": " + searchRotated(r, t));
        }
        for (int x : new int[] {0, 1, 8, 15, 16, 2147483647}) {
            System.out.println("sqrt " + x + " = " + isqrt(x));
        }
    }
}
