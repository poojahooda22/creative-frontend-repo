import java.util.*;

public class Main {
    static <T> List<T> drain(PriorityQueue<T> pq) {
        List<T> out = new ArrayList<>();
        while (!pq.isEmpty()) out.add(pq.poll());
        return out;
    }

    static String show(List<int[]> rows) {
        StringBuilder sb = new StringBuilder();
        for (int[] r : rows) sb.append(Arrays.toString(r));
        return sb.toString();
    }

    public static void main(String[] args) {
        int[][] data = {{3, 9}, {1, 4}, {2, 7}, {1, 2}, {3, 1}};

        // A comparator made by a static call, handed to a constructor that has several one-argument forms.
        PriorityQueue<int[]> byFirst = new PriorityQueue<>(Comparator.comparingInt(a -> a[0]));
        for (int[] d : data) byFirst.offer(d);
        System.out.println("pq-comparingInt " + show(drain(byFirst)));

        PriorityQueue<int[]> bySecondDesc = new PriorityQueue<>(Comparator.comparingInt((int[] a) -> a[1]).reversed());
        for (int[] d : data) bySecondDesc.offer(d);
        System.out.println("pq-reversed " + show(drain(bySecondDesc)));

        PriorityQueue<int[]> sized = new PriorityQueue<>(4, Comparator.comparingInt(a -> a[1]));
        for (int[] d : data) sized.offer(d);
        System.out.println("pq-sized " + show(drain(sized)));

        PriorityQueue<Integer> maxHeap = new PriorityQueue<>(Collections.reverseOrder());
        Collections.addAll(maxHeap, 5, 1, 9, 3, 9, 2);
        System.out.println("pq-reverseOrder " + drain(maxHeap));

        PriorityQueue<Integer> maxHeap2 = new PriorityQueue<>(Comparator.reverseOrder());
        Collections.addAll(maxHeap2, 5, 1, 9, 3);
        System.out.println("pq-Comparator.reverseOrder " + drain(maxHeap2));

        PriorityQueue<String> byLength = new PriorityQueue<>(Comparator.comparing(String::length));
        Collections.addAll(byLength, "pear", "fig", "banana", "kiwi", "a");
        System.out.println("pq-comparing-ref " + drain(byLength));

        PriorityQueue<String> byLengthThenText = new PriorityQueue<>(Comparator.comparing(String::length).thenComparing(Comparator.naturalOrder()));
        Collections.addAll(byLengthThenText, "pear", "fig", "kiwi", "abc", "a");
        System.out.println("pq-then " + drain(byLengthThenText));

        PriorityQueue<long[]> longs = new PriorityQueue<>(Comparator.comparingLong(a -> a[0]));
        longs.offer(new long[]{5_000_000_000L, 1});
        longs.offer(new long[]{-7L, 2});
        longs.offer(new long[]{4_999_999_999L, 3});
        StringBuilder ls = new StringBuilder();
        while (!longs.isEmpty()) ls.append(Arrays.toString(longs.poll()));
        System.out.println("pq-comparingLong " + ls);

        PriorityQueue<double[]> doubles = new PriorityQueue<>(Comparator.comparingDouble(a -> a[0]));
        doubles.offer(new double[]{2.5});
        doubles.offer(new double[]{-0.5});
        doubles.offer(new double[]{1e9});
        StringBuilder ds = new StringBuilder();
        while (!doubles.isEmpty()) ds.append(Arrays.toString(doubles.poll()));
        System.out.println("pq-comparingDouble " + ds);

        PriorityQueue<Map.Entry<String, Integer>> entries = new PriorityQueue<>(Map.Entry.comparingByValue());
        Map<String, Integer> counts = new HashMap<>();
        for (String w : new String[]{"b", "a", "b", "c", "b", "a"}) counts.merge(w, 1, Integer::sum);
        entries.addAll(counts.entrySet());
        StringBuilder es = new StringBuilder();
        while (!entries.isEmpty()) es.append(entries.poll()).append(' ');
        System.out.println("pq-entry-byValue " + es.toString().trim());

        // The same shape with other classes that take either a comparator or a collection.
        TreeMap<String, Integer> shortFirst = new TreeMap<>(Comparator.comparingInt(String::length));
        shortFirst.put("pear", 1);
        shortFirst.put("fig", 2);
        shortFirst.put("kiwi", 3);
        shortFirst.put("a", 4);
        System.out.println("treemap-comparingInt " + shortFirst);

        TreeSet<int[]> rows = new TreeSet<>(Comparator.comparingInt(a -> a[1]));
        for (int[] d : data) rows.add(d);
        System.out.println("treeset-comparingInt " + show(new ArrayList<>(rows)));

        TreeSet<Integer> down = new TreeSet<>(Collections.reverseOrder());
        Collections.addAll(down, 4, 8, 1);
        System.out.println("treeset-reverseOrder " + down);

        // A collection made by a static call, handed to a constructor that also takes an int.
        List<Integer> fromAsList = new ArrayList<>(Arrays.asList(4, 2, 9));
        Set<Integer> fromAsListSet = new HashSet<>(Arrays.asList(4, 2, 9, 4));
        Deque<Integer> fromListOf = new ArrayDeque<>(List.of(7, 8, 9));
        List<Integer> linked = new LinkedList<>(Arrays.asList(1, 2, 3));
        Set<String> tree = new TreeSet<>(Arrays.asList("pear", "fig", "apple"));
        PriorityQueue<Integer> heap = new PriorityQueue<>(Arrays.asList(5, 3, 8, 1));
        fromAsList.add(1);
        System.out.println("ctor-collection " + fromAsList + " " + fromAsListSet + " " + fromListOf + " " + linked + " " + tree + " " + drain(heap));
        List<List<Integer>> nested = new ArrayList<>(Collections.nCopies(2, Arrays.asList(1, 2)));
        System.out.println("ctor-nCopies " + nested);
        Map<String, Integer> copy = new TreeMap<>(Map.of("b", 2, "a", 1));
        System.out.println("ctor-mapOf " + copy);

        // Static helpers that take a comparator next to other arguments.
        List<int[]> list = new ArrayList<>(Arrays.asList(data));
        Collections.sort(list, Comparator.comparingInt(a -> a[1]));
        System.out.println("Collections.sort " + show(list));
        list.sort(Comparator.comparingInt(a -> -a[0]));
        System.out.println("list.sort " + show(list));
        System.out.println("Collections.max " + Arrays.toString(Collections.max(list, Comparator.comparingInt(a -> a[1]))) + " min " + Arrays.toString(Collections.min(list, Comparator.comparingInt(a -> a[1]))));
        int[][] sorted = data.clone();
        Arrays.sort(sorted, Comparator.comparingInt(a -> a[0]));
        System.out.println("Arrays.sort stable " + show(Arrays.asList(sorted)));
        Arrays.sort(sorted, 1, 4, Comparator.comparingInt(a -> a[1]));
        System.out.println("Arrays.sort range " + show(Arrays.asList(sorted)));
    }
}
