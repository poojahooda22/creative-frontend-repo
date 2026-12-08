public class Main {
    static String day(int d) {
        String r = "";
        switch (d) {
            case 1, 7 -> r = "weekend";
            case 2, 3, 4, 5, 6 -> {
                r = "weekday";
                if (d == 6) r += "-fri";
            }
            default -> r = "invalid";
        }
        return r;
    }

    static int sizeOf(String s) {
        int out = 0;
        switch (s) {
            case "S", "small" -> out = 1;
            case "M" -> { out = 2; out *= 10; }
            case "L", "XL" -> out = 3;
            default -> out = -1;
        }
        return out;
    }

    static int expr(int v) {
        int x = switch (v) { case 1 -> 10; case 2, 3 -> 20; default -> 0; };
        return x;
    }

    static String exprStr(String s) {
        String r = switch (s) { case "a" -> "first"; case "b", "c" -> "later"; default -> "none"; };
        return r;
    }

    static int exprChar(char c) {
        int r = switch (c) { case 'x' -> 1; case 'y', 'z' -> 2; default -> 9; };
        return r;
    }

    public static void main(String[] args) {
        for (int d = 0; d <= 8; d++) System.out.println("day " + d + " " + day(d));
        for (String s : new String[]{"S", "small", "M", "L", "XL", "XXL"}) System.out.println("size " + s + " " + sizeOf(s));
        for (int v = 0; v < 5; v++) System.out.println("expr " + v + " " + expr(v));
        System.out.println("exprStr " + exprStr("a") + " " + exprStr("c") + " " + exprStr("zz"));
        System.out.println("exprChar " + exprChar('x') + exprChar('z') + exprChar('q'));
        int count = 0;
        for (int i = 0; i < 6; i++) {
            switch (i % 3) {
                case 0 -> count += 1;
                case 1 -> count += 10;
                default -> { count += 100; }
            }
        }
        System.out.println("count " + count);
        int hits = 0;
        for (int i = 0; i < 4; i++) {
            switch (i) {
                case 0 -> { continue; }
                case 3 -> { break; }
                default -> hits++;
            }
            hits += 10;
        }
        System.out.println("hits " + hits);
        int a = 2;
        int y = switch (a) { case 1 -> 100; case 2 -> a * 7; default -> -1; } + 1;
        System.out.println("y " + y);
        long big = switch (a) { case 2 -> 5; default -> 6; };
        System.out.println("big " + big);
        double dd = switch (a) { case 2 -> 1; default -> 2; };
        System.out.println("dd " + dd);
        int noFall = 0;
        switch (a) { case 1 -> noFall += 1; case 2 -> noFall += 2; case 3 -> noFall += 4; default -> noFall += 8; }
        System.out.println("noFall " + noFall);
        switch (99) { case 1 -> System.out.println("no"); }
        System.out.println("end");
    }
}
