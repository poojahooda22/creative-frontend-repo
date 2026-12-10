import java.util.*;

public class Main {
    public static void main(String[] args) {
        List<Integer> list = new ArrayList<>();
        System.out.println("add " + list.add(10) + " " + list.add(20) + " " + list.add(30) + " " + list);
        list.add(1, 15);
        list.add(0, 5);
        list.add(list.size(), 99);
        System.out.println("add-index " + list);
        System.out.println("addAll " + list.addAll(List.of(1, 2)) + " " + list.addAll(new ArrayList<Integer>()) + " " + list);
        System.out.println("addAll-index " + list.addAll(1, List.of(-1, -2)) + " " + list);
        System.out.println("get " + list.get(0) + " " + list.get(list.size() - 1));
        System.out.println("set " + list.set(0, 100) + " " + list.set(1, -1) + " " + list);
        System.out.println("size " + list.size() + " isEmpty " + list.isEmpty() + " " + new ArrayList<String>().isEmpty());
        System.out.println("contains " + list.contains(100) + " " + list.contains(7) + " " + list.contains(null));
        System.out.println("indexOf " + list.indexOf(1) + " " + list.indexOf(12345) + " " + list.lastIndexOf(2) + " " + list.lastIndexOf(100));
        List<Integer> dup = new ArrayList<>(List.of(1, 2, 1, 2, 1));
        System.out.println("dup-index " + dup.indexOf(1) + " " + dup.lastIndexOf(1) + " " + dup.indexOf(2) + " " + dup.lastIndexOf(2));
        List<Integer> copy = new ArrayList<>(dup);
        copy.add(3);
        System.out.println("copy-ctor " + dup + " " + copy);
        System.out.println("equals " + dup.equals(List.of(1, 2, 1, 2, 1)) + " " + dup.equals(copy) + " " + dup.equals(new LinkedList<>(dup)) + " " + dup.equals(null) + " " + new ArrayList<Integer>().equals(new ArrayList<String>()));
        System.out.println("hashCode " + dup.hashCode() + " " + new ArrayList<Integer>().hashCode() + " " + List.of("a", "b").hashCode() + " " + Arrays.asList(1, null).hashCode());
        List<List<Integer>> nested = new ArrayList<>();
        for (int i = 0; i < 3; i++) {
            nested.add(new ArrayList<>());
            for (int j = 0; j <= i; j++) nested.get(i).add(i * j);
        }
        System.out.println("nested " + nested + " " + nested.get(2).get(2) + " " + nested.hashCode());
        List<String> withNull = new ArrayList<>();
        withNull.add("a");
        withNull.add(null);
        withNull.add("c");
        System.out.println("null-elem " + withNull + " " + withNull.size() + " " + withNull.contains(null) + " " + withNull.indexOf(null) + " " + withNull.get(1));
        System.out.println("set-null " + withNull.set(0, null) + " " + withNull);
        list.clear();
        System.out.println("clear " + list + " " + list.size() + " " + list.isEmpty());
        List<Character> chars = new ArrayList<>();
        for (char c : "hey".toCharArray()) chars.add(c);
        System.out.println("chars " + chars + " " + chars.contains('e') + " " + chars.indexOf('y'));
        List<String> strs = new ArrayList<>(List.of("b", "a"));
        System.out.println("str-contains " + strs.contains("a") + " " + strs.contains(new String("a")) + " " + strs.indexOf("a"));
        try {
            list.get(0);
        } catch (IndexOutOfBoundsException e) {
            System.out.println("get-empty " + e.getMessage());
        }
        try {
            new ArrayList<>(List.of(1, 2)).add(5, 1);
        } catch (IndexOutOfBoundsException e) {
            System.out.println("add-oob " + e.getMessage());
        }
        try {
            new ArrayList<>(List.of(1, 2)).set(2, 1);
        } catch (IndexOutOfBoundsException e) {
            System.out.println("set-oob " + e.getMessage());
        }
        System.out.println("toString-empty " + new ArrayList<Integer>() + " " + new ArrayList<>(List.of(List.of())));
    }
}
