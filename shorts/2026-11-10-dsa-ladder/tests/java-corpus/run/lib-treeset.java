import java.util.*;

public class Main {
    public static void main(String[] args) {
        TreeSet<Integer> t = new TreeSet<>();
        System.out.println("empty " + t.isEmpty() + " " + t.size() + " " + t.pollFirst() + " " + t.pollLast() + " " + t.floor(1) + " " + t.ceiling(1) + " " + t);
        try {
            t.first();
        } catch (NoSuchElementException e) {
            System.out.println("first-empty NoSuchElementException");
        }
        try {
            t.last();
        } catch (NoSuchElementException e) {
            System.out.println("last-empty NoSuchElementException");
        }
        System.out.println("add " + t.add(40) + " " + t.add(10) + " " + t.add(40) + " " + t.add(30) + " " + t.add(20) + " " + t.add(50) + " " + t);
        System.out.println("first/last " + t.first() + " " + t.last() + " size " + t.size() + " contains " + t.contains(30) + " " + t.contains(35));
        System.out.println("floor " + t.floor(35) + " " + t.floor(30) + " " + t.floor(9) + " " + t.floor(99));
        System.out.println("ceiling " + t.ceiling(35) + " " + t.ceiling(30) + " " + t.ceiling(51) + " " + t.ceiling(-9));
        System.out.println("lower " + t.lower(30) + " " + t.lower(10) + " " + t.lower(31) + " " + t.lower(99));
        System.out.println("higher " + t.higher(30) + " " + t.higher(50) + " " + t.higher(29) + " " + t.higher(-9));
        System.out.println("headSet " + t.headSet(30) + " " + t.headSet(30, true) + " " + t.headSet(10) + " " + t.headSet(100));
        System.out.println("tailSet " + t.tailSet(30) + " " + t.tailSet(30, false) + " " + t.tailSet(51) + " " + t.tailSet(0));
        System.out.println("subSet " + t.subSet(20, 40) + " " + t.subSet(20, true, 40, true) + " " + t.subSet(21, 29) + " " + t.subSet(20, false, 50, false));
        System.out.println("descendingSet " + t.descendingSet() + " first " + t.descendingSet().first());
        StringBuilder sb = new StringBuilder();
        Iterator<Integer> di = t.descendingIterator();
        while (di.hasNext()) sb.append(di.next()).append(' ');
        System.out.println("descendingIterator " + sb.toString().trim());
        sb.setLength(0);
        for (int x : t) sb.append(x).append(' ');
        System.out.println("iterate " + sb.toString().trim());
        System.out.println("pollFirst " + t.pollFirst() + " pollLast " + t.pollLast() + " " + t);
        System.out.println("remove " + t.remove(30) + " " + t.remove(30) + " " + t);
        SortedSet<Integer> view = t.headSet(35);
        t.add(5);
        System.out.println("view-sees-add " + view + " " + t);
        TreeSet<Integer> rev = new TreeSet<>(Collections.reverseOrder());
        rev.addAll(List.of(3, 9, 1, 5, 9));
        System.out.println("reverse-comparator " + rev + " first " + rev.first() + " floor(4) " + rev.floor(4) + " ceiling(4) " + rev.ceiling(4) + " higher(5) " + rev.higher(5) + " headSet(5) " + rev.headSet(5));
        TreeSet<String> byLen = new TreeSet<>((a, b) -> a.length() != b.length() ? a.length() - b.length() : a.compareTo(b));
        for (String w : "pear fig apple kiwi date banana fig".split(" ")) byLen.add(w);
        System.out.println("custom-comparator " + byLen + " " + byLen.size());
        TreeSet<String> ci = new TreeSet<>(String.CASE_INSENSITIVE_ORDER);
        System.out.println("case-insensitive " + ci.add("Apple") + " " + ci.add("APPLE") + " " + ci.add("banana") + " " + ci);
        TreeSet<String> strs = new TreeSet<>(List.of("pear", "Fig", "apple", "Kiwi", "date"));
        System.out.println("strings " + strs + " floor(b) " + strs.floor("b") + " ceiling(b) " + strs.ceiling("b") + " first " + strs.first());
        TreeSet<Character> cs = new TreeSet<>();
        for (char c : "treeset".toCharArray()) cs.add(c);
        System.out.println("chars " + cs + " " + cs.first() + cs.last() + " " + cs.higher('e') + " " + cs.lower('e'));
        TreeSet<Integer> fromList = new TreeSet<>(Arrays.asList(5, 3, 5, 1));
        System.out.println("from-list " + fromList + " " + new ArrayList<>(fromList));
        TreeSet<int[]> arrs = new TreeSet<>((a, b) -> a[0] != b[0] ? Integer.compare(a[0], b[0]) : Integer.compare(a[1], b[1]));
        arrs.add(new int[]{2, 1});
        arrs.add(new int[]{1, 9});
        arrs.add(new int[]{2, 1});
        arrs.add(new int[]{2, 0});
        StringBuilder as = new StringBuilder();
        for (int[] a : arrs) as.append(Arrays.toString(a));
        System.out.println("int-arrays " + arrs.size() + " " + as);
        System.out.println("equals " + t.equals(new HashSet<>(t)) + " " + t.hashCode());
        Iterator<Integer> it = t.iterator();
        while (it.hasNext()) if (it.next() == 10) it.remove();
        System.out.println("iterator-remove " + t);
        t.clear();
        System.out.println("clear " + t + " " + t.size());
    }
}
