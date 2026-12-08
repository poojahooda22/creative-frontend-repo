import java.util.Arrays;

public class Main {
    static void insertion(int[] a) {
        for (int i = 1; i < a.length; i++) {
            int key = a[i], j = i - 1;
            while (j >= 0 && a[j] > key) {
                a[j + 1] = a[j];
                j--;
            }
            a[j + 1] = key;
        }
    }

    static void quick(int[] a, int lo, int hi) {
        if (lo >= hi) return;
        int pivot = a[lo + (hi - lo) / 2];
        int i = lo, j = hi;
        while (i <= j) {
            while (a[i] < pivot) i++;
            while (a[j] > pivot) j--;
            if (i <= j) {
                int t = a[i];
                a[i] = a[j];
                a[j] = t;
                i++;
                j--;
            }
        }
        quick(a, lo, j);
        quick(a, i, hi);
    }

    static void mergeSort(int[] a, int[] tmp, int lo, int hi) {
        if (hi - lo < 1) return;
        int mid = (lo + hi) / 2;
        mergeSort(a, tmp, lo, mid);
        mergeSort(a, tmp, mid + 1, hi);
        int i = lo, j = mid + 1, k = lo;
        while (i <= mid && j <= hi) tmp[k++] = a[i] <= a[j] ? a[i++] : a[j++];
        while (i <= mid) tmp[k++] = a[i++];
        while (j <= hi) tmp[k++] = a[j++];
        for (k = lo; k <= hi; k++) a[k] = tmp[k];
    }

    static void sift(int[] a, int n, int i) {
        while (true) {
            int big = i, l = 2 * i + 1, r = l + 1;
            if (l < n && a[l] > a[big]) big = l;
            if (r < n && a[r] > a[big]) big = r;
            if (big == i) return;
            int t = a[i];
            a[i] = a[big];
            a[big] = t;
            i = big;
        }
    }

    static void heap(int[] a) {
        int n = a.length;
        for (int i = n / 2 - 1; i >= 0; i--) sift(a, n, i);
        for (int end = n - 1; end > 0; end--) {
            int t = a[0];
            a[0] = a[end];
            a[end] = t;
            sift(a, end, 0);
        }
    }

    static int[] counting(int[] a) {
        if (a.length == 0) return a;
        int min = a[0], max = a[0];
        for (int x : a) {
            min = Math.min(min, x);
            max = Math.max(max, x);
        }
        int[] count = new int[max - min + 1];
        for (int x : a) count[x - min]++;
        int[] out = new int[a.length];
        int k = 0;
        for (int v = 0; v < count.length; v++) {
            while (count[v]-- > 0) out[k++] = v + min;
        }
        return out;
    }

    public static void main(String[] args) {
        int[][] inputs = {{}, {1}, {5, 2, 9, 1, 5, 6}, {3, 3, 3}, {-1, -7, 4, 0, -7, 2}, {9, 8, 7, 6, 5, 4, 3, 2, 1}};
        for (int[] in : inputs) {
            int[] a = in.clone();
            insertion(a);
            int[] b = in.clone();
            quick(b, 0, b.length - 1);
            int[] c = in.clone();
            mergeSort(c, new int[c.length], 0, c.length - 1);
            int[] d = in.clone();
            heap(d);
            int[] e = counting(in.clone());
            System.out.println("in   " + Arrays.toString(in));
            System.out.println("ins  " + Arrays.toString(a));
            System.out.println("quick" + Arrays.toString(b));
            System.out.println("merge" + Arrays.toString(c));
            System.out.println("heap " + Arrays.toString(d));
            System.out.println("count" + Arrays.toString(e));
            System.out.println("agree " + (Arrays.equals(a, b) && Arrays.equals(b, c) && Arrays.equals(c, d) && Arrays.equals(d, e)));
        }
    }
}
