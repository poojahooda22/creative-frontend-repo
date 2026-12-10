import java.util.*;
import java.util.function.*;

class Person {
    String name; int age;
    Person(String name, int age) { this.name = name; this.age = age; }
    Person(String name) { this(name, 18); }
    String getName() { return name; }
    int getAge() { return age; }
    boolean isAdult() { return age >= 18; }
    static int byAge(Person a, Person b) { return Integer.compare(a.age, b.age); }
    int compareName(Person o) { return name.compareTo(o.name); }
    public String toString() { return name + ":" + age; }
}

class Greeter {
    String prefix;
    Greeter(String p) { prefix = p; }
    String greet(String n) { return prefix + n; }
}

public class Main {
    static int twice(int x) { return x * 2; }
    static boolean isEven(int x) { return x % 2 == 0; }
    static String shout(String s) { return s.toUpperCase() + "!"; }
    static void show(Object o) { System.out.print("<" + o + ">"); }

    public static void main(String[] args) {
        Function<Integer, Integer> f = Main::twice;
        IntBinaryOperator mx = Math::max;
        Predicate<Integer> ev = Main::isEven;
        UnaryOperator<String> sh = Main::shout;
        System.out.println(f.apply(21) + " " + mx.applyAsInt(3, 9) + " " + ev.test(4) + " " + ev.test(5) + " " + sh.apply("hey"));
        Function<String, Integer> len = String::length;
        Function<String, String> trim = String::trim;
        BiFunction<String, String, Boolean> sw = String::startsWith;
        Function<Integer, String> ts = String::valueOf;
        Function<String, Integer> parse = Integer::parseInt;
        BinaryOperator<Integer> sum = Integer::sum;
        Supplier<String> sup = "fixed"::toString;
        System.out.println(len.apply("hello") + " [" + trim.apply("  x ") + "] " + sw.apply("hello", "he") + " " + ts.apply(77) + " " + (parse.apply("12") + 1) + " " + sum.apply(2, 3) + " " + sup.get());
        Greeter g = new Greeter("Hi ");
        Function<String, String> bound = g::greet;
        g.prefix = "Yo ";
        System.out.println(bound.apply("Al"));
        BiFunction<Greeter, String, String> unbound = Greeter::greet;
        System.out.println(unbound.apply(new Greeter("Hey "), "Bo"));
        Function<String, Person> mk = Person::new;
        BiFunction<String, Integer, Person> mk2 = Person::new;
        Supplier<List<String>> mkList = ArrayList::new;
        Function<Integer, int[]> mkArr = int[]::new;
        List<String> made = mkList.get();
        made.add("z");
        System.out.println(mk.apply("Cy") + " " + mk2.apply("Di", 9) + " " + made + " " + mkArr.apply(4).length);
        List<Person> people = new ArrayList<>(Arrays.asList(new Person("Zed", 30), new Person("Amy", 12), new Person("Bob", 30), new Person("Cat", 5)));
        people.sort(Person::byAge);
        System.out.println("byAge " + people);
        people.sort(Person::compareName);
        System.out.println("byName " + people);
        people.sort(Comparator.comparing(Person::getAge).thenComparing(Person::getName));
        System.out.println("comparing " + people);
        people.sort(Comparator.comparingInt(Person::getAge).reversed());
        System.out.println("reversed " + people.get(0).age + " " + people.get(people.size() - 1));
        people.removeIf(p -> !p.isAdult());
        System.out.println("adults " + people);
        List<String> words = new ArrayList<>(Arrays.asList("bb", "a", "ccc"));
        words.sort(Comparator.comparing(String::length));
        System.out.println(words);
        words.sort(String::compareTo);
        System.out.println(words);
        words.sort(Collections.reverseOrder());
        System.out.println(words);
        words.forEach(Main::show);
        System.out.println();
        words.forEach(System.out::print);
        System.out.println();
        new TreeSet<>(Arrays.asList(3, 1, 2)).forEach(System.out::println);
        Map<String, List<Integer>> groups = new TreeMap<>();
        for (int i = 1; i <= 6; i++) groups.computeIfAbsent(i % 2 == 0 ? "even" : "odd", k -> new ArrayList<>()).add(i);
        System.out.println(groups);
        Map<Integer, List<String>> byLen = new TreeMap<>();
        for (String w : new String[]{"to", "be", "or", "not", "bee"}) byLen.computeIfAbsent(w.length(), ArrayList::new).add(w);
        System.out.println(byLen);
        Map<Character, Integer> freq = new TreeMap<>();
        for (char c : "mississippi".toCharArray()) freq.merge(c, 1, Integer::sum);
        System.out.println(freq);
    }
}
