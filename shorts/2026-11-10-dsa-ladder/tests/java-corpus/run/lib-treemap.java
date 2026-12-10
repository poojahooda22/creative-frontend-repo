import java.util.*;

public class Main {
    public static void main(String[] args) {
        TreeMap<Integer, String> t = new TreeMap<>();
        System.out.println("empty " + t.isEmpty() + " " + t.size() + " " + t.firstEntry() + " " + t.lastEntry() + " " + t.floorKey(1) + " " + t.pollFirstEntry() + " " + t);
        try {
            t.firstKey();
        } catch (NoSuchElementException e) {
            System.out.println("firstKey-empty NoSuchElementException");
        }
        System.out.println("put " + t.put(50, "fifty") + " " + t.put(20, "twenty") + " " + t.put(80, "eighty") + " " + t.put(20, "TWENTY") + " " + t.put(10, "ten") + " " + t.put(30, "thirty") + " " + t);
        System.out.println("get " + t.get(20) + " " + t.get(21) + " " + t.containsKey(80) + " " + t.containsValue("ten"));
        System.out.println("first/last " + t.firstKey() + " " + t.lastKey());
        System.out.println("floorKey " + t.floorKey(25) + " " + t.floorKey(20) + " " + t.floorKey(9) + " " + t.floorKey(1000));
        System.out.println("ceilingKey " + t.ceilingKey(25) + " " + t.ceilingKey(30) + " " + t.ceilingKey(81) + " " + t.ceilingKey(-5));
        System.out.println("lowerKey " + t.lowerKey(30) + " " + t.lowerKey(10) + " " + t.lowerKey(31) + " " + t.lowerKey(1000));
        System.out.println("higherKey " + t.higherKey(30) + " " + t.higherKey(80) + " " + t.higherKey(29) + " " + t.higherKey(-1));
        System.out.println("firstEntry " + t.firstEntry() + " " + t.firstEntry().getKey() + " " + t.firstEntry().getValue());
        System.out.println("lastEntry " + t.lastEntry() + " floorEntry " + t.floorEntry(35) + " " + t.floorEntry(5));
        System.out.println("ceilingEntry " + t.ceilingEntry(35) + " " + t.ceilingEntry(90) + " lowerEntry " + t.lowerEntry(20) + " higherEntry " + t.higherEntry(50));
        System.out.println("headMap " + t.headMap(30) + " " + t.headMap(30, true) + " " + t.headMap(5));
        System.out.println("tailMap " + t.tailMap(30) + " " + t.tailMap(30, false) + " " + t.tailMap(100));
        System.out.println("subMap " + t.subMap(20, 50) + " " + t.subMap(20, true, 50, true) + " " + t.subMap(21, 29));
        System.out.println("descendingMap " + t.descendingMap() + " " + t.descendingKeySet());
        System.out.println("navigableKeySet " + t.navigableKeySet() + " keySet " + t.keySet() + " values " + t.values());
        StringBuilder sb = new StringBuilder();
        for (Map.Entry<Integer, String> e : t.entrySet()) sb.append(e.getKey()).append('=').append(e.getValue()).append(' ');
        System.out.println("iterate " + sb.toString().trim());
        System.out.println("pollFirstEntry " + t.pollFirstEntry() + " pollLastEntry " + t.pollLastEntry() + " " + t);
        System.out.println("remove " + t.remove(30) + " " + t.remove(30) + " " + t);
        SortedMap<Integer, String> head = t.headMap(50);
        t.put(5, "five");
        System.out.println("view-sees-put " + head + " " + t);
        TreeMap<Integer, Integer> rev = new TreeMap<>(Collections.reverseOrder());
        for (int i : new int[]{3, 9, 1, 5}) rev.put(i, i * i);
        System.out.println("reverse-comparator " + rev + " first " + rev.firstKey() + " floor(4) " + rev.floorKey(4) + " ceiling(4) " + rev.ceilingKey(4) + " head(5) " + rev.headMap(5));
        TreeMap<String, Integer> byLen = new TreeMap<>((a, b) -> a.length() != b.length() ? a.length() - b.length() : a.compareTo(b));
        for (String w : "pear fig apple kiwi date banana".split(" ")) byLen.put(w, w.length());
        System.out.println("custom-comparator " + byLen);
        TreeMap<String, Integer> sm = new TreeMap<>();
        for (String w : "pear Fig apple Kiwi date banana".split(" ")) sm.put(w, w.length());
        System.out.println("string-keys " + sm + " " + sm.firstKey() + " " + sm.lastKey());
        System.out.println("string-floor " + sm.floorKey("b") + " " + sm.ceilingKey("b") + " " + sm.higherKey("pear") + " " + sm.headMap("banana") + " " + sm.tailMap("date"));
        TreeMap<Character, Integer> cm = new TreeMap<>();
        for (char c : "tree map".toCharArray()) cm.merge(c, 1, Integer::sum);
        System.out.println("char-keys " + cm + " " + cm.firstKey() + "|" + cm.lastKey());
        TreeMap<Integer, Integer> intervals = new TreeMap<>();
        intervals.put(0, 5);
        intervals.put(10, 15);
        intervals.put(20, 30);
        for (int q : new int[]{3, 7, 12, 25, 35}) {
            Map.Entry<Integer, Integer> e = intervals.floorEntry(q);
            System.out.println("interval " + q + " -> " + (e != null && q <= e.getValue() ? e.getKey() + "-" + e.getValue() : "none"));
        }
        System.out.println("equals " + t.equals(new HashMap<>(t)) + " " + t.size());
        try {
            t.put(null, "x");
        } catch (NullPointerException e) {
            System.out.println("null-key NullPointerException");
        }
        System.out.println("put-all-order " + new TreeMap<>(Map.of(3, "c", 1, "a", 2, "b")));
    }
}
