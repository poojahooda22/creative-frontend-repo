import java.util.*;

class Pair<A, B> {
    final A first; final B second;
    Pair(A a, B b) { first = a; second = b; }
    A getFirst() { return first; }
    B getSecond() { return second; }
    Pair<B, A> swap() { return new Pair<>(second, first); }
    public String toString() { return "(" + first + ", " + second + ")"; }
}

class Box<T> {
    private T value;
    Box(T v) { value = v; }
    T get() { return value; }
    void set(T v) { value = v; }
    boolean isEmpty() { return value == null; }
}

class Stack2<T> {
    private final List<T> items = new ArrayList<>();
    void push(T t) { items.add(t); }
    T pop() {
        if (items.isEmpty()) throw new RuntimeException("empty stack");
        return items.remove(items.size() - 1);
    }
    T peek() { return items.get(items.size() - 1); }
    int size() { return items.size(); }
    boolean isEmpty() { return items.isEmpty(); }
}

class Cell<T extends Comparable<T>> {
    T v;
    Cell(T v) { this.v = v; }
    boolean bigger(Cell<T> o) { return v.compareTo(o.v) > 0; }
}

public class Main {
    static <T extends Comparable<T>> T maxOf(T a, T b) { return a.compareTo(b) >= 0 ? a : b; }
    static <T extends Comparable<T>> T maxOfList(List<T> xs) {
        T best = xs.get(0);
        for (T x : xs) if (x.compareTo(best) > 0) best = x;
        return best;
    }
    static <T> void swap(T[] arr, int i, int j) { T t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
    static <T> List<T> twice(T x) { List<T> r = new ArrayList<>(); r.add(x); r.add(x); return r; }
    static <K, V> Pair<K, V> pair(K k, V v) { return new Pair<>(k, v); }
    static <T> int countIf(List<T> xs, java.util.function.Predicate<T> p) { int c = 0; for (T x : xs) if (p.test(x)) c++; return c; }
    static <T> String joinAll(List<T> xs) { StringBuilder sb = new StringBuilder(); for (T x : xs) sb.append(x).append('|'); return sb.toString(); }

    public static void main(String[] args) {
        Pair<String, Integer> p = new Pair<>("age", 30);
        System.out.println(p + " " + p.swap() + " " + p.getFirst().length() + " " + (p.getSecond() + 1));
        Pair<Integer, Integer> pi = new Pair<>(7, 8);
        int sum = pi.first + pi.second;
        System.out.println("sum " + sum + " " + pi.swap().first);
        Box<Integer> b = new Box<>(5);
        b.set(b.get() * 2);
        System.out.println("box " + b.get() + " " + b.isEmpty() + " " + new Box<String>(null).isEmpty());
        Box<double[]> arrBox = new Box<>(new double[]{1.5, 2});
        System.out.println("arrbox " + arrBox.get().length + " " + arrBox.get()[0]);
        Stack2<String> st = new Stack2<>();
        st.push("a"); st.push("b"); st.push("c");
        System.out.println(st.pop() + st.peek() + st.size());
        Stack2<Integer> is = new Stack2<>();
        for (int i = 0; i < 5; i++) is.push(i * i);
        int total = 0;
        while (!is.isEmpty()) total += is.pop();
        System.out.println("total " + total);
        try { is.pop(); } catch (RuntimeException e) { System.out.println("caught " + e.getMessage()); }
        System.out.println(maxOf(3, 9) + " " + maxOf("pear", "apple") + " " + maxOf(2.5, -1.0) + " " + maxOf('a', 'z') + " " + maxOf(5L, 5L));
        System.out.println(maxOfList(Arrays.asList(4, 8, 1)) + " " + maxOfList(Arrays.asList("b", "zz", "a")));
        Integer[] arr = {1, 2, 3};
        swap(arr, 0, 2);
        String[] sarr = {"x", "y"};
        swap(sarr, 0, 1);
        System.out.println(Arrays.toString(arr) + " " + Arrays.toString(sarr));
        System.out.println(twice("hi") + " " + twice(42) + " " + twice(1.5) + " " + twice('c'));
        Pair<String, List<Integer>> nested = pair("k", twice(3));
        System.out.println(nested + " " + nested.getSecond().get(1));
        System.out.println(new Cell<>(5).bigger(new Cell<>(3)) + " " + new Cell<>("a").bigger(new Cell<>("b")));
        System.out.println(countIf(Arrays.asList(1, 2, 3, 4, 5, 6), x -> x % 2 == 0) + " " + countIf(Arrays.asList("aa", "b", "cc"), s -> s.length() == 2));
        System.out.println(joinAll(Arrays.asList(1, 2, 3)) + joinAll(Arrays.asList("x", "y")) + joinAll(new ArrayList<Double>()));
        Map<String, Pair<Integer, Integer>> m = new TreeMap<>();
        m.put("r", new Pair<>(1, 2));
        m.put("a", pair(3, 4));
        for (Map.Entry<String, Pair<Integer, Integer>> e : m.entrySet()) System.out.println(e.getKey() + "=" + e.getValue());
        List<Pair<String, Integer>> ps = new ArrayList<>();
        ps.add(new Pair<>("b", 2)); ps.add(new Pair<>("a", 2)); ps.add(new Pair<>("c", 1));
        ps.sort((x, y) -> x.second.intValue() != y.second.intValue() ? x.second - y.second : x.first.compareTo(y.first));
        System.out.println(ps);
        Box<Box<Integer>> bb = new Box<>(new Box<>(1));
        bb.get().set(bb.get().get() + 1);
        System.out.println("bb " + bb.get().get());
    }
}
