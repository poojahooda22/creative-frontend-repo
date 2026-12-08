public class Main {
    // Java lets each of these be off by one unit in the last place, and a JDK on an Intel or AMD chip uses
    // the chip maker's method for them. Every number printed here must be the JDK's or its neighbour.
    public static void main(String[] args) {
        StringBuilder sb = new StringBuilder();
        for (int i = 1; i <= 600; i++) sb.append(Math.log(i)).append(' ');
        System.out.println("log " + sb.toString().trim());
        sb.setLength(0);
        for (int i = 1; i <= 300; i++) sb.append(Math.log(i * 0.0137)).append(' ').append(Math.log(i * 1234567.5)).append(' ');
        System.out.println("log-wide " + sb.toString().trim());
        sb.setLength(0);
        for (int i = 1; i <= 400; i++) sb.append(Math.log10(i * 25)).append(' ').append(Math.log10(i * 0.003)).append(' ');
        System.out.println("log10 " + sb.toString().trim());
        sb.setLength(0);
        for (int i = -200; i <= 200; i++) sb.append(Math.exp(i / 8.0)).append(' ');
        System.out.println("exp " + sb.toString().trim());
        sb.setLength(0);
        for (int b = 2; b <= 30; b++) for (int e = -9; e <= 40; e += 3) sb.append(Math.pow(b, e)).append(' ');
        System.out.println("pow-whole " + sb.toString().trim());
        sb.setLength(0);
        for (int i = 1; i <= 200; i++) sb.append(Math.pow(i * 0.37, 1.5)).append(' ').append(Math.pow(i, 0.5)).append(' ').append(Math.pow(i, 1.0 / 3)).append(' ').append(Math.pow(1.0001, i * 37)).append(' ');
        System.out.println("pow-fraction " + sb.toString().trim());
        sb.setLength(0);
        for (int i = -200; i <= 200; i++) sb.append(Math.sin(i * 0.21)).append(' ').append(Math.cos(i * 0.21)).append(' ').append(Math.tan(i * 0.21)).append(' ');
        System.out.println("trig " + sb.toString().trim());
        sb.setLength(0);
        for (int i = 1; i <= 100; i++) sb.append(Math.sin(i * 1000.5)).append(' ').append(Math.cos(i * 1e6 + 0.25)).append(' ');
        System.out.println("trig-large " + sb.toString().trim());
        sb.setLength(0);
        for (int i = -100; i <= 100; i++) sb.append(Math.atan(i * 0.3)).append(' ').append(Math.asin(i / 100.0)).append(' ').append(Math.acos(i / 100.0)).append(' ').append(Math.atan2(i, 3)).append(' ').append(Math.atan2(-7, i)).append(' ');
        System.out.println("inverse-trig " + sb.toString().trim());
    }
}
