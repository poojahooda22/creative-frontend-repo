import java.util.*;
import java.util.function.*;

interface IntFn { int ap(int x); }

public class Main {
    int field = 10;
    static int sfield = 1;

    Supplier<Integer> readsField() { return () -> field * 2; }
    Runnable writesField() { return () -> field++; }

    static Function<Integer, Function<Integer, Integer>> adder() { return a -> b -> a + b; }
    static Supplier<Supplier<String>> nested() { return () -> () -> "deep"; }
    static IntBinaryOperator pick(boolean max) { return max ? (a, b) -> a > b ? a : b : (a, b) -> a < b ? a : b; }
    static Function<Integer, Integer> compose(Function<Integer, Integer> f, Function<Integer, Integer> g) { return x -> g.apply(f.apply(x)); }

    public static void main(String[] args) {
        Function<Integer, Integer> sq = x -> x * x;
        BiFunction<Integer, Integer, Integer> add = (a, b) -> a + b;
        Supplier<String> hi = () -> "hi";
        Predicate<String> empty = s -> s.isEmpty();
        UnaryOperator<String> up = s -> s.toUpperCase();
        BinaryOperator<Integer> mx = (a, b) -> a >= b ? a : b;
        Consumer<String> printer = s -> System.out.println("consumed " + s);
        BiConsumer<String, Integer> bc = (s, n) -> System.out.println("bi " + s + n);
        Runnable r = () -> System.out.println("ran");
        System.out.println(sq.apply(7) + " " + add.apply(2, 3) + " " + hi.get() + " " + empty.test("") + " " + empty.test("x") + " " + up.apply("abc") + " " + mx.apply(4, 9));
        printer.accept("p"); bc.accept("k", 5); r.run();
        Function<Integer, Integer> block = x -> {
            int acc = 0;
            for (int i = 1; i <= x; i++) acc += i;
            return acc;
        };
        System.out.println("block " + block.apply(10) + " " + block.apply(0));
        int base = 100;
        Function<Integer, Integer> cap = x -> x + base;
        System.out.println("cap " + cap.apply(1));
        int[] counter = {0};
        Runnable inc = () -> counter[0]++;
        inc.run(); inc.run(); inc.run();
        System.out.println("counter " + counter[0]);
        Main m = new Main();
        Supplier<Integer> rd = m.readsField();
        Runnable wr = m.writesField();
        wr.run(); wr.run();
        System.out.println("field " + rd.get() + " " + m.field);
        sfield = 5;
        Supplier<Integer> sf = () -> sfield * 3;
        sfield = 6;
        System.out.println("static " + sf.get());
        System.out.println("curry " + adder().apply(3).apply(4) + " " + nested().get().get());
        System.out.println("pick " + pick(true).applyAsInt(3, 8) + " " + pick(false).applyAsInt(3, 8));
        System.out.println("compose " + compose(sq, x -> x + 1).apply(5) + " " + compose(x -> x + 1, sq).apply(5));
        Function<Integer, Integer> chain = sq.andThen(x -> x - 1).compose(x -> x * 2);
        System.out.println("chain " + chain.apply(3));
        Predicate<Integer> even = x -> x % 2 == 0, pos = x -> x > 0;
        System.out.println("pred " + even.and(pos).test(4) + " " + even.and(pos).test(-4) + " " + even.or(pos).test(-3) + " " + even.negate().test(3));
        IntFn[] fs = new IntFn[3];
        for (int i = 0; i < 3; i++) { final int k = i; fs[i] = x -> x * 10 + k; }
        System.out.println("array " + fs[0].ap(1) + " " + fs[1].ap(1) + " " + fs[2].ap(1));
        List<Supplier<Integer>> sups = new ArrayList<>();
        for (int i = 0; i < 3; i++) { int c = i * i; sups.add(() -> c); }
        int ssum = 0;
        for (Supplier<Integer> s : sups) ssum += s.get();
        System.out.println("list " + ssum);
        Map<String, BinaryOperator<Integer>> ops = new LinkedHashMap<>();
        ops.put("+", (a, b) -> a + b); ops.put("-", (a, b) -> a - b); ops.put("*", (a, b) -> a * b); ops.put("/", (a, b) -> a / b);
        for (String k : ops.keySet()) System.out.println("op " + k + " " + ops.get(k).apply(12, 4));
        List<Integer> nums = new ArrayList<>(Arrays.asList(5, 3, 8, 1));
        nums.sort((a, b) -> b - a);
        nums.forEach(n -> System.out.print(n + ";"));
        System.out.println();
        nums.removeIf(n -> n > 4);
        System.out.println("removeIf " + nums);
        nums.replaceAll(n -> n * 100);
        System.out.println("replaceAll " + nums);
        Map<String, Integer> counts = new TreeMap<>();
        for (String w : "a b a c b a".split(" ")) counts.merge(w, 1, (x, y) -> x + y);
        System.out.println("merge " + counts);
        counts.forEach((k, v) -> System.out.print(k + v + " "));
        System.out.println();
        IntBinaryOperator gcd = new IntBinaryOperator() { public int applyAsInt(int a, int b) { return b == 0 ? a : this.applyAsInt(b, a % b); } };
        System.out.println("gcd " + gcd.applyAsInt(84, 36));
        Supplier<Integer> lazy = () -> { System.out.println("evaluating"); return 1; };
        System.out.println("before");
        System.out.println(lazy.get() + lazy.get());
        Function<Integer, Integer> fact = new Function<Integer, Integer>() { public Integer apply(Integer n) { return n <= 1 ? 1 : n * this.apply(n - 1); } };
        System.out.println("fact " + fact.apply(10));
        BiFunction<Integer, Integer, Integer> bf = (a, b) -> a * b;
        System.out.println("andThen " + bf.andThen(x -> x + 1).apply(3, 4));
        Supplier<int[]> mk = () -> new int[]{1, 2, 3};
        System.out.println("arr " + mk.get().length + " " + mk.get()[2]);
    }
}
