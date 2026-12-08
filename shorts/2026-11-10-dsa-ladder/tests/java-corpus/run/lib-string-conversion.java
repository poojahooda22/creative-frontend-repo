public class Main {
    public static void main(String[] args) {
        System.out.println("valueOf-int " + String.valueOf(42) + String.valueOf(-7));
        System.out.println("valueOf-long " + String.valueOf(123456789012L));
        System.out.println("valueOf-double " + String.valueOf(1.5) + " " + String.valueOf(10.0) + " " + String.valueOf(0.1 + 0.2) + " " + String.valueOf(1e7) + " " + String.valueOf(1.0E-4) + " " + String.valueOf(100.0 / 3));
        System.out.println("valueOf-bool " + String.valueOf(true) + String.valueOf(false));
        System.out.println("valueOf-char " + String.valueOf('x'));
        char[] cs = {'a', 'b', 'c'};
        System.out.println("valueOf-chars " + String.valueOf(cs));
        Object o = "obj";
        Object n = null;
        System.out.println("valueOf-obj " + String.valueOf(o) + " " + String.valueOf(n) + " " + n);
        System.out.println("toCharArray " + "hey".toCharArray().length + " " + "hey".toCharArray()[2] + " " + "".toCharArray().length);
        char[] arr = "dcba".toCharArray();
        java.util.Arrays.sort(arr);
        System.out.println("sorted-chars " + new String(arr) + " " + String.valueOf(arr) + " " + new String(arr, 1, 2) + " " + new String(arr, 0, 0) + "|");
        System.out.println("parseInt " + Integer.parseInt("123") + " " + Integer.parseInt("-45") + " " + Integer.parseInt("+7") + " " + Integer.parseInt("007"));
        System.out.println("parseInt-radix " + Integer.parseInt("ff", 16) + " " + Integer.parseInt("101", 2) + " " + Integer.parseInt("-z", 36));
        System.out.println("parseLong " + Long.parseLong("9223372036854775807") + " " + Long.parseLong("-9223372036854775808"));
        System.out.println("parseDouble " + Double.parseDouble("3.25") + " " + Double.parseDouble("-0.5") + " " + Double.parseDouble("1e3") + " " + Double.parseDouble("7"));
        System.out.println("roundtrip " + Integer.parseInt(Integer.toString(2147483647)) + " " + Long.parseLong(Long.toString(Long.MIN_VALUE)) + " " + Double.parseDouble(Double.toString(0.1)));
        System.out.println("valueOf-wrap " + Integer.valueOf("12") + " " + Integer.valueOf(12) + " " + Long.valueOf("5") + " " + Double.valueOf("2.5") + " " + Boolean.parseBoolean("TRUE") + " " + Boolean.parseBoolean("yes"));
        String digits = "9071";
        int total = 0;
        for (int i = 0; i < digits.length(); i++) total = total * 10 + (digits.charAt(i) - '0');
        System.out.println("digits " + total + " " + (digits.charAt(0) - '0') + " " + (char) ('0' + 5) + " " + Character.getNumericValue('8') + " " + Character.digit('f', 16));
        System.out.println("toString " + Integer.toString(255) + " " + Integer.toString(255, 16) + " " + Integer.toString(-255, 2) + " " + Long.toString(99L) + " " + Integer.toBinaryString(10) + " " + Integer.toHexString(255) + " " + Integer.toHexString(-1) + " " + Integer.toOctalString(8));
        System.out.println("concat-num " + ("" + 5 + 6) + " " + (5 + 6 + "") + " " + ("" + 'c' + 1) + " " + ("" + 5L) + " " + ("" + (byte) 200) + " " + ("" + (short) 70000));
        System.out.println(String.format("fmt-d %d|%5d|%-5d|%05d|%d", 42, 42, 42, 42, -42));
        System.out.println(String.format("fmt-s %s|%8s|%-8s|%s|%s", "ab", "ab", "ab", 12, true));
        System.out.println(String.format("fmt-c %c|%c|%c", 'x', 65, 'z'));
        System.out.println(String.format("fmt-b %b|%b|%b", true, false, null));
        System.out.println(String.format("fmt-x %x|%X|%08x|%x", 255, 255, 255, -1));
        System.out.println(String.format("fmt-f %.2f|%.0f|%8.3f|%.1f|%f|%.2f", 3.14159, 2.5, 2.71828, 0.05, 1.5, -0.005));
        System.out.println(String.format("fmt-round %.1f %.1f %.1f %.2f %.0f %.0f", 0.25, 0.35, 0.45, 1.005, 0.5, 1.5));
        System.out.println(String.format("fmt-mix %s has %d items costing %.2f", "cart", 3, 19.999));
        System.out.printf("printf %d-%s%n", 7, "x");
        System.out.printf("printf-width [%6.2f] [%-6d] [%6s]%n", 3.14159, 12, "hi");
        System.out.println(String.format("fmt-long %d", 123456789012L));
        System.out.println(String.format("fmt-null %s %10s|", null, null));
    }
}
