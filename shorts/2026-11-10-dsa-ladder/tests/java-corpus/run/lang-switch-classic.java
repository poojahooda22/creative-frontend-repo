public class Main {
    static String intSwitch(int v) {
        String r = "";
        switch (v) {
            case 1: r += "one ";
            case 2: r += "two "; break;
            case 3: r += "three ";
            default: r += "dflt ";
            case 4: r += "four "; break;
            case 5: { r += "five "; break; }
            case -1: r += "neg ";
        }
        return r.trim();
    }

    static int strSwitch(String s) {
        switch (s) {
            case "apple": return 1;
            case "banana":
            case "cherry": return 2;
            case "": return 0;
            default: return -1;
        }
    }

    static String charSwitch(char c) {
        switch (c) {
            case 'a': case 'e': case 'i': case 'o': case 'u': return "vowel";
            case ' ': return "space";
            case '0': case '1': return "bit";
            default:
                if (c >= 'a' && c <= 'z') return "consonant";
                return "other";
        }
    }

    static int noMatchNoDefault(int v) {
        int r = 0;
        switch (v) { case 1: r = 10; break; case 2: r = 20; break; }
        return r;
    }

    public static void main(String[] args) {
        for (int v = -2; v <= 6; v++) System.out.println("int " + v + " -> " + intSwitch(v));
        String[] ss = {"apple", "banana", "cherry", "", "durian", "Apple"};
        for (String s : ss) System.out.println("str '" + s + "' -> " + strSwitch(s));
        for (char c : "ai z1?".toCharArray()) System.out.println("char " + (int) c + " -> " + charSwitch(c));
        System.out.println("nomatch " + noMatchNoDefault(1) + " " + noMatchNoDefault(3));
        int x = 2, y = 5;
        switch (x) {
            case 1: System.out.println("outer 1"); break;
            case 2:
                switch (y) {
                    case 5: System.out.println("inner 5");
                    case 6: System.out.println("inner 6 (fall)"); break;
                    default: System.out.println("inner dflt");
                }
                System.out.println("after inner");
            case 3: System.out.println("outer 3 (fall)"); break;
        }
        int sum = 0;
        for (int i = 0; i < 8; i++) {
            switch (i % 4) {
                case 0: continue;
                case 1: sum += 1; break;
                case 2: sum += 10;
                case 3: sum += 100; break;
            }
            sum += 1000;
        }
        System.out.println("loop-sum " + sum);
        int calls = 0;
        switch (calls++) { case 0: System.out.println("evaluated once " + calls); }
        byte b = 3;
        switch (b) { case 3: System.out.println("byte 3"); break; default: System.out.println("byte other"); }
        char ch = 'b';
        switch (ch + 1) { case 'c': System.out.println("b+1 is c"); break; default: System.out.println("no"); }
        final int K = 7;
        switch (7) { case K: System.out.println("const case"); break; }
        switch (3 * 2) { case 6: System.out.println("expr 6"); break; case 2 + 5: break; default: break; }
        String key = "b";
        switch (key + "c") { case "bc": System.out.println("concat key"); break; default: System.out.println("miss"); }
        String nul = null;
        try { switch (nul) { case "a": break; default: System.out.println("default"); } }
        catch (NullPointerException e) { System.out.println("npe on null switch"); }
        Integer boxed = 2;
        switch (boxed) { case 2: System.out.println("boxed 2"); break; }
        switch (Integer.MIN_VALUE) { case Integer.MIN_VALUE: System.out.println("min"); break; default: break; }
        switch (1) { default: System.out.println("only default"); }
        switch (0) { }
        System.out.println("done");
    }
}
