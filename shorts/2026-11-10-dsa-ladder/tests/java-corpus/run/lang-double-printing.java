import java.util.*;

public class Main {
    static double zero() { return 0.0; }
    public static void main(String[] args) {
        System.out.println("plain " + 1.0 + " " + 100.0 + " " + 0.5 + " " + 123456.789 + " " + -2.0);
        System.out.println("sci-big " + 1.0E10 + " " + 1e7 + " " + 9999999.0 + " " + 12345678.9 + " " + 1e21 + " " + 1.5e300);
        System.out.println("sci-small " + 1.0E-5 + " " + 0.001 + " " + 0.0001 + " " + 0.00012345 + " " + 1e-300);
        System.out.println("sum " + (0.1 + 0.2) + " " + (0.1 + 0.7) + " " + (0.1 * 3) + " " + (1.1 + 2.2));
        System.out.println("div " + (100.0 / 3) + " " + (2.0 / 3) + " " + (1.0 / 3) + " " + (10.0 / 4));
        System.out.println("special " + (0.0 / zero()) + " " + (1.0 / zero()) + " " + (-1.0 / zero()) + " " + -0.0 + " " + (0.0 == -0.0));
        System.out.println("negzero " + (-zero()) + " " + (0.0 * -1) + " " + Math.abs(-0.0) + " " + (-0.0 + 0.0) + " " + Double.valueOf(-0.0).equals(0.0));
        System.out.println("nan " + (zero() / zero() == zero() / zero()) + " " + Double.isNaN(0.0 / zero()) + " " + (Double.NaN != Double.NaN));
        System.out.println("max " + Double.MAX_VALUE + " " + Double.MIN_VALUE + " " + -Double.MAX_VALUE);
        System.out.println("max-ovf " + (Double.MAX_VALUE * 2) + " " + (Double.MIN_VALUE / 2));
        System.out.println("long2d " + (double) 123456789012L + " " + (double) Long.MAX_VALUE + " " + (double) (1L << 53) + " " + (double) 1234567L);
        System.out.println("int2d " + (double) Integer.MAX_VALUE + " " + (double) 10000000 + " " + (double) 9999999);
        System.out.println("sqrt " + Math.sqrt(2) + " " + Math.sqrt(16) + " " + Math.sqrt(-1) + " " + Math.sqrt(0.5));
        System.out.println("pi " + Math.PI + " " + Math.E + " " + (Math.PI * 2) + " " + (Math.PI * 1e6));
        System.out.println("round-ish " + (1.005 * 1000) + " " + (4.35 * 100) + " " + (0.1 + 0.2 + 0.3) + " " + (0.3 + 0.2 + 0.1));
        System.out.println("pow " + Math.pow(2, 10) + " " + Math.pow(2, -1) + " " + Math.pow(10, 15) + " " + Math.pow(10, -4) + " " + Math.pow(2, 0.5));
        System.out.println("big-int-valued " + 1234567.0 + " " + 12345678.0 + " " + 123456789.0 + " " + 1.0E7 + " " + 9.999999E6);
        System.out.println("tiny " + 0.000123 + " " + 0.0009999 + " " + 0.001 + " " + 1.0E-3 + " " + 123e-7);
        System.out.println("shortest " + 0.3 + " " + 2.675 + " " + 1.0E23 + " " + 8.41E21 + " " + 4.9E-324 + " " + 2e-3);
        System.out.println("neg " + -1.5e-7 + " " + -123456789.0 + " " + -1e10);
        System.out.println("mix " + (1 + 0.5) + " " + (3 / 2 + 0.5) + " " + (3 / 2.0) + " " + (float2() * 3));
        double acc = 0;
        for (int i = 0; i < 10; i++) acc += 0.1;
        System.out.println("acc " + acc + " " + (acc == 1.0) + " " + (Math.abs(acc - 1.0) < 1e-9));
        double d = 5;
        System.out.println("assign " + d + " " + (d / 2) + " " + (int) d);
        List<Double> list = new ArrayList<>();
        list.add(1.0); list.add(0.5); list.add(1e10); list.add(100.0 / 3); list.add(-0.0);
        System.out.println("list " + list);
        double[] arr = {1, 2.5, 1e-5, 3};
        System.out.println("arr " + Arrays.toString(arr));
        Map<String, Double> map = new TreeMap<>();
        map.put("a", 0.1 + 0.2); map.put("b", 7.0);
        System.out.println("map " + map);
        Double boxed = 2.0;
        System.out.println("boxed " + boxed + " " + boxed.intValue() + " " + Double.toString(1e-4) + " " + String.valueOf(1e6) + " " + Double.valueOf("3.14"));
        System.out.println("parse " + Double.parseDouble("1e3") + " " + Double.parseDouble("  -0.5 ") + " " + Double.parseDouble(".5"));
        System.out.println("cmp " + Double.compare(0.0, -0.0) + " " + Double.compare(1.5, 2.5) + " " + Double.compare(Double.NaN, 1.0));
        System.out.println("eq " + (0.1 + 0.2 == 0.3) + " " + (0.5 + 0.25 == 0.75));
    }

    static double float2() { return 1.1; }
}
