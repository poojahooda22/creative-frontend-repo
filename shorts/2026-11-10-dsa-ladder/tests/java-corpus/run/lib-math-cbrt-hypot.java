public class Main {
    /** v times two to the power e, by doubling or halving, which every Java rounds the same way. */
    static double scale(double v, int e) {
        while (e > 0) {
            v *= 2;
            e--;
        }
        while (e < 0) {
            v /= 2;
            e++;
        }
        return v;
    }

    // Java computes these two in plain Java code, so every result is the same on every JDK, to the last bit.
    public static void main(String[] args) {
        StringBuilder sb = new StringBuilder();
        for (int i = -300; i <= 300; i++) sb.append(Math.cbrt(i * 1.7)).append(' ').append(Math.cbrt(i * 1e9 + 0.5)).append(' ').append(Math.cbrt(i)).append(' ');
        System.out.println("cbrt " + sb.toString().trim());
        sb.setLength(0);
        for (int e = -1074; e <= 1023; e += 13) sb.append(Math.cbrt(scale(1.37, e))).append(' ').append(Math.cbrt(-scale(1.0, e))).append(' ');
        System.out.println("cbrt-scales " + sb.toString().trim());
        sb.setLength(0);
        for (long n : new long[]{0, 1, 8, 27, 64, 125, 1000, 1001, 999, 1_000_000, 9_261_000, 1_000_000_000L, 4_611_686_018_427_387_904L, 9_223_372_036_854_775_807L}) sb.append(n).append(':').append(Math.cbrt(n)).append(':').append((long) Math.cbrt(n)).append(' ');
        System.out.println("cbrt-cubes " + sb.toString().trim());
        System.out.println("cbrt-special " + Math.cbrt(0.0) + " " + Math.cbrt(-0.0) + " " + Math.cbrt(Double.NaN) + " " + Math.cbrt(Double.POSITIVE_INFINITY) + " " + Math.cbrt(Double.NEGATIVE_INFINITY) + " " + Math.cbrt(Double.MIN_VALUE) + " " + Math.cbrt(Double.MAX_VALUE) + " " + Math.cbrt(-Double.MIN_NORMAL));
        sb.setLength(0);
        for (int i = 1; i <= 300; i++) sb.append(Math.hypot(i, i + 1)).append(' ').append(Math.hypot(i * 0.1, 1e-3 * i)).append(' ').append(Math.hypot(-i * 7.3, i * i)).append(' ');
        System.out.println("hypot " + sb.toString().trim());
        sb.setLength(0);
        for (int i = 1; i <= 60; i++) sb.append(Math.hypot(3e150 * i, 4e150)).append(' ').append(Math.hypot(3e-160 * i, 4e-160)).append(' ').append(Math.hypot(1e300 * i / 60, 1e299)).append(' ').append(Math.hypot(i * 1e-300, i * 3e-301)).append(' ');
        System.out.println("hypot-scales " + sb.toString().trim());
        sb.setLength(0);
        for (int e = -1074; e <= 1000; e += 17) sb.append(Math.hypot(scale(1.37, e), scale(1.11, e))).append(' ').append(Math.hypot(scale(1.0, e), scale(1.9, Math.min(e + 30, 1000)))).append(' ');
        System.out.println("hypot-exponents " + sb.toString().trim());
        sb.setLength(0);
        for (int[] t : new int[][]{{3, 4}, {5, 12}, {8, 15}, {7, 24}, {20, 21}, {0, 0}, {0, 7}, {-3, -4}, {1, 1}, {1, 1000000000}}) sb.append(Math.hypot(t[0], t[1])).append(' ');
        System.out.println("hypot-triples " + sb.toString().trim());
        System.out.println("hypot-special " + Math.hypot(Double.NaN, 1) + " " + Math.hypot(Double.NaN, Double.POSITIVE_INFINITY) + " " + Math.hypot(Double.NEGATIVE_INFINITY, 1) + " " + Math.hypot(Double.MAX_VALUE, Double.MAX_VALUE) + " " + Math.hypot(Double.MIN_VALUE, Double.MIN_VALUE) + " " + Math.hypot(Double.MIN_VALUE, 0) + " " + Math.hypot(Double.MAX_VALUE, 1) + " " + Math.hypot(0.0, -0.0));
    }
}
