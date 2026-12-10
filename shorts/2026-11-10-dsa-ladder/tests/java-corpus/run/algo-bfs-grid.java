import java.util.Arrays;
import java.util.ArrayDeque;
import java.util.Queue;

public class Main {
    static final int[] DR = {1, -1, 0, 0};
    static final int[] DC = {0, 0, 1, -1};

    static int shortestPath(char[][] g, int sr, int sc, int tr, int tc) {
        int rows = g.length, cols = g[0].length;
        if (g[sr][sc] == '#' || g[tr][tc] == '#') return -1;
        int[][] dist = new int[rows][cols];
        for (int[] row : dist) Arrays.fill(row, -1);
        Queue<int[]> q = new ArrayDeque<>();
        q.add(new int[] {sr, sc});
        dist[sr][sc] = 0;
        while (!q.isEmpty()) {
            int[] cur = q.poll();
            if (cur[0] == tr && cur[1] == tc) return dist[tr][tc];
            for (int d = 0; d < 4; d++) {
                int nr = cur[0] + DR[d], nc = cur[1] + DC[d];
                if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue;
                if (g[nr][nc] == '#' || dist[nr][nc] != -1) continue;
                dist[nr][nc] = dist[cur[0]][cur[1]] + 1;
                q.add(new int[] {nr, nc});
            }
        }
        return -1;
    }

    static int islands(char[][] g) {
        int count = 0;
        boolean[][] seen = new boolean[g.length][g.length == 0 ? 0 : g[0].length];
        for (int i = 0; i < g.length; i++) {
            for (int j = 0; j < g[0].length; j++) {
                if (g[i][j] != '1' || seen[i][j]) continue;
                count++;
                Queue<int[]> q = new ArrayDeque<>();
                q.add(new int[] {i, j});
                seen[i][j] = true;
                while (!q.isEmpty()) {
                    int[] c = q.remove();
                    for (int d = 0; d < 4; d++) {
                        int r = c[0] + DR[d], k = c[1] + DC[d];
                        if (r >= 0 && k >= 0 && r < g.length && k < g[0].length && g[r][k] == '1' && !seen[r][k]) {
                            seen[r][k] = true;
                            q.add(new int[] {r, k});
                        }
                    }
                }
            }
        }
        return count;
    }

    static int rotting(int[][] g) {
        Queue<int[]> q = new ArrayDeque<>();
        int fresh = 0;
        for (int i = 0; i < g.length; i++)
            for (int j = 0; j < g[0].length; j++) {
                if (g[i][j] == 2) q.add(new int[] {i, j});
                else if (g[i][j] == 1) fresh++;
            }
        int minutes = 0;
        while (!q.isEmpty() && fresh > 0) {
            minutes++;
            for (int s = q.size(); s > 0; s--) {
                int[] c = q.poll();
                for (int d = 0; d < 4; d++) {
                    int r = c[0] + DR[d], k = c[1] + DC[d];
                    if (r >= 0 && k >= 0 && r < g.length && k < g[0].length && g[r][k] == 1) {
                        g[r][k] = 2;
                        fresh--;
                        q.add(new int[] {r, k});
                    }
                }
            }
        }
        return fresh == 0 ? minutes : -1;
    }

    static char[][] grid(String... rows) {
        char[][] g = new char[rows.length][];
        for (int i = 0; i < rows.length; i++) g[i] = rows[i].toCharArray();
        return g;
    }

    public static void main(String[] args) {
        char[][] maze = grid("S..#", ".#..", "...#", "#..E");
        System.out.println(shortestPath(maze, 0, 0, 3, 3));
        System.out.println(shortestPath(grid("S#E"), 0, 0, 0, 2));
        System.out.println(shortestPath(grid("S"), 0, 0, 0, 0));
        System.out.println(islands(grid("11000", "11000", "00100", "00011")));
        System.out.println(islands(grid("0")));
        System.out.println(islands(grid("111", "111")));
        System.out.println(rotting(new int[][] {{2, 1, 1}, {1, 1, 0}, {0, 1, 1}}));
        System.out.println(rotting(new int[][] {{2, 1, 1}, {0, 1, 1}, {1, 0, 1}}));
        System.out.println(rotting(new int[][] {{0, 2}}));
    }
}
