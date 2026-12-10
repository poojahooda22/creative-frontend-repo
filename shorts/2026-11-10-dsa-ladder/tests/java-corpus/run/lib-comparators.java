import java.util.*;

class Person {
    String name;
    int age;
    int score;

    Person(String name, int age, int score) {
        this.name = name;
        this.age = age;
        this.score = score;
    }

    String getName() {
        return name;
    }

    int getAge() {
        return age;
    }

    int getScore() {
        return score;
    }

    public String toString() {
        return name + "/" + age + "/" + score;
    }
}

class ByScoreThenName implements Comparator<Person> {
    public int compare(Person a, Person b) {
        if (a.score != b.score) return Integer.compare(b.score, a.score);
        return a.name.compareTo(b.name);
    }
}

public class Main {
    static List<Person> people() {
        List<Person> l = new ArrayList<>();
        l.add(new Person("Cara", 30, 88));
        l.add(new Person("Abe", 25, 92));
        l.add(new Person("Bob", 30, 88));
        l.add(new Person("Dee", 25, 70));
        l.add(new Person("Eve", 41, 92));
        return l;
    }

    public static void main(String[] args) {
        List<Person> p = people();
        p.sort(Comparator.comparing(Person::getName));
        System.out.println("comparing-name " + p);
        p.sort(Comparator.comparingInt(Person::getAge));
        System.out.println("comparingInt-age-stable " + p);
        p.sort(Comparator.comparingInt(Person::getAge).thenComparing(Person::getName));
        System.out.println("age-then-name " + p);
        p.sort(Comparator.comparingInt(Person::getAge).thenComparingInt(Person::getScore));
        System.out.println("age-then-score " + p);
        p.sort(Comparator.comparingInt(Person::getScore).reversed());
        System.out.println("score-reversed-stable " + p);
        p.sort(Comparator.comparingInt(Person::getScore).reversed().thenComparing(Person::getName, Comparator.reverseOrder()));
        System.out.println("score-desc-name-desc " + p);
        p.sort(new ByScoreThenName());
        System.out.println("class-comparator " + p);
        p.sort(new ByScoreThenName().reversed());
        System.out.println("class-comparator-reversed " + p);
        p.sort((x, y) -> x.age != y.age ? y.age - x.age : x.name.compareTo(y.name));
        System.out.println("lambda " + p);
        p.sort(Comparator.comparing(x -> x.name.length() * 100 - x.age));
        System.out.println("comparing-lambda-key " + p);
        p.sort(Comparator.comparing(Person::getName, String.CASE_INSENSITIVE_ORDER).reversed());
        System.out.println("name-reversed " + p);
        List<Integer> nums = new ArrayList<>(List.of(5, 2, 8, 1));
        nums.sort(Comparator.naturalOrder());
        System.out.println("naturalOrder " + nums);
        nums.sort(Comparator.reverseOrder());
        System.out.println("reverseOrder " + nums);
        nums.sort(Comparator.<Integer>naturalOrder().reversed());
        System.out.println("naturalOrder-reversed " + nums);
        Comparator<String> byLen = (a, b) -> a.length() - b.length();
        List<String> w = new ArrayList<>(List.of("ccc", "a", "bb", "dd", "e"));
        w.sort(byLen);
        System.out.println("by-length " + w);
        w.sort(byLen.reversed());
        System.out.println("by-length-reversed " + w);
        w.sort(byLen.thenComparing(Comparator.reverseOrder()));
        System.out.println("by-length-then-reverse " + w);
        w.sort(Comparator.comparing(String::length).thenComparing(Comparator.naturalOrder()));
        System.out.println("comparing-length-then-natural " + w);
        System.out.println("compare-values " + byLen.compare("a", "bbb") + " " + Comparator.<Integer>naturalOrder().compare(3, 3) + " " + Comparator.<Integer>reverseOrder().compare(1, 2) + " " + new ByScoreThenName().compare(p.get(0), p.get(0)));
        int[][] iv = {{3, 5}, {1, 9}, {3, 2}, {1, 4}};
        Arrays.sort(iv, (a, b) -> a[0] == b[0] ? a[1] - b[1] : a[0] - b[0]);
        System.out.println("intervals " + Arrays.deepToString(iv));
        Arrays.sort(iv, Comparator.comparingInt((int[] a) -> a[1]).reversed());
        System.out.println("intervals-by-end-desc " + Arrays.deepToString(iv));
        Arrays.sort(iv, Comparator.comparingInt((int[] a) -> a[0]).thenComparingInt(a -> -a[1]));
        System.out.println("intervals-two-key " + Arrays.deepToString(iv));
        String[] arr = {"b", "A", "c", "B", "a"};
        Arrays.sort(arr, String.CASE_INSENSITIVE_ORDER);
        System.out.println("case-insensitive-stable " + Arrays.toString(arr));
        Arrays.sort(arr, Comparator.comparing((String x) -> x.toLowerCase()).thenComparing(Comparator.naturalOrder()));
        System.out.println("lower-then-natural " + Arrays.toString(arr));
        PriorityQueue<Person> pq = new PriorityQueue<>(new ByScoreThenName());
        pq.addAll(people());
        StringBuilder sb = new StringBuilder();
        while (!pq.isEmpty()) sb.append(pq.poll().name).append(' ');
        System.out.println("pq-order " + sb.toString().trim());
        TreeSet<Person> ts = new TreeSet<>(Comparator.comparingInt(Person::getAge).thenComparing(Person::getName));
        ts.addAll(people());
        System.out.println("treeset " + ts);
        Person youngest = Collections.min(people(), Comparator.comparingInt(Person::getAge));
        Person top = Collections.max(people(), Comparator.comparingInt(Person::getScore));
        System.out.println("min/max " + youngest + " " + top);
    }
}
