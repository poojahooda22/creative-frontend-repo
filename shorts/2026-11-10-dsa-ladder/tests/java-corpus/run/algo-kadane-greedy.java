import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public class Main {
    static int[] maxSubarray(int[] a) {
        int best = a[0], cur = a[0], start = 0, bs = 0, be = 0;
        for (int i = 1; i < a.length; i++) {
            if (cur < 0) {
                cur = a[i];
                start = i;
            } else {
                cur += a[i];
            }
            if (cur > best) {
                best = cur;
                bs = start;
                be = i;
            }
        }
        return new int[] {best, bs, be};
    }

    static int bestProfit(int[] prices) {
        int min = Integer.MAX_VALUE, profit = 0;
        for (int p : prices) {
            min = Math.min(min, p);
            profit = Math.max(profit, p - min);
        }
        return profit;
    }

    static boolean canJump(int[] a) {
        int reach = 0;
        for (int i = 0; i < a.length; i++) {
            if (i > reach) return false;
            reach = Math.max(reach, i + a[i]);
        }
        return true;
    }

    static int gasStation(int[] gas, int[] cost) {
        int total = 0, tank = 0, start = 0;
        for (int i = 0; i < gas.length; i++) {
            int d = gas[i] - cost[i];
            total += d;
            tank += d;
            if (tank < 0) {
                start = i + 1;
                tank = 0;
            }
        }
        return total >= 0 ? start : -1;
    }

    static List<int[]> merge(int[][] intervals) {
        int[][] sorted = intervals.clone();
        Arrays.sort(sorted, (x, y) -> x[0] != y[0] ? Integer.compare(x[0], y[0]) : Integer.compare(x[1], y[1]));
        List<int[]> out = new ArrayList<>();
        for (int[] iv : sorted) {
            if (out.isEmpty() || out.get(out.size() - 1)[1] < iv[0]) {
                out.add(new int[] {iv[0], iv[1]});
            } else {
                int[] last = out.get(out.size() - 1);
                last[1] = Math.max(last[1], iv[1]);
            }
        }
        return out;
    }

    static String show(List<int[]> list) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < list.size(); i++) {
            if (i > 0) sb.append(", ");
            sb.append(Arrays.toString(list.get(i)));
        }
        return sb.append("]").toString();
    }

    public static void main(String[] args) {
        System.out.println(Arrays.toString(maxSubarray(new int[] {-2, 1, -3, 4, -1, 2, 1, -5, 4})));
        System.out.println(Arrays.toString(maxSubarray(new int[] {-4, -2, -9})));
        System.out.println(Arrays.toString(maxSubarray(new int[] {7})));
        System.out.println(bestProfit(new int[] {7, 1, 5, 3, 6, 4}));
        System.out.println(bestProfit(new int[] {7, 6, 4, 3, 1}));
        System.out.println(bestProfit(new int[0]));
        System.out.println(canJump(new int[] {2, 3, 1, 1, 4}));
        System.out.println(canJump(new int[] {3, 2, 1, 0, 4}));
        System.out.println(canJump(new int[] {0}));
        System.out.println(gasStation(new int[] {1, 2, 3, 4, 5}, new int[] {3, 4, 5, 1, 2}));
        System.out.println(gasStation(new int[] {2, 3, 4}, new int[] {3, 4, 3}));
        System.out.println(show(merge(new int[][] {{8, 10}, {1, 3}, {2, 6}, {15, 18}, {17, 20}})));
        System.out.println(show(merge(new int[][] {{1, 4}, {4, 5}})));
        System.out.println(show(merge(new int[][] {{1, 4}, {2, 3}, {-5, -1}})));
        System.out.println(show(merge(new int[0][])));
    }
}
