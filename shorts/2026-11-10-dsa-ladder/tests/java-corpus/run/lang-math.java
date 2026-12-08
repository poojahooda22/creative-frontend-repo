public class Main {
    static double z() { return 0.0; }
    public static void main(String[] args) {
        System.out.println("max/min " + Math.max(3, 7) + " " + Math.min(3, 7) + " " + Math.max(-1L, 5) + " " + Math.max(1, 2.5) + " " + Math.min(-0.0, 0.0) + " " + Math.max(-0.0, 0.0) + " " + Math.max(Double.NaN, 1.0) + " " + Math.min(1, 'a'));
        System.out.println("abs " + Math.abs(-5) + " " + Math.abs(5) + " " + Math.abs(-2.5) + " " + Math.abs(Integer.MIN_VALUE) + " " + Math.abs(Long.MIN_VALUE) + " " + Math.abs(-0.0) + " " + Math.abs(-7L));
        System.out.println("pow " + Math.pow(2, 10) + " " + Math.pow(2, 31) + " " + Math.pow(2, -2) + " " + Math.pow(0, 0) + " " + Math.pow(-8, 1.0 / 3) + " " + Math.pow(10, 18) + " " + (long) Math.pow(10, 18) + " " + (int) Math.pow(2, 40) + " " + Math.pow(9, 0.5) + " " + Math.pow(-2, 3));
        System.out.println("sqrt " + Math.sqrt(144) + " " + Math.sqrt(2) + " " + Math.sqrt(0) + " " + Math.sqrt(-4) + " " + Math.sqrt(1e10) + " " + (int) Math.sqrt(99) + " " + (int) Math.sqrt(100) + " " + (long) Math.sqrt(1L << 60));
        System.out.println("cbrt " + Math.cbrt(27) + " " + Math.cbrt(-8) + " " + Math.cbrt(2) + " " + Math.cbrt(1000));
        System.out.println("floor " + Math.floor(2.7) + " " + Math.floor(-2.7) + " " + Math.floor(-0.5) + " " + Math.floor(5) + " " + (int) Math.floor(-2.1));
        System.out.println("ceil " + Math.ceil(2.1) + " " + Math.ceil(-2.1) + " " + Math.ceil(-0.5) + " " + Math.ceil(5) + " " + (int) Math.ceil(7 / 2) + " " + (int) Math.ceil(7 / 2.0) + " " + (7 + 2 - 1) / 2);
        System.out.println("round " + Math.round(2.5) + " " + Math.round(3.5) + " " + Math.round(-2.5) + " " + Math.round(-3.5) + " " + Math.round(2.4) + " " + Math.round(-2.4) + " " + Math.round(0.49999999999999994) + " " + Math.round(-0.5) + " " + Math.round(2.6));
        System.out.println("round-big " + Math.round(1e19) + " " + Math.round(-1e19) + " " + Math.round(Double.NaN) + " " + Math.round(123456789.5) + " " + Math.round(1e15 + 0.5));
        System.out.println("rint " + Math.rint(2.5) + " " + Math.rint(3.5) + " " + Math.rint(-2.5) + " " + Math.rint(2.51));
        System.out.println("floorDiv " + Math.floorDiv(7, 2) + " " + Math.floorDiv(-7, 2) + " " + Math.floorDiv(7, -2) + " " + Math.floorDiv(-7, -2) + " " + Math.floorDiv(-7L, 2L) + " " + Math.floorDiv(Integer.MIN_VALUE, -1));
        System.out.println("floorMod " + Math.floorMod(7, 3) + " " + Math.floorMod(-7, 3) + " " + Math.floorMod(7, -3) + " " + Math.floorMod(-7, -3) + " " + Math.floorMod(-1, 5) + " " + Math.floorMod(-7L, 3L) + " " + Math.floorMod(0, 5));
        System.out.println("signum " + Math.signum(-3.5) + " " + Math.signum(0.0) + " " + Math.signum(9.0) + " " + Math.signum(-0.0));
        System.out.println("hypot " + Math.hypot(3, 4) + " " + Math.hypot(5, 12) + " " + Math.hypot(0, 0) + " " + Math.hypot(1, 1));
        System.out.println("log " + Math.log(1) + " " + Math.log(Math.E) + " " + Math.log(0) + " " + Math.log(-1) + " " + Math.log(10) + " " + Math.log(2));
        System.out.println("log10 " + Math.log10(1000) + " " + Math.log10(1) + " " + Math.log10(0.001) + " " + Math.log10(2) + " " + (int) Math.log10(12345) + " " + (int) (Math.log(8) / Math.log(2)));
        System.out.println("exp " + Math.exp(0) + " " + Math.exp(1) + " " + Math.exp(-1) + " " + Math.exp(710) + " " + Math.exp(2));
        System.out.println("pi " + Math.PI + " " + Math.E + " " + (Math.PI * 5 * 5) + " " + (2 * Math.PI * 3) + " " + (4.0 / 3 * Math.PI * 8));
        System.out.println("trig " + Math.sin(0) + " " + Math.cos(0) + " " + Math.sin(Math.PI / 2) + " " + Math.cos(Math.PI) + " " + Math.atan2(1, 1) + " " + Math.toDegrees(Math.PI) + " " + Math.toRadians(180) + " " + Math.atan(1) * 4);
        System.out.println("exact " + Math.addExact(1, 2) + " " + Math.multiplyExact(3L, 4L) + " " + Math.toIntExact(99L) + " " + Math.negateExact(5));
        try { Math.addExact(Integer.MAX_VALUE, 1); } catch (ArithmeticException e) { System.out.println("addExact " + e.getMessage()); }
        try { Math.multiplyExact(1L << 62, 4L); } catch (ArithmeticException e) { System.out.println("multiplyExact " + e.getMessage()); }
        try { Math.toIntExact(1L << 40); } catch (ArithmeticException e) { System.out.println("toIntExact " + e.getMessage()); }
        System.out.println("clamp-ish " + Math.max(0, Math.min(10, 15)) + " " + Math.max(0, Math.min(10, -5)) + " " + Math.min(Integer.MAX_VALUE, 5L * 1_000_000_000));
        System.out.println("nan " + Math.sqrt(-1) / 1 + " " + (Math.sqrt(-1) == Math.sqrt(-1)) + " " + Double.isNaN(Math.sqrt(-1)) + " " + Double.isInfinite(1 / z()) + " " + (int) Math.signum(-8.0));
        double sum = 0;
        for (int i = 1; i <= 10; i++) sum += Math.sqrt(i);
        System.out.println("sum-sqrt " + sum);
        long digits = (long) Math.floor(Math.log10(987654321)) + 1;
        System.out.println("digits " + digits);
        System.out.println("ulp-free " + Math.floor(1e300) + " " + Math.ceil(-1e-300) + " " + Math.round(0.5) + " " + Math.round(1.5) + " " + Math.round(-1.5));
    }
}
