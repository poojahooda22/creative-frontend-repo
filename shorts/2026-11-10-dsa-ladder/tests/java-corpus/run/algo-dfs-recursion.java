import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public class Main {
    static void fill(int[][] img, int r, int c, int from, int to) {
        if (r < 0 || c < 0 || r >= img.length || c >= img[0].length) return;
        if (img[r][c] != from) return;
        img[r][c] = to;
        fill(img, r + 1, c, from, to);
        fill(img, r - 1, c, from, to);
        fill(img, r, c + 1, from, to);
        fill(img, r, c - 1, from, to);
    }

    static List<List<Integer>> graph(int n, int[][] edges, boolean directed) {
        List<List<Integer>> g = new ArrayList<>();
        for (int i = 0; i < n; i++) g.add(new ArrayList<>());
        for (int[] e : edges) {
            g.get(e[0]).add(e[1]);
            if (!directed) g.get(e[1]).add(e[0]);
        }
        return g;
    }

    static void visit(List<List<Integer>> g, int u, boolean[] seen, List<Integer> comp) {
        seen[u] = true;
        comp.add(u);
        for (int v : g.get(u)) {
            if (!seen[v]) visit(g, v, seen, comp);
        }
    }

    static List<List<Integer>> components(int n, int[][] edges) {
        List<List<Integer>> g = graph(n, edges, false);
        boolean[] seen = new boolean[n];
        List<List<Integer>> out = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            if (!seen[i]) {
                List<Integer> comp = new ArrayList<>();
                visit(g, i, seen, comp);
                out.add(comp);
            }
        }
        return out;
    }

    static boolean hasPath(List<List<Integer>> g, int a, int b, boolean[] seen) {
        if (a == b) return true;
        seen[a] = true;
        for (int v : g.get(a)) {
            if (!seen[v] && hasPath(g, v, b, seen)) return true;
        }
        return false;
    }

    static boolean cyclic(List<List<Integer>> g, int u, int[] state) {
        state[u] = 1;
        for (int v : g.get(u)) {
            if (state[v] == 1) return true;
            if (state[v] == 0 && cyclic(g, v, state)) return true;
        }
        state[u] = 2;
        return false;
    }

    static boolean hasCycle(int n, int[][] edges) {
        List<List<Integer>> g = graph(n, edges, true);
        int[] state = new int[n];
        for (int i = 0; i < n; i++) {
            if (state[i] == 0 && cyclic(g, i, state)) return true;
        }
        return false;
    }

    public static void main(String[] args) {
        int[][] img = {{1, 1, 1}, {1, 1, 0}, {1, 0, 1}};
        fill(img, 1, 1, 1, 2);
        System.out.println(Arrays.deepToString(img));
        int[][] same = {{0, 0}};
        fill(same, 0, 0, 0, 0 + 5);
        System.out.println(Arrays.deepToString(same));
        System.out.println(components(6, new int[][] {{0, 1}, {1, 2}, {3, 4}}));
        System.out.println(components(0, new int[0][]));
        List<List<Integer>> g = graph(5, new int[][] {{0, 1}, {1, 2}, {3, 4}}, false);
        System.out.println(hasPath(g, 0, 2, new boolean[5]));
        System.out.println(hasPath(g, 0, 4, new boolean[5]));
        System.out.println(hasPath(g, 3, 3, new boolean[5]));
        System.out.println(hasCycle(4, new int[][] {{0, 1}, {1, 2}, {2, 3}}));
        System.out.println(hasCycle(4, new int[][] {{0, 1}, {1, 2}, {2, 0}}));
        System.out.println(hasCycle(3, new int[][] {{0, 1}, {0, 2}, {1, 2}}));
        System.out.println(hasCycle(1, new int[][] {{0, 0}}));
    }
}
