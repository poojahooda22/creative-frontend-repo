import java.util.*;

abstract class Animal {
    protected String name;
    static int count = 0;
    Animal(String name) { this.name = name; count++; }
    abstract String sound();
    String describe() { return name + " says " + sound(); }
    int legs() { return 4; }
    public String toString() { return "Animal[" + name + "]"; }
}

class Dog extends Animal {
    Dog(String n) { super(n); }
    String sound() { return "woof"; }
    @Override String describe() { return "Dog " + super.describe(); }
    void fetch() { System.out.println(name + " fetches"); }
}

class Puppy extends Dog {
    Puppy(String n) { super(n + " jr"); }
    @Override String sound() { return "yip"; }
    @Override public String toString() { return "Puppy:" + super.toString(); }
}

class Bird extends Animal {
    Bird(String n) { super(n); }
    String sound() { return "tweet"; }
    @Override int legs() { return 2; }
}

class Money {
    final int cents;
    Money(int c) { cents = c; }
    @Override public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Money)) return false;
        return ((Money) o).cents == cents;
    }
    @Override public int hashCode() { return cents * 31 + 7; }
    @Override public String toString() { return "$" + cents / 100 + "." + (cents % 100 < 10 ? "0" : "") + cents % 100; }
}

class A { String who() { return "A"; } String call() { return who(); } static String st() { return "A.st"; } String field = "A.field"; }
class B extends A { @Override String who() { return "B"; } static String st() { return "B.st"; } String field = "B.field"; }

public class Main {
    public static void main(String[] args) {
        Animal[] zoo = {new Dog("rex"), new Puppy("rex"), new Bird("tweety")};
        for (Animal a : zoo) System.out.println(a.describe() + " legs=" + a.legs() + " " + a);
        List<Animal> list = new ArrayList<>();
        for (Animal a : zoo) list.add(a);
        int legs = 0;
        for (Animal a : list) legs += a.legs();
        System.out.println("legs " + legs + " count " + Animal.count);
        for (Animal a : list) {
            if (a instanceof Puppy) System.out.println("puppy " + a.name);
            else if (a instanceof Dog) { ((Dog) a).fetch(); }
            else System.out.println("not a dog " + (a instanceof Bird));
        }
        Animal an = new Puppy("max");
        Dog dg = (Dog) an;
        System.out.println(dg.sound() + " " + (an instanceof Animal) + " " + (an instanceof Dog) + " " + (an instanceof Bird));
        try {
            Bird bad = (Bird) an;
            System.out.println("no " + bad);
        } catch (ClassCastException e) {
            System.out.println("cce");
        }
        Object o = "str";
        System.out.println((o instanceof String) + " " + (o instanceof Object) + " " + (o instanceof Integer));
        Object n = null;
        System.out.println("null instanceof " + (n instanceof Object));
        Money m1 = new Money(1250), m2 = new Money(1250), m3 = new Money(305);
        System.out.println(m1 + " " + m3 + " " + m1.equals(m2) + " " + m1.equals(m3) + " " + (m1 == m2) + " " + m1.equals(null) + " " + m1.equals("x"));
        System.out.println(m1.hashCode() == m2.hashCode());
        Set<Money> set = new HashSet<>();
        set.add(m1); set.add(m2); set.add(m3);
        System.out.println("set " + set.size() + " " + set.contains(new Money(305)));
        Map<Money, String> map = new HashMap<>();
        map.put(m1, "a"); map.put(m2, "b");
        System.out.println("map " + map.size() + " " + map.get(new Money(1250)));
        A ab = new B();
        System.out.println(ab.who() + " " + ab.call() + " " + ab.field + " " + ((B) ab).field + " " + A.st() + " " + B.st());
        Object[] mix = {new Dog("d"), new Money(5), "s", 4};
        for (Object x : mix) System.out.println("mix " + x);
    }
}
