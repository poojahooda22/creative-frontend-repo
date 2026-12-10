import java.util.*;

public class Main {
    static String tag(String s) { System.out.println("call " + s); return s; }
    static int num() { return 7; }
    public static void main(String[] args) {
        System.out.println(1 + 2 + "a" + 1 + 2);
        System.out.println("a" + 1 + 2);
        System.out.println("a" + (1 + 2));
        System.out.println(1 + 2 + "");
        System.out.println("" + 1 + 2);
        System.out.println('a' + 'b');
        System.out.println('a' + 'b' + "");
        System.out.println("" + 'a' + 'b');
        System.out.println('a' + 1 + "x");
        System.out.println("x" + 'a' + 1);
        System.out.println("x" + (char) ('a' + 1));
        System.out.println("d " + 1.0 + " " + 2.5 + " " + 1e3 + " " + 100.0 / 4);
        System.out.println("l " + 5L + " " + (5L + 1) + " " + Long.MAX_VALUE);
        System.out.println("b " + true + " " + false + " " + (1 < 2) + " " + !true);
        String n = null;
        System.out.println("null " + n + " " + null);
        System.out.println(n + "x" + n);
        Integer boxedNull = null;
        System.out.println("boxed " + boxedNull);
        Object o = null;
        System.out.println("obj " + o);
        String s = "a";
        s += 1;
        s += 2;
        s += 'c';
        s += 1.5;
        s += true;
        s += null;
        System.out.println(s);
        s = "x";
        s += 1 + 2;
        System.out.println(s);
        s = "x";
        s = s + 1 + 2;
        System.out.println(s);
        s = 1 + 2 + s;
        System.out.println(s);
        String loop = "";
        for (int i = 0; i < 5; i++) loop += i;
        System.out.println("loop " + loop);
        loop = "";
        for (int i = 0; i < 5; i++) loop = i + loop;
        System.out.println("loop-rev " + loop);
        loop = "";
        for (char c = 'a'; c < 'f'; c++) loop += c + 1;
        System.out.println("loop-char " + loop);
        loop = "";
        for (char c = 'a'; c < 'f'; c++) loop += (char) (c + 1);
        System.out.println("loop-char2 " + loop);
        int x = 5;
        System.out.println("tern " + (x > 3 ? "big" : "small") + " " + (x > 3 ? 1 : 0));
        System.out.println("m " + num() + num() + " " + (num() + num()));
        System.out.println(tag("a") + tag("b") + tag("c"));
        System.out.println("order " + x + (x = 9) + x);
        System.out.println("neg " + -x + " " + - -x + " " + (-x));
        System.out.println("inc " + x++ + x++ + " " + x);
        System.out.println("minus " + 5 + -3);
        System.out.println("arr " + new int[0].length + " " + "abc".length());
        List<Integer> list = new ArrayList<>();
        list.add(1); list.add(2);
        System.out.println("list " + list + " " + list.size() + list);
        System.out.println("chars " + 'a' + 'b' + ('a' + 'b'));
        System.out.println("esc " + "tab\there" + " q\"uote" + " back\\slash" + " nl\\n");
        char[] cs = {'h', 'i'};
        System.out.println("chararr " + String.valueOf(cs) + cs.length);
        System.out.println("concat " + "ab".concat("cd") + " " + "x".repeat(3) + "|" + "".repeat(2) + "|");
        System.out.println("0.1f " + 0.1 + 0.2 + " " + (0.1 + 0.2));
        System.out.println(1 + 'a' + "b" + 'c' + 1);
        System.out.println((Object) "obj" + "" + 1);
        System.out.println("hex " + Integer.toHexString(255) + " " + 0x1F + " " + 010);
    }
}
