import java.util.*;

public class Main {
    public static void main(String[] args) {
        PriorityQueue<Integer> pq = new PriorityQueue<>();
        System.out.println("empty " + pq.peek() + " " + pq.poll() + " " + pq.size() + " " + pq.isEmpty() + " " + pq);
        int[] input = {5, 3, 8, 1, 9, 2, 7};
        for (int x : input) {
            pq.offer(x);
            System.out.println("offer " + x + " -> " + pq);
        }
        System.out.println("peek " + pq.peek() + " size " + pq.size());
        StringBuilder sb = new StringBuilder();
        for (int x : pq) sb.append(x).append(' ');
        System.out.println("foreach " + sb.toString().trim());
        while (!pq.isEmpty()) {
            System.out.println("poll " + pq.poll() + " -> " + pq);
        }
        PriorityQueue<Integer> dup = new PriorityQueue<>();
        System.out.println("add " + dup.add(4) + " " + dup.add(4) + " " + dup.add(1) + " " + dup.add(4) + " " + dup);
        System.out.println("dup-poll " + dup.poll() + " " + dup.poll() + " " + dup);
        PriorityQueue<Integer> max = new PriorityQueue<>(Collections.reverseOrder());
        for (int x : input) max.add(x);
        System.out.println("max-heap " + max + " peek " + max.peek());
        System.out.println("max-poll " + max.poll() + " " + max.poll() + " " + max);
        PriorityQueue<Integer> lam = new PriorityQueue<>((a, b) -> b - a);
        lam.addAll(List.of(2, 6, 4));
        System.out.println("lambda-max " + lam + " " + lam.poll());
        PriorityQueue<int[]> arrs = new PriorityQueue<>((a, b) -> a[1] != b[1] ? Integer.compare(a[1], b[1]) : Integer.compare(b[0], a[0]));
        arrs.offer(new int[]{1, 5});
        arrs.offer(new int[]{2, 3});
        arrs.offer(new int[]{3, 5});
        arrs.offer(new int[]{4, 3});
        arrs.offer(new int[]{5, 1});
        StringBuilder out = new StringBuilder();
        while (!arrs.isEmpty()) {
            int[] t = arrs.poll();
            out.append('(').append(t[0]).append(',').append(t[1]).append(')');
        }
        System.out.println("int[] " + out);
        PriorityQueue<String> strs = new PriorityQueue<>((a, b) -> a.length() != b.length() ? a.length() - b.length() : a.compareTo(b));
        for (String s : "pear fig apple kiwi date banana cherry".split(" ")) strs.offer(s);
        System.out.println("strings " + strs);
        StringBuilder so = new StringBuilder();
        while (!strs.isEmpty()) so.append(strs.poll()).append(' ');
        System.out.println("strings-sorted " + so.toString().trim());
        PriorityQueue<String> natural = new PriorityQueue<>(List.of("d", "b", "a", "c"));
        System.out.println("from-collection " + natural + " " + natural.peek());
        PriorityQueue<Integer> fromList = new PriorityQueue<>(Arrays.asList(9, 8, 7, 6, 5, 4, 3, 2, 1));
        System.out.println("from-list " + fromList);
        PriorityQueue<Integer> fromQ = new PriorityQueue<>(fromList);
        System.out.println("from-pq " + fromQ + " " + fromQ.size());
        PriorityQueue<Integer> rm = new PriorityQueue<>(List.of(1, 2, 3, 4, 5, 6, 7, 8));
        System.out.println("before-remove " + rm);
        System.out.println("remove-object " + rm.remove(3) + " " + rm.remove(99) + " " + rm);
        System.out.println("remove-root " + rm.remove(1) + " " + rm);
        System.out.println("contains " + rm.contains(5) + " " + rm.contains(3) + " " + rm.size());
        System.out.println("remove-head " + rm.remove() + " " + rm.element() + " " + rm);
        rm.clear();
        System.out.println("clear " + rm + " " + rm.size());
        try {
            rm.remove();
        } catch (NoSuchElementException e) {
            System.out.println("remove-empty NoSuchElementException");
        }
        try {
            rm.element();
        } catch (NoSuchElementException e) {
            System.out.println("element-empty NoSuchElementException");
        }
        PriorityQueue<Long> longs = new PriorityQueue<>();
        longs.add(5000000000L);
        longs.add(-3L);
        System.out.println("longs " + longs);
        PriorityQueue<Character> cs = new PriorityQueue<>();
        for (char c : "heap".toCharArray()) cs.add(c);
        System.out.println("chars " + cs + " " + cs.poll() + cs.poll());
        PriorityQueue<Integer> kth = new PriorityQueue<>();
        for (int x : new int[]{3, 2, 1, 5, 6, 4}) {
            kth.offer(x);
            if (kth.size() > 2) kth.poll();
        }
        System.out.println("top-2 " + kth + " kth " + kth.peek());
    }
}
