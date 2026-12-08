import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.PriorityQueue;

public class Main {
    static List<Integer> kLargest(int[] a, int k) {
        PriorityQueue<Integer> heap = new PriorityQueue<>();
        for (int x : a) {
            heap.add(x);
            if (heap.size() > k) heap.poll();
        }
        List<Integer> out = new ArrayList<>(heap);
        Collections.sort(out, Collections.reverseOrder());
        return out;
    }

    static List<Integer> topKFrequent(int[] a, int k) {
        Map<Integer, Integer> freq = new HashMap<>();
        for (int x : a) freq.put(x, freq.getOrDefault(x, 0) + 1);
        PriorityQueue<int[]> pq = new PriorityQueue<>((p, q) -> p[1] != q[1] ? p[1] - q[1] : q[0] - p[0]);
        for (Map.Entry<Integer, Integer> e : freq.entrySet()) {
            pq.add(new int[] {e.getKey(), e.getValue()});
            if (pq.size() > k) pq.poll();
        }
        List<Integer> out = new ArrayList<>();
        while (!pq.isEmpty()) out.add(0, pq.poll()[0]);
        return out;
    }

    static List<Integer> mergeK(int[][] lists) {
        PriorityQueue<int[]> pq = new PriorityQueue<>((x, y) -> Integer.compare(x[0], y[0]));
        for (int i = 0; i < lists.length; i++) {
            if (lists[i].length > 0) pq.add(new int[] {lists[i][0], i, 0});
        }
        List<Integer> out = new ArrayList<>();
        while (!pq.isEmpty()) {
            int[] t = pq.poll();
            out.add(t[0]);
            if (t[2] + 1 < lists[t[1]].length) pq.add(new int[] {lists[t[1]][t[2] + 1], t[1], t[2] + 1});
        }
        return out;
    }

    static class MedianFinder {
        private final PriorityQueue<Integer> low = new PriorityQueue<>(Collections.reverseOrder());
        private final PriorityQueue<Integer> high = new PriorityQueue<>();

        void add(int x) {
            low.add(x);
            high.add(low.poll());
            if (high.size() > low.size()) low.add(high.poll());
        }

        double median() {
            if (low.size() > high.size()) return low.peek();
            return (low.peek() + high.peek()) / 2.0;
        }
    }

    public static void main(String[] args) {
        System.out.println(kLargest(new int[] {3, 2, 1, 5, 6, 4}, 2));
        System.out.println(kLargest(new int[] {3, 2, 3, 1, 2, 4, 5, 5, 6}, 4));
        System.out.println(kLargest(new int[] {-1, -5}, 5));
        System.out.println(kLargest(new int[0], 3));
        System.out.println(topKFrequent(new int[] {1, 1, 1, 2, 2, 3}, 2));
        System.out.println(topKFrequent(new int[] {4, 4, 5, 5, 6}, 2));
        System.out.println(topKFrequent(new int[] {-1, -1}, 1));
        System.out.println(mergeK(new int[][] {{1, 4, 5}, {1, 3, 4}, {2, 6}}));
        System.out.println(mergeK(new int[][] {{}, {}, {-3}}));
        System.out.println(mergeK(new int[0][]));
        MedianFinder m = new MedianFinder();
        for (int x : new int[] {5, 15, 1, 3, -2, 8, 8}) {
            m.add(x);
            System.out.println("after " + x + " median " + m.median());
        }
        MedianFinder big = new MedianFinder();
        big.add(2147483647);
        big.add(2147483647);
        System.out.println(big.median());
    }
}
