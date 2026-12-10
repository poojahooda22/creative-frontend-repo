public class Main {
    static int calls = 0;
    static boolean t(String name) { System.out.println("t " + name); calls++; return true; }
    static boolean f(String name) { System.out.println("f " + name); calls++; return false; }

    public static void main(String[] args) {
        System.out.println("and-sc " + (f("a") && t("b")));
        System.out.println("and-sc2 " + (t("a") && t("b")));
        System.out.println("or-sc " + (t("a") || f("b")));
        System.out.println("or-sc2 " + (f("a") || t("b")));
        System.out.println("and-nosc " + (f("a") & t("b")));
        System.out.println("or-nosc " + (t("a") | f("b")));
        System.out.println("xor " + (t("a") ^ t("b")) + " " + (t("a") ^ f("b")));
        System.out.println("calls " + calls);
        System.out.println("prec " + (true || false && false) + " " + ((true || false) && false) + " " + (false && false || true));
        System.out.println("mixed " + (f("1") && t("2") || t("3") && f("4")));
        System.out.println("not " + !true + " " + !!true + " " + !(1 > 2) + " " + (!f("n") && t("m")));
        boolean b = true;
        b &= false;
        System.out.println("b&=false " + b);
        b |= true;
        System.out.println("b|=true " + b);
        b ^= true;
        System.out.println("b^=true " + b);
        b ^= true;
        System.out.println("b^=true " + b);
        b &= t("rhs");
        System.out.println("b&=t " + b);
        b = false;
        b &= t("rhs2");
        b |= f("rhs3");
        System.out.println("compound-eval " + b);
        int x = 0;
        boolean r = (x++ > 0) && (x++ > 0);
        System.out.println("sc-side " + r + " " + x);
        x = 0;
        r = (x++ > 0) & (x++ > 0);
        System.out.println("nosc-side " + r + " " + x);
        x = 0;
        r = (x++ == 0) || (x++ == 0);
        System.out.println("or-side " + r + " " + x);
        x = 0;
        r = (x++ == 0) | (x++ == 0);
        System.out.println("or-nosc-side " + r + " " + x);
        int[] a = new int[0];
        boolean safe = a.length > 0 && a[0] == 1;
        System.out.println("guard " + safe);
        String s = null;
        boolean ok = s != null && s.length() > 2;
        boolean ok2 = s == null || s.length() > 2;
        System.out.println("null-guard " + ok + " " + ok2);
        System.out.println("eq " + (true == false) + " " + (true != false) + " " + ((1 < 2) == (3 < 4)) + " " + ((1 < 2) != (3 < 4)));
        System.out.println("tern " + (b ? "yes" : "no") + " " + (!b ? 1 : 2) + " " + (b == false ? "was-false" : "was-true"));
        boolean flag = false;
        if (flag = true) System.out.println("assign-in-if");
        flag = !flag;
        System.out.println("flag " + flag);
        int count = 0;
        while (!flag || count < 3) { count++; if (count > 5) break; flag = count >= 2; }
        System.out.println("count " + count);
        boolean[] bs = new boolean[3];
        bs[1] = !bs[0];
        bs[2] = bs[1] ^ bs[0];
        System.out.println("arr " + bs[0] + bs[1] + bs[2]);
        Boolean boxed = true;
        System.out.println("boxed " + (boxed && !false) + " " + boxed.equals(true) + " " + Boolean.parseBoolean("TRUE") + " " + Boolean.parseBoolean("yes"));
        System.out.println("tostr " + Boolean.toString(false) + " " + Boolean.valueOf(true) + " " + Boolean.compare(true, false) + " " + Boolean.logicalXor(true, true));
        System.out.println("de-morgan " + (!(true && false) == (!true || !false)));
        System.out.println("total calls " + calls);
    }
}
