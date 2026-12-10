public class Main {
    static class Counter {
        int n;
        void bump() { n++; }
    }

    public static void main(String[] args) {
        Counter[] counters = new Counter[2];
        counters[0] = new Counter();
        counters[0].bump();
        System.out.println(counters[0].n);
        counters[1].bump();
        System.out.println("unreachable");
    }
}
