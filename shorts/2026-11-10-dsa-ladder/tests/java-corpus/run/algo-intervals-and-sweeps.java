import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public class Main {
    static int meetingRooms(int[][] iv) {
        int n = iv.length;
        int[] starts = new int[n], ends = new int[n];
        for (int i = 0; i < n; i++) {
            starts[i] = iv[i][0];
            ends[i] = iv[i][1];
        }
        Arrays.sort(starts);
        Arrays.sort(ends);
        int rooms = 0, best = 0, e = 0;
        for (int s = 0; s < n; s++) {
            while (e < n && ends[e] <= starts[s]) {
                e++;
                rooms--;
            }
            rooms++;
            best = Math.max(best, rooms);
        }
        return best;
    }

    static List<int[]> insert(int[][] iv, int[] add) {
        List<int[]> out = new ArrayList<>();
        int i = 0, n = iv.length;
        while (i < n && iv[i][1] < add[0]) out.add(iv[i++]);
        int lo = add[0], hi = add[1];
        while (i < n && iv[i][0] <= hi) {
            lo = Math.min(lo, iv[i][0]);
            hi = Math.max(hi, iv[i][1]);
            i++;
        }
        out.add(new int[] {lo, hi});
        while (i < n) out.add(iv[i++]);
        return out;
    }

    static List<int[]> intersect(int[][] a, int[][] b) {
        List<int[]> out = new ArrayList<>();
        int i = 0, j = 0;
        while (i < a.length && j < b.length) {
            int lo = Math.max(a[i][0], b[j][0]);
            int hi = Math.min(a[i][1], b[j][1]);
            if (lo <= hi) out.add(new int[] {lo, hi});
            if (a[i][1] < b[j][1]) i++;
            else j++;
        }
        return out;
    }

    static String show(List<int[]> list) {
        List<String> parts = new ArrayList<>();
        for (int[] p : list) parts.add(Arrays.toString(p));
        return parts.toString();
    }

    public static void main(String[] args) {
        System.out.println(meetingRooms(new int[][] {{0, 30}, {5, 10}, {15, 20}}));
        System.out.println(meetingRooms(new int[][] {{7, 10}, {2, 4}}));
        System.out.println(meetingRooms(new int[][] {{1, 5}, {5, 9}, {9, 12}}));
        System.out.println(meetingRooms(new int[][] {{1, 5}, {1, 5}, {1, 5}}));
        System.out.println(meetingRooms(new int[0][]));
        System.out.println(show(insert(new int[][] {{1, 3}, {6, 9}}, new int[] {2, 5})));
        System.out.println(show(insert(new int[][] {{1, 2}, {3, 5}, {6, 7}, {8, 10}, {12, 16}}, new int[] {4, 8})));
        System.out.println(show(insert(new int[0][], new int[] {5, 7})));
        System.out.println(show(insert(new int[][] {{1, 5}}, new int[] {6, 8})));
        System.out.println(show(insert(new int[][] {{3, 5}}, new int[] {-4, -1})));
        System.out.println(show(intersect(new int[][] {{0, 2}, {5, 10}, {13, 23}, {24, 25}}, new int[][] {{1, 5}, {8, 12}, {15, 24}, {25, 26}})));
        System.out.println(show(intersect(new int[0][], new int[][] {{1, 2}})));
        System.out.println(show(intersect(new int[][] {{1, 3}}, new int[][] {{4, 6}})));
        System.out.println(show(intersect(new int[][] {{-5, 5}}, new int[][] {{-1, 1}})));
    }
}
