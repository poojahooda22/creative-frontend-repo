import java.util.*;

public class Main {
    public static void main(String[] args) {
        List<Integer> list = new ArrayList<>(List.of(1, 2, 3, 4, 5, 6));
        Iterator<Integer> it = list.iterator();
        while (it.hasNext()) {
            int v = it.next();
            if (v % 2 == 0) it.remove();
        }
        System.out.println("iterator-remove " + list);
        Iterator<Integer> it2 = list.iterator();
        System.out.println("iterator-walk " + it2.hasNext() + " " + it2.next() + " " + it2.next() + " " + it2.next() + " " + it2.hasNext());
        try {
            it2.next();
        } catch (NoSuchElementException e) {
            System.out.println("next-past-end NoSuchElementException");
        }
        try {
            list.iterator().remove();
        } catch (IllegalStateException e) {
            System.out.println("remove-before-next IllegalStateException");
        }
        int sum = 0;
        for (int v : list) sum += v;
        System.out.println("foreach-sum " + sum);
        StringBuilder sb = new StringBuilder();
        list.forEach(v -> sb.append(v).append(';'));
        System.out.println("forEach " + sb);
        list.forEach(System.out::print);
        System.out.println();
        List<String> names = new ArrayList<>(List.of("d", "a", "c", "b", "e"));
        List<String> sub = names.subList(1, 4);
        System.out.println("subList " + sub + " " + sub.size() + " " + sub.get(0));
        List<String> subCopy = new ArrayList<>(names.subList(1, 4));
        subCopy.add("z");
        System.out.println("subList-copy " + subCopy + " " + names);
        System.out.println("subList-empty " + names.subList(2, 2) + " " + names.subList(0, 5) + " " + names.subList(5, 5));
        sub.set(0, "A");
        System.out.println("subList-write-through " + names);
        sub.clear();
        System.out.println("subList-clear " + names);
        List<String> more = new ArrayList<>(List.of("q", "r", "s", "t"));
        more.subList(1, 3).clear();
        System.out.println("subList-clear-range " + more);
        Object[] objs = more.toArray();
        System.out.println("toArray " + objs.length + " " + objs[0] + " " + Arrays.toString(objs));
        String[] strs = names.toArray(new String[0]);
        System.out.println("toArray-String " + strs.length + " " + Arrays.toString(strs));
        List<Integer> nums = new ArrayList<>(List.of(3, 1, 2));
        Integer[] ints = nums.toArray(new Integer[0]);
        Arrays.sort(ints);
        System.out.println("toArray-Integer " + Arrays.toString(ints) + " " + nums);
        Integer[] sized = nums.toArray(new Integer[5]);
        System.out.println("toArray-sized " + Arrays.toString(sized));
        List<String> words = new ArrayList<>(List.of("pear", "fig", "apple", "kiwi"));
        words.sort(null);
        System.out.println("sort-null " + words);
        words.sort(Comparator.reverseOrder());
        System.out.println("sort-reverse " + words);
        words.sort((x, y) -> x.length() - y.length());
        System.out.println("sort-length " + words);
        words.sort(Comparator.comparing(String::length).thenComparing(Comparator.naturalOrder()));
        System.out.println("sort-length-alpha " + words);
        Collections.sort(words);
        System.out.println("Collections.sort " + words);
        Collections.sort(words, (x, y) -> y.compareTo(x));
        System.out.println("Collections.sort-comparator " + words);
        List<Integer> big = new ArrayList<>();
        for (int i = 0; i < 12; i++) big.add((i * 5) % 12);
        Collections.sort(big);
        System.out.println("sorted-nums " + big);
        ListIterator<Integer> li = big.listIterator();
        while (li.hasNext()) {
            int v = li.next();
            if (v % 3 == 0) li.set(v * 100);
        }
        System.out.println("listIterator-set " + big);
        ListIterator<Integer> back = big.listIterator(big.size());
        StringBuilder rev = new StringBuilder();
        while (back.hasPrevious()) rev.append(back.previous()).append(' ');
        System.out.println("listIterator-back " + rev.toString().trim());
        List<Integer> empty = new ArrayList<>();
        for (int v : empty) System.out.println("never");
        System.out.println("empty-iterator " + empty.iterator().hasNext());
    }
}
