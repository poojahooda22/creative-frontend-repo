import java.util.*;

public class Main {
    static void change(String s) { s = s + "!"; s += "?"; }
    static String changeRet(String s) { return s.toUpperCase(); }
    static void change(StringBuilder sb) { sb.append("!"); sb = new StringBuilder("new"); sb.append("?"); }
    static void change(char[] cs) { cs[0] = 'X'; }

    public static void main(String[] args) {
        String a = "hello", b = "hel" + "lo", c = new String("hello"), d = "Hello";
        String e = "hel";
        String f = e + "lo";
        System.out.println("equals " + a.equals(b) + " " + a.equals(c) + " " + a.equals(d) + " " + a.equals(f) + " " + a.equals(null) + " " + a.equals((Object) "hello") + " " + "".equals(""));
        System.out.println("ignoreCase " + a.equalsIgnoreCase(d) + " " + a.equalsIgnoreCase("HELLO ") + " " + a.equalsIgnoreCase(null));
        System.out.println("compareTo " + "a".compareTo("b") + " " + "b".compareTo("a") + " " + "a".compareTo("a") + " " + "apple".compareTo("apricot") + " " + "ab".compareTo("abcd") + " " + "abcd".compareTo("ab") + " " + "".compareTo("a") + " " + "A".compareTo("a") + " " + "Z".compareTo("a"));
        System.out.println("compareToIgnoreCase " + "ABC".compareToIgnoreCase("abd") + " " + "b".compareToIgnoreCase("A") + " " + "x".compareToIgnoreCase("X"));
        System.out.println("hashCode " + "".hashCode() + " " + "a".hashCode() + " " + "hello".hashCode() + " " + "Hello, World!".hashCode() + " " + "abcdefghijklmnop".hashCode() + " " + "zzzzzzzzzzzzzzzzzzzz".hashCode() + " " + "Aa".hashCode() + " " + "BB".hashCode());
        System.out.println("hash-equal " + (a.hashCode() == c.hashCode()) + " " + (a.hashCode() == d.hashCode()));
        String s = "immutable";
        s.toUpperCase();
        s.concat("x");
        s.replace('m', 'n');
        s.trim();
        s.substring(2);
        System.out.println("unchanged " + s);
        s = s.toUpperCase();
        System.out.println("reassigned " + s);
        String t = "orig";
        change(t);
        System.out.println("arg " + t + " " + changeRet(t) + " " + t);
        StringBuilder sb = new StringBuilder("sb");
        change(sb);
        System.out.println("sb-arg " + sb);
        char[] cs = {'a', 'b'};
        change(cs);
        System.out.println("chars " + new String(cs));
        String alias = t;
        t += "-more";
        System.out.println("alias " + alias + " " + t);
        String built = "";
        for (int i = 0; i < 6; i++) built += i % 2 == 0 ? i : "-";
        System.out.println("built " + built);
        StringBuilder sb2 = new StringBuilder();
        for (int i = 0; i < 5; i++) sb2.append(i).append(i < 4 ? "," : "");
        System.out.println("sb2 " + sb2 + " " + sb2.length() + " " + sb2.reverse() + " " + sb2.indexOf(","));
        sb2.setLength(3); sb2.insert(0, "<").append('>').setCharAt(1, 'Z');
        System.out.println("sb3 " + sb2 + " " + sb2.charAt(2) + " " + sb2.deleteCharAt(0) + " " + sb2.delete(0, 1) + " " + sb2.replace(0, 1, "RR"));
        StringBuilder x1 = new StringBuilder("a"), x2 = new StringBuilder("a");
        System.out.println("sb-equals " + x1.equals(x2) + " " + x1.toString().equals(x2.toString()) + " " + (x1.compareTo(x2) == 0));
        System.out.println("ops " + a.length() + " " + a.charAt(1) + " " + a.indexOf('l') + " " + a.lastIndexOf('l') + " " + a.indexOf("lo") + " " + a.indexOf('z') + " " + a.indexOf("l", 3) + " " + a.contains("ell") + " " + a.startsWith("he") + " " + a.endsWith("lo") + " " + a.isEmpty() + " " + "".isEmpty() + " " + "  ".isBlank());
        System.out.println("substring " + a.substring(1) + " " + a.substring(1, 3) + " [" + a.substring(5) + "] [" + a.substring(2, 2) + "]");
        System.out.println("replace " + a.replace('l', 'L') + " " + a.replace("ll", "") + " " + "aaa".replace("aa", "b") + " " + "a.b.c".replace(".", "/") + " " + "x".replace("", "-"));
        System.out.println("case/trim [" + "  pad ".trim() + "] " + d.toLowerCase() + " " + a.toUpperCase() + " [" + " a b ".strip() + "]");
        System.out.println("split " + Arrays.toString("a,b,,c,,".split(",")) + " " + Arrays.toString("a b  c".split(" ")) + " " + Arrays.toString("abc".split("")) + " " + "x".split(",").length + " " + Arrays.toString("a1b22c".split("[0-9]+")));
        System.out.println("join/valueOf " + String.join(",", "a", "b") + " " + String.valueOf(12) + String.valueOf(1.5) + String.valueOf(true) + String.valueOf('c') + " " + String.valueOf((Object) null));
        System.out.println("chars " + Arrays.toString("hey".toCharArray()) + " " + new String(new char[]{'o', 'k'}) + " " + String.valueOf(new char[]{'a', 'b', 'c'}, 1, 2));
        String nul = null;
        System.out.println("null-safe " + Objects.equals(nul, null) + " " + Objects.equals(a, nul) + " " + Objects.equals(a, "hello") + " " + Objects.hash(1, 2, 3) + " " + Objects.hashCode(nul) + " " + (nul == null));
        List<String> words = new ArrayList<>(Arrays.asList("pear", "Apple", "fig", "apple"));
        Collections.sort(words);
        System.out.println(words);
        words.sort(String.CASE_INSENSITIVE_ORDER);
        System.out.println(words);
        Set<String> set = new HashSet<>();
        set.add(a); set.add(b); set.add(c); set.add(f);
        System.out.println("set " + set.size() + " " + set.contains("hel" + "lo".toString()));
        Map<String, Integer> m = new HashMap<>();
        m.put(a, 1); m.put(c, 2);
        System.out.println("map " + m.size() + " " + m.get(f));
        String lit = "x" + 1 + 2;
        System.out.println(lit.equals("x12") + " " + lit.intern().equals("x12") + " " + "repeat".repeat(2) + " " + "a-b".indexOf('-'));
        System.out.println("format " + String.format("%d|%5d|%s|%10s|%c|%b|%x|%.2f|%8.3f", 42, 42, "s", "right", 'c', true, 255, 3.14159, 2.71828));
    }
}
