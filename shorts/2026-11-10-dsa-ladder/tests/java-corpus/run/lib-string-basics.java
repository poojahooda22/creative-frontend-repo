public class Main {
    public static void main(String[] args) {
        String s = "Hello, World";
        System.out.println("length " + s.length() + " " + "".length());
        System.out.println("charAt " + s.charAt(0) + " " + s.charAt(11) + " " + (s.charAt(1) + 1));
        System.out.println("substring1 " + s.substring(7) + "|" + s.substring(12) + "|" + s.substring(0));
        System.out.println("substring2 " + s.substring(0, 5) + "|" + s.substring(3, 3) + "|" + s.substring(5, 12));
        System.out.println("indexOf-char " + s.indexOf('o') + " " + s.indexOf('o', 5) + " " + s.indexOf('z') + " " + s.indexOf('o', 100));
        System.out.println("indexOf-str " + s.indexOf("World") + " " + s.indexOf("o,") + " " + s.indexOf("l", 4) + " " + s.indexOf("") + " " + s.indexOf("", 5));
        System.out.println("lastIndexOf " + s.lastIndexOf('o') + " " + s.lastIndexOf('o', 6) + " " + s.lastIndexOf("l") + " " + s.lastIndexOf("l", 9) + " " + s.lastIndexOf("zz"));
        System.out.println("contains " + s.contains("lo, W") + " " + s.contains("") + " " + s.contains("world"));
        System.out.println("startsWith " + s.startsWith("Hello") + " " + s.startsWith("World", 7) + " " + s.startsWith("World", 8) + " " + s.startsWith(""));
        System.out.println("endsWith " + s.endsWith("World") + " " + s.endsWith("") + " " + s.endsWith("world"));
        System.out.println("isEmpty " + "".isEmpty() + " " + " ".isEmpty());
        System.out.println("isBlank " + "".isBlank() + " " + "  \t".isBlank() + " " + " a ".isBlank());
        System.out.println("equals " + "abc".equals("abc") + " " + "abc".equals("ABC") + " " + "abc".equals(null));
        System.out.println("equalsIgnoreCase " + "abc".equalsIgnoreCase("ABC") + " " + "abc".equalsIgnoreCase("abd") + " " + "abc".equalsIgnoreCase(null));
        System.out.println("compareTo " + "apple".compareTo("banana") + " " + "banana".compareTo("apple") + " " + "abc".compareTo("abc"));
        System.out.println("compareTo-prefix " + "abc".compareTo("abcde") + " " + "abcde".compareTo("abc") + " " + "".compareTo("a") + " " + "a".compareTo(""));
        System.out.println("compareTo-case " + "Z".compareTo("a") + " " + "a".compareTo("Z") + " " + "B".compareTo("b"));
        System.out.println("compareToIgnoreCase " + "Z".compareToIgnoreCase("a") + " " + "abc".compareToIgnoreCase("ABD") + " " + "ABC".compareToIgnoreCase("abc") + " " + "abc".compareToIgnoreCase("AB"));
        System.out.println("concat " + "ab".concat("cd") + " " + "ab".concat("") + "|");
        System.out.println("repeat " + "ab".repeat(3) + "|" + "ab".repeat(0) + "|" + "-".repeat(5));
        System.out.println("trim [" + "  hi there \t\n".trim() + "] [" + "   ".trim() + "]");
        System.out.println("strip [" + "  hi  ".strip() + "] [" + "  hi  ".stripLeading() + "] [" + "  hi  ".stripTrailing() + "]");
        System.out.println("case " + "MiXed 123".toLowerCase() + " " + "MiXed 123".toUpperCase());
        System.out.println("replace-char " + "banana".replace('a', 'o') + " " + "banana".replace('z', 'o'));
        System.out.println("replace-str " + "banana".replace("an", "AN") + " " + "aaaa".replace("aa", "b") + " " + "abc".replace("", "-") + " " + "banana".replace("na", ""));
        System.out.println("hash-empty " + "".hashCode());
        System.out.println("hash-a " + "a".hashCode() + " " + "ab".hashCode() + " " + "abc".hashCode());
        System.out.println("hash-hello " + "hello".hashCode() + " " + "Hello, World".hashCode());
        System.out.println("hash-long " + "the quick brown fox jumps over the lazy dog".hashCode());
        System.out.println("hash-neg " + "polygenelubricants".hashCode() + " " + "zzzzzzzzzz".hashCode());
        String t = "x";
        t += 1;
        t += 'c';
        t += 2.5;
        t += true;
        t += null;
        System.out.println("plus " + t + " " + (1 + 2 + "a" + 1 + 2) + " " + ('a' + 'b' + "c") + " " + ("c" + 'a' + 'b'));
        System.out.println("chars " + "abc".charAt(1) + (char) ("abc".charAt(1) + 1) + ('a' + 1) + (int) 'A');
    }
}
