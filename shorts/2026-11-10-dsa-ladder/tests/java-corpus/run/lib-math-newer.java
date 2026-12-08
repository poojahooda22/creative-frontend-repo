public class Main {
    public static void main(String[] args) {
        int[] xs = {-7, -6, -1, 0, 1, 6, 7, Integer.MAX_VALUE, Integer.MIN_VALUE};
        int[] ys = {-3, -2, -1, 1, 2, 3, Integer.MAX_VALUE, Integer.MIN_VALUE};
        StringBuilder sb = new StringBuilder();
        for (int x : xs) {
            for (int y : ys) {
                sb.append(Math.ceilDiv(x, y)).append(',').append(Math.ceilMod(x, y)).append(',').append(Math.floorDiv(x, y)).append(',').append(Math.floorMod(x, y)).append(' ');
            }
            sb.append('\n');
        }
        System.out.print(sb);
        long[] ls = {-7L, 7L, 0L, Long.MAX_VALUE, Long.MIN_VALUE, 9_007_199_254_740_993L, -9_007_199_254_740_993L};
        long[] ms = {-2L, 2L, 3L, -1L, 1L, Long.MAX_VALUE, 4_294_967_296L};
        for (long x : ls) {
            StringBuilder row = new StringBuilder();
            for (long y : ms) row.append(Math.ceilDiv(x, y)).append(' ');
            System.out.println("lceilDiv " + x + ": " + row.toString().trim());
        }
        System.out.println("clamp-int " + Math.clamp(15, 0, 10) + " " + Math.clamp(-4, 0, 10) + " " + Math.clamp(7, 0, 10) + " " + Math.clamp(7, 7, 7));
        System.out.println("clamp-long-to-int " + Math.clamp(5_000_000_000L, -3, 12) + " " + Math.clamp(-5_000_000_000L, -3, 12) + " " + Math.clamp(Long.MIN_VALUE, Integer.MIN_VALUE, Integer.MAX_VALUE));
        System.out.println("clamp-long " + Math.clamp(5_000_000_000L, 0L, 9_000_000_000L) + " " + Math.clamp(-1L, 0L, 9_000_000_000L) + " " + Math.clamp(Long.MAX_VALUE, 0L, 9_000_000_000_000_000_000L));
        System.out.println("clamp-double " + Math.clamp(2.5, 0.0, 1.0) + " " + Math.clamp(-2.5, 0.0, 1.0) + " " + Math.clamp(0.25, 0.0, 1.0) + " " + Math.clamp(Double.NaN, 0.0, 1.0) + " " + Math.clamp(-0.0, 0.0, 1.0) + " " + Math.clamp(0.0, -1.0, -0.0));
        int n = 42;
        int clamped = Math.clamp(n * 3L, 0, 100);
        System.out.println("clamp-typed " + clamped);
        System.out.println("absExact " + Math.absExact(-5) + " " + Math.absExact(5) + " " + Math.absExact(-5_000_000_000L) + " " + Math.absExact(Integer.MIN_VALUE + 1) + " " + Math.absExact(Long.MIN_VALUE + 1));
        System.out.println("negateExact " + Math.negateExact(5) + " " + Math.negateExact(-5_000_000_000L) + " " + Math.negateExact(Long.MAX_VALUE));
        StringBuilder rad = new StringBuilder();
        for (int deg = -360; deg <= 720; deg += 7) rad.append(Math.toRadians(deg)).append(' ');
        System.out.println("toRadians " + rad.toString().trim());
        StringBuilder degs = new StringBuilder();
        for (int i = -20; i <= 40; i++) degs.append(Math.toDegrees(i * 0.37)).append(' ');
        System.out.println("toDegrees " + degs.toString().trim());
        System.out.println("round-trip " + Math.toDegrees(Math.toRadians(90)) + " " + Math.toRadians(180) + " " + Math.toDegrees(Math.PI) + " " + Math.toRadians(1) + " " + Math.toDegrees(1));
    }
}
