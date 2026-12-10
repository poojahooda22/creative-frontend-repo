public class Main {
    public static void main(String[] args) {
        StringBuilder sb = new StringBuilder();
        sb.append('c').append(1).append(2L).append(1.5).append(true).append("s").append(new char[]{'x', 'y'}).append((Object) "obj").append((Object) null).append((String) null);
        System.out.println("append " + sb + " " + sb.length());
        sb.append(1.0).append('k').append(-5).append('a' + 1).append((char) ('a' + 1));
        System.out.println("append2 " + sb);
        StringBuilder b = new StringBuilder("hello");
        b.insert(0, "[").insert(b.length(), ']').insert(3, 42).insert(1, 'Z').insert(2, true);
        System.out.println("insert " + b);
        b.insert(0, 1.5).insert(0, 7L);
        System.out.println("insert2 " + b);
        StringBuilder d = new StringBuilder("abcdefgh");
        System.out.println("delete " + d.delete(2, 4) + " " + d.delete(5, 100) + " " + d.delete(1, 1));
        System.out.println("deleteCharAt " + d.deleteCharAt(0) + " " + d.deleteCharAt(d.length() - 1) + " " + d.length());
        StringBuilder r = new StringBuilder("abc");
        System.out.println("reverse " + r.reverse() + " " + new StringBuilder("").reverse() + "|" + new StringBuilder("x").reverse());
        r.setCharAt(1, 'Z');
        System.out.println("setCharAt " + r);
        r.setLength(2);
        System.out.println("setLength-short " + r + " " + r.length());
        r.setLength(0);
        System.out.println("setLength-zero [" + r + "] " + r.length());
        StringBuilder g = new StringBuilder("ab");
        g.setLength(4);
        System.out.println("setLength-long " + g.length() + " " + (int) g.charAt(2) + " " + (int) g.charAt(3));
        StringBuilder q = new StringBuilder("banana");
        System.out.println("charAt " + q.charAt(0) + q.charAt(5));
        System.out.println("indexOf " + q.indexOf("an") + " " + q.indexOf("an", 2) + " " + q.indexOf("z") + " " + q.lastIndexOf("an") + " " + q.lastIndexOf("a") + " " + q.indexOf(""));
        System.out.println("replace " + q.replace(0, 3, "XY") + " " + q.replace(2, 100, "!") + " " + q.replace(0, 0, ">>"));
        StringBuilder c = new StringBuilder();
        c.append("a").append("b").append("c").reverse().append("d");
        System.out.println("chain " + c.toString() + " " + c.length() + " " + c.isEmpty());
        StringBuilder stack = new StringBuilder();
        String input = "(()[]{}";
        for (char ch : input.toCharArray()) {
            if (ch == '(' || ch == '[' || ch == '{') stack.append(ch);
            else stack.setLength(stack.length() - 1);
            System.out.println("stack " + ch + " -> " + stack + " " + stack.length());
        }
        System.out.println("stack-last " + stack.charAt(stack.length() - 1));
        StringBuilder e = new StringBuilder(100);
        System.out.println("capacity-ctor [" + e + "] " + e.length() + " " + e.isEmpty());
        StringBuilder f = new StringBuilder("seed");
        f.append(f);
        System.out.println("self " + f);
        System.out.println("compare " + f.toString().equals("seedseed") + " " + new StringBuilder("a").compareTo(new StringBuilder("b")) + " " + f.substring(4) + " " + f.substring(2, 5));
        String s = "";
        for (int i = 0; i < 5; i++) s += i;
        StringBuilder h = new StringBuilder();
        for (int i = 0; i < 5; i++) h.append(i).append(i < 4 ? "," : "");
        System.out.println("loop " + s + " " + h);
        System.out.println("string-concat " + new StringBuilder("ab") + new StringBuilder("cd"));
    }
}
