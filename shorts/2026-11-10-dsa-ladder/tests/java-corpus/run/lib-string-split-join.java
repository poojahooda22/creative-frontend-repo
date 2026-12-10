import java.util.*;

public class Main {
    static void show(String label, String[] parts) {
        StringBuilder sb = new StringBuilder();
        for (String p : parts) sb.append('[').append(p).append(']');
        System.out.println(label + " " + parts.length + " " + sb);
    }

    public static void main(String[] args) {
        show("space", "a b c".split(" "));
        show("space-double", "a  b c".split(" "));
        show("space-lead", " a b".split(" "));
        show("space-trail", "a b ".split(" "));
        show("space-trail3", "a b   ".split(" "));
        show("comma", "1,2,3".split(","));
        show("comma-empty-mid", "1,,3".split(","));
        show("comma-lead", ",1,2".split(","));
        show("comma-trail", "1,2,,".split(","));
        show("comma-only", ",,,".split(","));
        show("comma-none", "abc".split(","));
        show("empty-input", "".split(","));
        show("ws", "  a \t b\n c  ".split("\\s+"));
        show("ws-trim", "a  b   c".split("\\s+"));
        show("dot", "a.b.c".split("\\."));
        show("pipe", "a|b||c".split("\\|"));
        show("empty-sep", "abc".split(""));
        show("empty-sep-one", "a".split(""));
        show("limit2", "a,b,c,d".split(",", 2));
        show("limit-neg", "a,b,,".split(",", -1));
        show("limit0", "a,b,,".split(",", 0));
        show("limit-big", "a,b".split(",", 10));
        show("limit1", "a,b".split(",", 1));
        show("multi-char", "a--b--c".split("--"));
        show("class", "a1b22c333d".split("[0-9]+"));
        show("alt", "a,b;c".split("[,;]"));
        String[] arr = {"x", "y", "z"};
        System.out.println("join-array " + String.join("-", arr) + " " + String.join("", arr) + " " + String.join(", ", "p", "q"));
        List<String> list = new ArrayList<>(List.of("one", "two", "three"));
        System.out.println("join-list " + String.join("/", list) + " " + String.join("/", new ArrayList<String>()) + "|");
        System.out.println("join-single " + String.join(",", List.of("only")));
        System.out.println("replaceAll-digits " + "a1b22c333".replaceAll("[0-9]+", "#") + " " + "a1b22c333".replaceAll("\\d", "_"));
        System.out.println("replaceAll-ws " + "a  b   c".replaceAll("\\s+", " ") + " " + " x y ".replaceAll("\\s", ""));
        System.out.println("replaceAll-nonalpha " + "Hi, There! 42".replaceAll("[^a-zA-Z]", "").toLowerCase());
        System.out.println("replaceAll-dot " + "a.b.c".replaceAll("\\.", "!") + " " + "abc".replaceAll(".", "x"));
        System.out.println("replaceFirst " + "aaa".replaceFirst("a", "b") + " " + "a1b2".replaceFirst("[0-9]", "#") + " " + "abc".replaceFirst("z", "y"));
        System.out.println("matches-digits " + "12345".matches("[0-9]+") + " " + "123a".matches("[0-9]+") + " " + "".matches("[0-9]*") + " " + "".matches("[0-9]+"));
        System.out.println("matches-word " + "abc".matches("[a-z]+") + " " + "abc".matches("ab") + " " + "abc".matches("a.c") + " " + "ABC".matches("[a-z]+"));
        System.out.println("matches-alnum " + "a1".matches("\\w+") + " " + "a-1".matches("\\w+") + " " + "a b".matches("\\S+"));
        System.out.println("matches-opt " + "-12".matches("-?\\d+") + " " + "12".matches("-?\\d+") + " " + "--12".matches("-?\\d+"));
        int count = 0;
        for (String w : "the quick  brown fox".split(" ")) if (!w.isEmpty()) count++;
        System.out.println("word-count " + count);
    }
}
