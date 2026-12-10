import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.Queue;

public class Main {
    static List<List<Integer>> adj(int n, int[][] edges) {
        List<List<Integer>> g = new ArrayList<>();
        for (int i = 0; i < n; i++) g.add(new ArrayList<>());
        for (int[] e : edges) g.get(e[0]).add(e[1]);
        return g;
    }

    static List<Integer> kahn(int n, int[][] edges) {
        List<List<Integer>> g = adj(n, edges);
        int[] indeg = new int[n];
        for (int[] e : edges) indeg[e[1]]++;
        Queue<Integer> q = new ArrayDeque<>();
        for (int i = 0; i < n; i++) if (indeg[i] == 0) q.add(i);
        List<Integer> order = new ArrayList<>();
        while (!q.isEmpty()) {
            int u = q.poll();
            order.add(u);
            for (int v : g.get(u)) {
                if (--indeg[v] == 0) q.add(v);
            }
        }
        return order.size() == n ? order : new ArrayList<>();
    }

    static boolean dfs(List<List<Integer>> g, int u, int[] state, Deque<Integer> out) {
        state[u] = 1;
        for (int v : g.get(u)) {
            if (state[v] == 1) return false;
            if (state[v] == 0 && !dfs(g, v, state, out)) return false;
        }
        state[u] = 2;
        out.push(u);
        return true;
    }

    static List<Integer> dfsOrder(int n, int[][] edges) {
        List<List<Integer>> g = adj(n, edges);
        int[] state = new int[n];
        Deque<Integer> out = new ArrayDeque<>();
        for (int i = 0; i < n; i++) {
            if (state[i] == 0 && !dfs(g, i, state, out)) return new ArrayList<>();
        }
        return new ArrayList<>(out);
    }

    static boolean canFinish(int courses, int[][] prereqs) {
        int[][] edges = new int[prereqs.length][];
        for (int i = 0; i < prereqs.length; i++) edges[i] = new int[] {prereqs[i][1], prereqs[i][0]};
        return kahn(courses, edges).size() == courses;
    }

    public static void main(String[] args) {
        int[][] e = {{5, 2}, {5, 0}, {4, 0}, {4, 1}, {2, 3}, {3, 1}};
        System.out.println(kahn(6, e));
        System.out.println(dfsOrder(6, e));
        System.out.println(kahn(3, new int[][] {{0, 1}, {1, 2}, {2, 0}}));
        System.out.println(dfsOrder(3, new int[][] {{0, 1}, {1, 2}, {2, 0}}));
        System.out.println(kahn(3, new int[0][]));
        System.out.println(dfsOrder(3, new int[0][]));
        System.out.println(kahn(0, new int[0][]));
        System.out.println(canFinish(2, new int[][] {{1, 0}}));
        System.out.println(canFinish(2, new int[][] {{1, 0}, {0, 1}}));
        System.out.println(canFinish(4, new int[][] {{1, 0}, {2, 1}, {3, 2}}));
        System.out.println(canFinish(1, new int[0][]));
    }
}
