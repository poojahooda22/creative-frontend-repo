import java.util.*;

public class Main {
    public static void main(String[] args) {
        List<Integer> of = List.of(10, 20, 30, 20);
        System.out.println("get " + of.get(0) + " " + of.get(3) + " size " + of.size() + " isEmpty " + of.isEmpty() + " " + List.of().isEmpty());
        System.out.println("contains " + of.contains(20) + " " + of.contains(99) + " indexOf " + of.indexOf(20) + " " + of.lastIndexOf(20) + " " + of.indexOf(99));
        System.out.println("toString " + of + " " + List.of("a") + " " + List.of());
        StringBuilder sb = new StringBuilder();
        for (int v : of) sb.append(v).append(',');
        System.out.println("iteration " + sb);
        System.out.println("equals " + of.equals(new ArrayList<>(of)) + " " + new ArrayList<>(of).equals(of) + " " + of.equals(List.of(10, 20, 30)) + " " + of.equals(Arrays.asList(10, 20, 30, 20)) + " " + of.hashCode() + " " + new ArrayList<>(of).hashCode());
        System.out.println("subList " + of.subList(1, 3) + " " + of.subList(0, 0));
        List<Integer> copy = new ArrayList<>(of);
        copy.add(40);
        copy.remove(0);
        System.out.println("copy-mutable " + copy + " " + of);
        System.out.println("stream-free-sum " + of.stream().mapToInt(Integer::intValue).sum());
        try {
            of.add(1);
        } catch (UnsupportedOperationException e) {
            System.out.println("of-add UnsupportedOperationException");
        }
        try {
            of.set(0, 1);
        } catch (UnsupportedOperationException e) {
            System.out.println("of-set UnsupportedOperationException");
        }
        try {
            of.remove(0);
        } catch (UnsupportedOperationException e) {
            System.out.println("of-remove UnsupportedOperationException");
        }
        try {
            of.get(4);
        } catch (IndexOutOfBoundsException e) {
            System.out.println("of-get-oob IndexOutOfBoundsException");
        }
        try {
            List.of(1, null);
        } catch (NullPointerException e) {
            System.out.println("of-null NullPointerException");
        }
        try {
            of.contains(null);
        } catch (NullPointerException e) {
            System.out.println("of-contains-null NullPointerException");
        }
        String[] backing = {"x", "y", "z"};
        List<String> view = Arrays.asList(backing);
        System.out.println("asList " + view + " " + view.get(1) + " " + view.size() + " " + view.contains("z") + " " + view.indexOf("y") + " " + view.indexOf("q"));
        System.out.println("asList-set " + view.set(1, "Y") + " " + view + " " + Arrays.toString(backing));
        backing[2] = "Z";
        System.out.println("asList-sees-array " + view);
        System.out.println("asList-equals " + view.equals(List.of("x", "Y", "Z")) + " " + view.equals(new ArrayList<>(view)) + " " + view.hashCode());
        try {
            view.add("w");
        } catch (UnsupportedOperationException e) {
            System.out.println("asList-add UnsupportedOperationException");
        }
        try {
            view.remove(0);
        } catch (UnsupportedOperationException e) {
            System.out.println("asList-remove UnsupportedOperationException");
        }
        List<Integer> nums = Arrays.asList(5, 3, 9);
        Collections.sort(nums);
        System.out.println("asList-sort " + nums);
        nums.set(0, 100);
        System.out.println("asList-set-ok " + nums + " " + nums.contains(100));
        List<Integer> withNull = Arrays.asList(1, null, 3);
        System.out.println("asList-null " + withNull + " " + withNull.contains(null) + " " + withNull.indexOf(null));
        int[] prim = {1, 2, 3};
        List<int[]> wrapped = Arrays.asList(prim);
        System.out.println("asList-int[] " + wrapped.size() + " " + wrapped.get(0).length);
        Integer[] boxed = {1, 2, 3};
        List<Integer> bl = Arrays.asList(boxed);
        System.out.println("asList-Integer[] " + bl.size());
        boxed[0] = 50;
        System.out.println("asList-boxed-write " + bl);
        Map<String, Integer> mo = Map.of("one", 1, "two", 2, "three", 3);
        System.out.println("Map.of " + mo.get("one") + " " + mo.get("two") + " " + mo.get("zzz") + " " + mo.containsKey("three") + " " + mo.size() + " " + mo.getOrDefault("q", -1) + " " + mo.containsValue(2));
        Set<String> so = Set.of("a", "b", "c");
        System.out.println("Set.of " + so.contains("a") + " " + so.contains("z") + " " + so.size());
        Set<Integer> sorted = new TreeSet<>(Set.of(5, 2, 9));
        System.out.println("Set.of-sorted " + sorted);
        List<Integer> fromMap = new ArrayList<>(mo.values());
        Collections.sort(fromMap);
        List<String> keys = new ArrayList<>(mo.keySet());
        Collections.sort(keys);
        System.out.println("Map.of-sorted " + fromMap + " " + keys);
        try {
            mo.put("four", 4);
        } catch (UnsupportedOperationException e) {
            System.out.println("Map.of-put UnsupportedOperationException");
        }
        try {
            so.add("d");
        } catch (UnsupportedOperationException e) {
            System.out.println("Set.of-add UnsupportedOperationException");
        }
        System.out.println("List.of-nested " + List.of(List.of(1), List.of(2, 3)) + " " + List.of(List.of(1), List.of(2, 3)).get(1).get(0));
        System.out.println("List.copyOf " + List.copyOf(copy) + " " + List.of(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12).size());
    }
}
