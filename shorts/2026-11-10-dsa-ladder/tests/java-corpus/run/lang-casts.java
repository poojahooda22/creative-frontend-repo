public class Main {
    static double dz() { return 0.0; }
    public static void main(String[] args) {
        double[] ds = {2.5, 2.7, -2.5, -2.7, 0.9999, -0.9999, 1e9, 3e9, -3e9, 1e19, -1e19, 1e300};
        for (double d : ds) {
            System.out.println("d=" + d + " int=" + (int) d + " long=" + (long) d);
        }
        double nan = dz() / dz();
        double inf = 1.0 / dz();
        System.out.println("nan " + (int) nan + " " + (long) nan + " " + (int) (char) nan + " " + (byte) nan);
        System.out.println("inf " + (int) inf + " " + (int) -inf + " " + (long) inf + " " + (long) -inf);
        System.out.println("inf-small " + (short) inf + " " + (byte) inf + " " + (byte) -inf + " " + (short) -inf);
        long big = 0x1_2345_6789L;
        System.out.println("l2i " + (int) big + " " + (int) -big + " " + (int) 4294967296L + " " + (int) 2147483648L);
        System.out.println("l2i-neg " + (int) -2147483649L + " " + (int) Long.MIN_VALUE + " " + (int) Long.MAX_VALUE);
        int n = 300;
        System.out.println("i2b " + (byte) n + " " + (byte) 128 + " " + (byte) -129 + " " + (byte) 255 + " " + (byte) 256);
        System.out.println("i2s " + (short) 70000 + " " + (short) 32768 + " " + (short) -32769 + " " + (short) 65535);
        System.out.println("i2c " + (int) (char) -1 + " " + (int) (char) 65536 + " " + (int) (char) 65601 + " " + (char) 97);
        System.out.println("c2i " + (int) 'a' + " " + (int) '0' + " " + (int) (char) 233 + " " + (int) (char) 200);
        System.out.println("c2b " + (byte) (char) 233 + " " + (byte) (char) 65535 + " " + (short) (char) 65535);
        System.out.println("b2c " + (int) (char) (byte) -1 + " " + (int) (char) (byte) 65);
        System.out.println("b2i " + (int) (byte) 200 + " " + ((byte) 200 & 0xFF));
        double r = 7.0 / 2;
        System.out.println("prec " + (int) r + " " + (int) 7.0 / 2 + " " + (int) (7.0 / 2) + " " + (int) 7.9 + 1);
        System.out.println("prec2 " + (int) -r + " " + -(int) r + " " + (int) +r);
        System.out.println("round " + (int) (2.5 + 0.5) + " " + (int) (-2.5 + 0.5) + " " + (long) (-0.5) + " " + (int) -0.0);
        System.out.println("long-prec " + (long) 9.007199254740993E15 + " " + (long) 1e18 + " " + (long) 9.3e18);
        long L = 1L << 53;
        System.out.println("l2d " + (double) L + " " + (double) (L + 1) + " " + (double) Long.MAX_VALUE + " " + (double) Long.MIN_VALUE);
        System.out.println("l2d-back " + (long) (double) Long.MAX_VALUE + " " + (long) (double) (L + 3));
        System.out.println("i2d " + (double) Integer.MAX_VALUE + " " + (double) 5 + " " + (double) -0);
        System.out.println("d2i-exact " + (int) 2147483647.0 + " " + (int) 2147483648.0 + " " + (int) -2147483648.0 + " " + (int) -2147483649.0);
        int x = (int) 3.99 + (int) -3.99;
        System.out.println("sum " + x);
        char c = (char) ('a' + 25);
        System.out.println("c " + c + " " + (char) (c + 1) + " " + (int) (char) (c + 1));
        Object o = 42;
        int fromObj = (Integer) o;
        long widened = (Integer) o;
        double dw = (Integer) o;
        System.out.println("obj " + fromObj + " " + widened + " " + dw);
        Object od = 4.0;
        System.out.println("objd " + (Double) od + " " + (int) (double) (Double) od);
        Integer boxed = 7;
        System.out.println("boxed " + (long) boxed + " " + (double) boxed + " " + (int) (char) (int) boxed);
        System.out.println("int-div-cast " + (double) (1 / 2) + " " + (double) 1 / 2 + " " + 1 / (double) 2);
        System.out.println("neg-cast " + (int) (char) (-1 + 1) + " " + (byte) (-128 - 1) + " " + (short) (-32768 - 1));
    }
}
