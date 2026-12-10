public class Main {
    static int x = 1;
    int y = 2;
    static String name = "static";

    int shadowInstance(int y) {
        int before = y;
        y = y + 10;
        this.y += 1;
        return before * 1000 + y * 10 + this.y;
    }

    static int shadowStatic() {
        int x = 100;
        x++;
        Main.x += 5;
        return x * 10 + Main.x;
    }

    void localOverField() {
        int y = 50;
        System.out.println("local " + y + " field " + this.y);
        {
            int inner = y + 1;
            System.out.println("block " + inner);
        }
        {
            int inner = y + 2;
            System.out.println("sibling block " + inner);
        }
    }

    Main(int y) { this.y = y; }
    Main(int a, int y) { this(a + y); y = 0; }

    static void params(int x, String name) {
        x *= 2;
        name = name + "!";
        System.out.println("params " + x + " " + name + " | " + Main.x + " " + Main.name);
    }

    static int sibling() {
        int total = 0;
        for (int i = 0; i < 3; i++) { int t = i * 2; total += t; }
        for (int i = 10; i < 12; i++) { int t = i; total += t; }
        { int t = 1000; total += t; }
        int t = 5;
        return total + t;
    }

    static void finals() {
        final int a = 3;
        final int[] arr = {1, 2};
        arr[0] = 9;
        final String s;
        if (a > 2) s = "big"; else s = "small";
        System.out.println("finals " + a + " " + arr[0] + " " + s);
        int k = a;
        k++;
        System.out.println("copy " + k + " " + a);
    }

    static void lambdaCapture() {
        int base = 10;
        java.util.function.IntUnaryOperator f = v -> v + base;
        int x = 7;
        System.out.println("capture " + f.applyAsInt(x) + " " + Main.x);
    }

    static int counter = 0;
    static int bump() { int counter = 5; counter++; Main.counter++; return counter; }

    static class Inner {
        int y = 77;
        int x = 88;
        int both(int y) { return y * 10000 + this.y * 100 + x; }
    }

    static void sameNameDifferentTypes() {
        int v = 1;
        { String w = "a"; System.out.println("w " + w + v); }
        { double w = 2.5; System.out.println("w " + w + v); }
        { char w = 'c'; System.out.println("w " + w + v); }
    }

    static int swapNoEffect(int a, int b) { int t = a; a = b; b = t; return a * 10 + b; }

    public static void main(String[] args) {
        Main m = new Main(3);
        System.out.println(m.shadowInstance(7) + " " + m.y);
        System.out.println(shadowStatic() + " " + x);
        m.localOverField();
        params(21, "n");
        params(x, name);
        System.out.println(sibling());
        finals();
        lambdaCapture();
        System.out.println(bump() + " " + bump() + " " + counter);
        System.out.println(new Inner().both(3));
        sameNameDifferentTypes();
        int p = 1, q = 2;
        System.out.println(swapNoEffect(p, q) + " " + p + q);
        System.out.println(new Main(4, 5).y);
        int x = 9;
        System.out.println("main local x " + x + " static " + Main.x);
        for (int i = 0; i < 2; i++) { int x2 = x + i; System.out.println("loop " + x2); }
        String name = "local";
        System.out.println(name + " " + Main.name);
    }
}
