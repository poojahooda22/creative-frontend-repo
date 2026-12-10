import java.util.*;
import java.util.stream.*;

public class Main {
    public static void main(String[] args) {
        int[] a = {4, 8, 1, 9, 3, 8};
        System.out.println("sum " + Arrays.stream(a).sum() + " " + Arrays.stream(new int[0]).sum());
        System.out.println("max " + Arrays.stream(a).max().getAsInt() + " min " + Arrays.stream(a).min().getAsInt());
        System.out.println("max-empty " + Arrays.stream(new int[0]).max().isPresent() + " " + Arrays.stream(a).max().isPresent());
        System.out.println("count " + Arrays.stream(a).count());
        System.out.println("map " + Arrays.toString(Arrays.stream(a).map(x -> x * x).toArray()));
        System.out.println("filter " + Arrays.toString(Arrays.stream(a).filter(x -> x % 2 == 0).toArray()));
        System.out.println("filter-map-sum " + Arrays.stream(a).filter(x -> x > 3).map(x -> x * 10).sum());
        System.out.println("boxed " + Arrays.stream(a).boxed().collect(Collectors.toList()));
        System.out.println("range " + Arrays.toString(IntStream.range(0, 5).toArray()) + " " + Arrays.toString(IntStream.rangeClosed(1, 5).toArray()) + " " + IntStream.range(3, 3).count());
        System.out.println("range-sum " + IntStream.rangeClosed(1, 100).sum() + " " + IntStream.range(0, 10).filter(i -> i % 3 == 0).sum());
        System.out.println("range-map " + Arrays.toString(IntStream.range(0, 4).map(i -> i * 2 + 1).toArray()));
        List<String> words = new ArrayList<>(List.of("pear", "fig", "apple", "fig", "kiwi", "banana"));
        System.out.println("list-map " + words.stream().map(String::toUpperCase).collect(Collectors.toList()));
        System.out.println("list-filter " + words.stream().filter(w -> w.length() > 3).collect(Collectors.toList()));
        System.out.println("mapToInt " + words.stream().mapToInt(String::length).sum() + " " + Arrays.toString(words.stream().mapToInt(String::length).toArray()));
        System.out.println("sorted " + words.stream().sorted().collect(Collectors.toList()));
        System.out.println("sorted-comparator " + words.stream().sorted(Comparator.comparing(String::length).thenComparing(Comparator.reverseOrder())).collect(Collectors.toList()));
        System.out.println("distinct " + words.stream().distinct().collect(Collectors.toList()));
        System.out.println("distinct-count " + words.stream().distinct().count() + " " + words.stream().count());
        System.out.println("joining " + words.stream().collect(Collectors.joining(",")) + " | " + words.stream().distinct().collect(Collectors.joining(", ", "[", "]")));
        System.out.println("joining-empty [" + new ArrayList<String>().stream().collect(Collectors.joining("-")) + "]");
        System.out.println("map-joining " + Stream.of(1, 2, 3).map(String::valueOf).collect(Collectors.joining("+")));
        StringBuilder sb = new StringBuilder();
        words.stream().filter(w -> w.contains("a")).forEach(w -> sb.append(w).append(';'));
        System.out.println("forEach " + sb);
        Object[] oa = words.stream().distinct().toArray();
        System.out.println("toArray " + oa.length + " " + oa[0]);
        List<Integer> nums = new ArrayList<>(List.of(5, 3, 8, 3, 1));
        System.out.println("int-list " + nums.stream().sorted().collect(Collectors.toList()) + " " + nums.stream().mapToInt(x -> x).max().getAsInt() + " " + nums.stream().mapToInt(Integer::intValue).sum());
        System.out.println("int-map " + nums.stream().map(x -> x * 2).filter(x -> x > 5).collect(Collectors.toList()));
        System.out.println("sorted-desc " + nums.stream().sorted(Collections.reverseOrder()).collect(Collectors.toList()) + " " + nums.stream().sorted((x, y) -> y - x).collect(Collectors.toList()));
        System.out.println("distinct-sorted " + nums.stream().distinct().sorted().collect(Collectors.toList()));
        System.out.println("original-unchanged " + nums);
        System.out.println("mapToInt-boxed-roundtrip " + nums.stream().mapToInt(x -> x).boxed().collect(Collectors.toList()));
        System.out.println("filter-none " + nums.stream().filter(x -> x > 100).collect(Collectors.toList()) + " " + nums.stream().filter(x -> x > 100).count());
        int[] squares = IntStream.rangeClosed(1, 5).map(i -> i * i).toArray();
        System.out.println("squares " + Arrays.toString(squares) + " " + Arrays.stream(squares).sum());
        List<Character> cl = new ArrayList<>(List.of('c', 'a', 'b'));
        System.out.println("chars " + cl.stream().sorted().map(String::valueOf).collect(Collectors.joining()));
        List<List<Integer>> nested = List.of(List.of(1, 2), List.of(3), List.of());
        System.out.println("nested-sizes " + nested.stream().mapToInt(List::size).sum() + " " + nested.stream().map(l -> l.size()).collect(Collectors.toList()));
        System.out.println("count-matching " + words.stream().filter(w -> w.startsWith("f")).count());
        double avg = (double) Arrays.stream(a).sum() / a.length;
        System.out.println("average-by-hand " + avg);
        System.out.println("sorted-arrays " + Arrays.toString(Arrays.stream(a).sorted().toArray()) + " " + Arrays.toString(Arrays.stream(a).distinct().toArray()));
        System.out.println("max-of-lengths " + words.stream().mapToInt(String::length).max().getAsInt() + " " + words.stream().mapToInt(String::length).min().getAsInt());
        System.out.println("stream-of " + Stream.of("b", "a").sorted().collect(Collectors.toList()) + " " + Stream.of(1, 2, 3, 4).filter(x -> x % 2 == 1).map(x -> x * x).collect(Collectors.toList()));
    }
}
