import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.PriorityQueue;

public class Main {
    static List<List<int[]>> build(int n, int[][] edges, boolean directed) {
        List<List<int[]>> g = new ArrayList<>();
        for (int i = 0; i < n; i++) g.add(new ArrayList<>());
        for (int[] e : edges) {
            g.get(e[0]).add(new int[] {e[1], e[2]});
            if (!directed) g.get(e[1]).add(new int[] {e[0], e[2]});
        }
        return g;
    }

    static final int INF = Integer.MAX_VALUE;

    static int[] dijkstra(List<List<int[]>> g, int src) {
        int[] dist = new int[g.size()];
        Arrays.fill(dist, INF);
        dist[src] = 0;
        PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> Integer.compare(a[1], b[1]));
        pq.add(new int[] {src, 0});
        while (!pq.isEmpty()) {
            int[] top = pq.poll();
            int u = top[0];
            if (top[1] > dist[u]) continue;
            for (int[] edge : g.get(u)) {
                int nd = top[1] + edge[1];
                if (nd < dist[edge[0]]) {
                    dist[edge[0]] = nd;
                    pq.add(new int[] {edge[0], nd});
                }
            }
        }
        return dist;
    }

    static void print(int[] dist) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < dist.length; i++) {
            sb.append(i).append('=').append(dist[i] == INF ? "inf" : String.valueOf(dist[i]));
            if (i + 1 < dist.length) sb.append(' ');
        }
        System.out.println(sb);
    }

    public static void main(String[] args) {
        int[][] edges = {{0, 1, 4}, {0, 2, 1}, {2, 1, 2}, {1, 3, 1}, {2, 3, 5}, {3, 4, 3}};
        print(dijkstra(build(5, edges, false), 0));
        print(dijkstra(build(5, edges, false), 4));
        print(dijkstra(build(5, edges, true), 3));
        print(dijkstra(build(1, new int[0][], true), 0));
        print(dijkstra(build(4, new int[][] {{0, 1, 7}, {2, 3, 1}}, false), 0));
        print(dijkstra(build(3, new int[][] {{0, 1, 0}, {1, 2, 0}, {0, 2, 5}}, true), 0));
        print(dijkstra(build(3, new int[][] {{0, 0, 3}, {0, 1, 2}, {0, 1, 2}}, true), 0));
        int[] d = dijkstra(build(5, edges, false), 0);
        long total = 0;
        for (int x : d) total += x;
        System.out.println("sum " + total);
    }
}
