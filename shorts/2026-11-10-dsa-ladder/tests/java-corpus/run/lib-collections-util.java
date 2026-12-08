import java.util.*;

class Item {
    String name;
    int rank;

    Item(String name, int rank) {
        this.name = name;
        this.rank = rank;
    }

    public String toString() {
        return name + rank;
    }
}

public class Main {
    public static void main(String[] args) {
        List<Integer> a = new ArrayList<>(List.of(4, 1, 3, 5, 2));
        Collections.sort(a);
        System.out.println("sort " + a);
        Collections.sort(a, (x, y) -> y - x);
        System.out.println("sort-comparator " + a);
        Collections.sort(a, Collections.reverseOrder());
        System.out.println("sort-reverseOrder " + a);
        Collections.reverse(a);
        System.out.println("reverse " + a);
        Collections.swap(a, 0, 4);
        System.out.println("swap " + a);
        System.out.println("max " + Collections.max(a) + " min " + Collections.min(a));
        System.out.println("max-comparator " + Collections.max(a, (x, y) -> Math.abs(x - 3) - Math.abs(y - 3)) + " min-comparator " + Collections.min(a, Collections.reverseOrder()));
        List<String> w = new ArrayList<>(List.of("pear", "fig", "apple", "kiwi"));
        System.out.println("max-str " + Collections.max(w) + " " + Collections.min(w) + " " + Collections.max(w, Comparator.comparing(String::length)) + " " + Collections.min(w, Comparator.comparing(String::length)));
        List<Integer> f = List.of(1, 2, 1, 3, 1);
        System.out.println("frequency " + Collections.frequency(f, 1) + " " + Collections.frequency(f, 9) + " " + Collections.frequency(new ArrayList<Integer>(), 1));
        List<Integer> e = Collections.emptyList();
        System.out.println("emptyList " + e + " " + e.size() + " " + Collections.emptyList().isEmpty());
        List<String> one = Collections.singletonList("solo");
        System.out.println("singletonList " + one + " " + one.size() + " " + one.get(0));
        List<String> copies = Collections.nCopies(3, "ab");
        System.out.println("nCopies " + copies + " " + Collections.nCopies(0, "x") + " " + new ArrayList<>(Collections.nCopies(2, 7)));
        List<Integer> zeros = new ArrayList<>(Collections.nCopies(4, 0));
        zeros.set(2, 5);
        System.out.println("nCopies-mutable " + zeros);
        List<String> adds = new ArrayList<>();
        System.out.println("addAll " + Collections.addAll(adds, "x", "y", "z") + " " + adds + " " + Collections.addAll(adds) + " " + adds);
        List<Integer> base = new ArrayList<>(List.of(1, 2, 3));
        List<Integer> ro = Collections.unmodifiableList(base);
        System.out.println("unmodifiable " + ro + " " + ro.get(1) + " " + ro.size() + " " + ro.contains(3) + " " + ro.indexOf(3));
        base.add(4);
        System.out.println("unmodifiable-sees-base " + ro);
        try {
            ro.add(5);
        } catch (UnsupportedOperationException ex) {
            System.out.println("unmodifiable-add UnsupportedOperationException");
        }
        try {
            List.of(1).add(2);
        } catch (UnsupportedOperationException ex) {
            System.out.println("List.of-add UnsupportedOperationException");
        }
        List<Item> items = new ArrayList<>();
        String[] names = {"a", "b", "c", "d", "e", "f"};
        int[] ranks = {2, 1, 2, 1, 3, 2};
        for (int i = 0; i < names.length; i++) items.add(new Item(names[i], ranks[i]));
        Collections.sort(items, (x, y) -> x.rank - y.rank);
        System.out.println("stable-ties " + items);
        Collections.sort(items, (x, y) -> y.rank - x.rank);
        System.out.println("stable-ties-desc " + items);
        Collections.reverse(items);
        System.out.println("reverse-items " + items);
        List<Integer> sh = new ArrayList<>(List.of(1, 2, 3, 4, 5, 6));
        Collections.rotate(sh, 2);
        System.out.println("rotate " + sh);
        Collections.rotate(sh, -1);
        System.out.println("rotate-neg " + sh);
        Collections.fill(sh, 0);
        System.out.println("fill " + sh);
        List<Integer> sorted = new ArrayList<>(List.of(1, 3, 5, 7));
        System.out.println("binarySearch " + Collections.binarySearch(sorted, 5) + " " + Collections.binarySearch(sorted, 4) + " " + Collections.binarySearch(sorted, 100) + " " + Collections.binarySearch(sorted, -1));
        System.out.println("disjoint " + Collections.disjoint(List.of(1, 2), List.of(3, 4)) + " " + Collections.disjoint(List.of(1, 2), List.of(2, 3)));
        List<Integer> r = new ArrayList<>(List.of(3, 1, 2));
        Collections.sort(r, Collections.reverseOrder(Comparator.<Integer>naturalOrder()));
        System.out.println("reverseOrder-of-comparator " + r);
        List<Integer> single = new ArrayList<>(List.of(9));
        Collections.reverse(single);
        Collections.sort(single);
        System.out.println("single " + single + " " + Collections.max(single) + " " + Collections.min(single));
        try {
            Collections.max(new ArrayList<Integer>());
        } catch (NoSuchElementException ex) {
            System.out.println("max-empty NoSuchElementException");
        }
        Map<String, Integer> um = Collections.unmodifiableMap(new HashMap<>(Map.of("k", 1)));
        System.out.println("unmodifiableMap " + um + " " + um.get("k"));
        Set<Integer> us = Collections.unmodifiableSet(new TreeSet<>(List.of(2, 1)));
        System.out.println("unmodifiableSet " + us);
        System.out.println("emptyMap " + Collections.emptyMap() + " " + Collections.emptySet() + " " + Collections.singleton(5) + " " + Collections.singletonMap("a", 1));
    }
}
