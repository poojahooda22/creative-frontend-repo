import java.util.Arrays;

public class Main {
    static class UnionFind {
        private final int[] parent;
        private final int[] rank;
        private int components;

        UnionFind(int n) {
            parent = new int[n];
            rank = new int[n];
            components = n;
            for (int i = 0; i < n; i++) parent[i] = i;
        }

        int find(int x) {
            if (parent[x] != x) parent[x] = find(parent[x]);
            return parent[x];
        }

        boolean union(int a, int b) {
            int ra = find(a), rb = find(b);
            if (ra == rb) return false;
            if (rank[ra] < rank[rb]) {
                int t = ra;
                ra = rb;
                rb = t;
            }
            parent[rb] = ra;
            if (rank[ra] == rank[rb]) rank[ra]++;
            components--;
            return true;
        }

        int count() {
            return components;
        }
    }

    static int countComponents(int n, int[][] edges) {
        UnionFind uf = new UnionFind(n);
        for (int[] e : edges) uf.union(e[0], e[1]);
        return uf.count();
    }

    static int[] redundant(int[][] edges) {
        UnionFind uf = new UnionFind(edges.length * 2 + 2);
        int[] answer = {-1, -1};
        for (int[] e : edges) {
            if (!uf.union(e[0], e[1])) answer = e;
        }
        return answer;
    }

    public static void main(String[] args) {
        UnionFind uf = new UnionFind(6);
        System.out.println(uf.count());
        System.out.println(uf.union(0, 1) + " " + uf.union(1, 2) + " " + uf.union(0, 2));
        System.out.println(uf.find(0) == uf.find(2));
        System.out.println(uf.find(3) == uf.find(0));
        System.out.println(uf.count());
        uf.union(3, 4);
        uf.union(4, 5);
        uf.union(2, 5);
        System.out.println(uf.count() + " " + (uf.find(0) == uf.find(3)));
        System.out.println(countComponents(5, new int[][] {{0, 1}, {1, 2}, {3, 4}}));
        System.out.println(countComponents(4, new int[0][]));
        System.out.println(countComponents(1, new int[0][]));
        System.out.println(Arrays.toString(redundant(new int[][] {{1, 2}, {1, 3}, {2, 3}})));
        System.out.println(Arrays.toString(redundant(new int[][] {{1, 2}, {2, 3}, {3, 4}, {1, 4}, {1, 5}})));
        System.out.println(Arrays.toString(redundant(new int[][] {{1, 2}})));
    }
}
