class Counter {
    static int created = 0;
    static final int LIMIT = 3;
    static final String NAME = "ctr";
    static int[] table = new int[3];
    static {
        System.out.println("Counter static block, created=" + created);
        table[0] = LIMIT * 2;
    }
    int id;
    int hits;
    String label;
    boolean flag;
    double ratio;
    char ch;
    long big;
    Counter() {
        created++;
        id = created;
        System.out.println("Counter ctor id=" + id + " hits=" + hits + " label=" + label + " flag=" + flag + " ratio=" + ratio + " ch=" + (int) ch + " big=" + big);
    }
    void hit() { hits++; }
    static int total() { return created; }
}

class Order {
    static String trace = "";
    static int a = log("static a");
    int x = log("instance x");
    static { log("static block"); }
    { log("instance block"); }
    static int b = log("static b");
    int y = log("instance y");
    Order() { log("ctor"); }
    static int log(String s) { trace += s + ";"; return trace.length(); }
}

class Base {
    static { System.out.println("Base static"); }
    { System.out.println("Base instance"); }
    Base() { System.out.println("Base ctor"); init(); }
    void init() { System.out.println("Base init"); }
}

class Derived extends Base {
    static { System.out.println("Derived static"); }
    int value = 42;
    { System.out.println("Derived instance, value=" + value); }
    Derived() { super(); System.out.println("Derived ctor, value=" + value); }
    @Override void init() { System.out.println("Derived init, value=" + value); }
}

public class Main {
    static int mainStatic = compute();
    static int compute() { System.out.println("Main static init"); return 5; }

    public static void main(String[] args) {
        System.out.println("main start, mainStatic=" + mainStatic);
        System.out.println("constants " + Counter.LIMIT + " " + Counter.NAME);
        System.out.println("before first use, created=" + Counter.created);
        Counter c1 = new Counter();
        Counter c2 = new Counter();
        c1.hit(); c1.hit(); c2.hit();
        System.out.println("hits " + c1.hits + " " + c2.hits + " total " + Counter.total() + " " + c1.created + " " + Counter.table[0]);
        Counter.created += 10;
        System.out.println("shared " + c1.created + " " + c2.created + " " + Counter.total());
        Counter c3 = new Counter();
        System.out.println("c3.id " + c3.id + " table len " + Counter.table.length);
        new Order();
        System.out.println(Order.trace);
        new Order();
        System.out.println(Order.trace.length());
        new Derived();
        new Derived();
    }
}
