import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public class Main {
    static void subsets(int[] a, int i, List<Integer> cur, List<List<Integer>> out) {
        if (i == a.length) {
            out.add(new ArrayList<>(cur));
            return;
        }
        subsets(a, i + 1, cur, out);
        cur.add(a[i]);
        subsets(a, i + 1, cur, out);
        cur.remove(cur.size() - 1);
    }

    static void permute(int[] a, boolean[] used, List<Integer> cur, List<List<Integer>> out) {
        if (cur.size() == a.length) {
            out.add(new ArrayList<>(cur));
            return;
        }
        for (int i = 0; i < a.length; i++) {
            if (used[i]) continue;
            used[i] = true;
            cur.add(a[i]);
            permute(a, used, cur, out);
            cur.remove(cur.size() - 1);
            used[i] = false;
        }
    }

    static void combos(int[] c, int start, int left, List<Integer> cur, List<List<Integer>> out) {
        if (left == 0) {
            out.add(new ArrayList<>(cur));
            return;
        }
        for (int i = start; i < c.length && c[i] <= left; i++) {
            cur.add(c[i]);
            combos(c, i, left - c[i], cur, out);
            cur.remove(cur.size() - 1);
        }
    }

    static int queens(int n, int row, boolean[] cols, boolean[] d1, boolean[] d2) {
        if (row == n) return 1;
        int count = 0;
        for (int c = 0; c < n; c++) {
            if (cols[c] || d1[row + c] || d2[row - c + n - 1]) continue;
            cols[c] = d1[row + c] = d2[row - c + n - 1] = true;
            count += queens(n, row + 1, cols, d1, d2);
            cols[c] = d1[row + c] = d2[row - c + n - 1] = false;
        }
        return count;
    }

    static void parens(int open, int close, int n, StringBuilder sb, List<String> out) {
        if (sb.length() == 2 * n) {
            out.add(sb.toString());
            return;
        }
        if (open < n) {
            sb.append('(');
            parens(open + 1, close, n, sb, out);
            sb.deleteCharAt(sb.length() - 1);
        }
        if (close < open) {
            sb.append(')');
            parens(open, close + 1, n, sb, out);
            sb.deleteCharAt(sb.length() - 1);
        }
    }

    public static void main(String[] args) {
        List<List<Integer>> s = new ArrayList<>();
        subsets(new int[] {1, 2, 3}, 0, new ArrayList<>(), s);
        System.out.println(s);
        s = new ArrayList<>();
        subsets(new int[0], 0, new ArrayList<>(), s);
        System.out.println(s);
        List<List<Integer>> p = new ArrayList<>();
        permute(new int[] {1, 2, 3}, new boolean[3], new ArrayList<>(), p);
        System.out.println(p);
        p = new ArrayList<>();
        permute(new int[] {-1}, new boolean[1], new ArrayList<>(), p);
        System.out.println(p);
        List<List<Integer>> c = new ArrayList<>();
        int[] cands = {2, 3, 6, 7};
        Arrays.sort(cands);
        combos(cands, 0, 7, new ArrayList<>(), c);
        System.out.println(c);
        c = new ArrayList<>();
        combos(new int[] {2}, 0, 1, new ArrayList<>(), c);
        System.out.println(c);
        for (int n = 1; n <= 7; n++) {
            System.out.println("queens " + n + " = " + queens(n, 0, new boolean[n], new boolean[2 * n], new boolean[2 * n]));
        }
        for (int n = 0; n <= 3; n++) {
            List<String> out = new ArrayList<>();
            parens(0, 0, n, new StringBuilder(), out);
            System.out.println(n + " " + out);
        }
    }
}
