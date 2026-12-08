import java.util.*;
import java.util.stream.*;

public class Main {
    public static void main(String[] args) {
        List<String> words = Arrays.asList("pear", "fig", "apple", "fig", "kiwi", "banana", "plum", "date", "fig", "apple");
        Map<Integer, List<String>> byLength = words.stream().collect(Collectors.groupingBy(String::length));
        System.out.println("groupingBy " + byLength);
        Map<Character, List<String>> byFirst = words.stream().collect(Collectors.groupingBy(w -> w.charAt(0)));
        System.out.println("groupingBy-char " + byFirst);
        Map<String, Long> counts = words.stream().collect(Collectors.groupingBy(w -> w, Collectors.counting()));
        System.out.println("counting " + counts);
        long figs = counts.get("fig");
        System.out.println("counting-value " + figs + " " + (counts.get("apple") + 1) + " " + counts.getOrDefault("none", 0L));
        Map<Integer, Long> lengthCounts = words.stream().collect(Collectors.groupingBy(String::length, Collectors.counting()));
        System.out.println("counting-by-length " + lengthCounts);
        Map<Integer, Set<String>> setsByLength = words.stream().collect(Collectors.groupingBy(String::length, Collectors.toSet()));
        System.out.println("groupingBy-toSet " + setsByLength);
        Map<Integer, String> joined = words.stream().collect(Collectors.groupingBy(String::length, Collectors.joining("+")));
        System.out.println("groupingBy-joining " + joined);
        int[] nums = {5, 12, 7, 12, 5, 5, 40, 33};
        Map<Integer, Long> freq = Arrays.stream(nums).boxed().collect(Collectors.groupingBy(x -> x, Collectors.counting()));
        System.out.println("freq " + freq);
        Map<Boolean, List<Integer>> evenOdd = Arrays.stream(nums).boxed().collect(Collectors.groupingBy(x -> x % 2 == 0));
        System.out.println("even-odd " + evenOdd);
        Map<String, Integer> lengths = words.stream().distinct().collect(Collectors.toMap(w -> w, String::length));
        System.out.println("toMap " + lengths);
        Map<String, Integer> merged = words.stream().collect(Collectors.toMap(w -> w, w -> 1, Integer::sum));
        System.out.println("toMap-merge " + merged);
        Map<Integer, String> firstOfLength = words.stream().collect(Collectors.toMap(String::length, w -> w, (a, b) -> a));
        System.out.println("toMap-keep-first " + firstOfLength);
        Map<Integer, List<String>> empty = new ArrayList<String>().stream().collect(Collectors.groupingBy(String::length));
        System.out.println("empty " + empty + " " + empty.isEmpty());
        List<Map.Entry<String, Long>> ranked = new ArrayList<>(counts.entrySet());
        ranked.sort((a, b) -> a.getValue().equals(b.getValue()) ? a.getKey().compareTo(b.getKey()) : Long.compare(b.getValue(), a.getValue()));
        System.out.println("ranked " + ranked);
    }
}
