public class Main {
    // The Math results that must be the same on every Java and in the page: whole-number powers that fit
    // a double exactly, square roots, and the logarithm of an exact power of ten.
    public static void main(String[] args) {
        StringBuilder sb = new StringBuilder();
        for (int k = 0; k <= 22; k++) sb.append(Math.log10(Math.pow(10, k))).append(' ');
        System.out.println("log10-pow10 " + sb.toString().trim());
        sb.setLength(0);
        for (int b = 2; b <= 12; b++) {
            long exact = 1;
            for (int e = 0; exact < (1L << 53); e++) {
                double p = Math.pow(b, e);
                sb.append(p).append(p == (double) exact ? "" : "!").append(' ');
                exact *= b;
            }
        }
        System.out.println("pow-whole " + sb.toString().trim());
        sb.setLength(0);
        for (int e = -30; e <= 62; e++) sb.append(Math.pow(2, e)).append(' ');
        System.out.println("pow-two " + sb.toString().trim());
        sb.setLength(0);
        for (int e = 0; e <= 18; e++) sb.append((long) Math.pow(10, e)).append(' ').append((int) Math.pow(10, Math.min(e, 9))).append(' ');
        System.out.println("pow-ten-cast " + sb.toString().trim());
        sb.setLength(0);
        for (int i = 0; i <= 200; i++) sb.append(Math.sqrt(i * 1.7)).append(' ').append(Math.sqrt(i)).append(' ');
        System.out.println("sqrt " + sb.toString().trim());
        sb.setLength(0);
        for (long n : new long[]{0, 1, 15, 16, 17, 2147395599L, 2147395600L, 2147483647L, 4611686014132420609L, 9223372030926249001L, 9223372036854775807L}) sb.append(n).append(':').append((long) Math.sqrt(n)).append(' ');
        System.out.println("isqrt " + sb.toString().trim());
        sb.setLength(0);
        for (int i = -9; i <= 9; i++) {
            double h = i / 2.0;
            sb.append(Math.floor(h)).append(',').append(Math.ceil(h)).append(',').append(Math.rint(h)).append(',').append(Math.round(h)).append(',').append((int) h).append(' ');
        }
        System.out.println("halves " + sb.toString().trim());
        sb.setLength(0);
        for (int n : new int[]{1, 2, 3, 4, 8, 9, 15, 16, 24, 25, 26, 99, 100, 101, 2147395600, 2147483647}) {
            int r = (int) Math.sqrt(n);
            sb.append(n).append(':').append(r).append(':').append(r * r == n).append(' ');
        }
        System.out.println("perfect-square " + sb.toString().trim());
    }
}
