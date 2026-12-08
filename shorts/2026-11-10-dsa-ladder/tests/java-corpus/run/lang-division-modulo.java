public class Main {
    static int id(int x) { return x; }
    public static void main(String[] args) {
        int[] ns = {7, -7, 0};
        int[] ds = {2, -2, 3, -3};
        for (int n : ns) {
            for (int d : ds) {
                System.out.println("int " + n + " / " + d + " = " + (n / d) + "  % = " + (n % d));
            }
        }
        long ln = -7L, ld = 2L;
        System.out.println("long " + (ln / ld) + " " + (ln % ld) + " " + (7L / -2L) + " " + (7L % -2L));
        System.out.println("neg-div " + (-7 / 2));
        System.out.println("neg-mod " + (-7 % 2));
        System.out.println("dbl " + (7.0 / 2) + " " + (-7.0 / 2) + " " + (7 / 2.0));
        System.out.println("dbl-mod " + (7.5 % 2) + " " + (-7.5 % 2) + " " + (7.5 % -2) + " " + (5.5 % 0.5));
        System.out.println("dbl-zero " + (1.0 / 0) + " " + (-1.0 / 0) + " " + (0.0 / 0) + " " + (5.0 % 0));
        System.out.println("mixed " + (1 / 2 * 4.0) + " " + (4.0 * 1 / 2) + " " + (4.0 * (1 / 2)));
        System.out.println("mixed2 " + (5 / 2 + 5 / 2.0) + " " + (3 * 5 / 2) + " " + (3 * (5 / 2)));
        System.out.println("avg " + (7 + 8) / 2 + " " + (7 + 8) / 2.0);
        int x = 17;
        x /= 5;
        System.out.println("x/=5 " + x);
        x = 17; x %= 5;
        System.out.println("x%=5 " + x);
        x = -17; x /= 5;
        System.out.println("-17/=5 " + x);
        x = 10; x /= 4.0 / 3;
        System.out.println("x/=1.33 " + x);
        System.out.println("floor-mod " + (((-7 % 5) + 5) % 5));
        System.out.println("idx " + ((-1 % 5 + 5) % 5));
        System.out.println("big " + (2147483647 / 2) + " " + (2147483647 % 1000));
        System.out.println("minval " + (Integer.MIN_VALUE / 2) + " " + (Integer.MIN_VALUE % 7));
        System.out.println("long-big " + (Long.MAX_VALUE / 3) + " " + (Long.MIN_VALUE % 10) + " " + (Long.MIN_VALUE / 10));
        System.out.println("long-minus1 " + (Long.MIN_VALUE / -1L));
        System.out.println("int/long " + (10 / 3L) + " " + (10L / 3));
        System.out.println("char " + ('z' / 2) + " " + ('z' % 10));
        try { System.out.println(5 / id(0)); } catch (ArithmeticException e) { System.out.println("div0 " + e.getMessage()); }
        try { System.out.println(5 % id(0)); } catch (ArithmeticException e) { System.out.println("mod0 " + e.getMessage()); }
        try { System.out.println(5L / (long) id(0)); } catch (ArithmeticException e) { System.out.println("ldiv0 " + e.getMessage()); }
        System.out.println("pow10 " + (1000000 * 1000000 / 1000000));
        System.out.println("zero " + (0 / -5) + " " + (0.0 / -5) + " " + (-0.0 + 0));
    }
}
