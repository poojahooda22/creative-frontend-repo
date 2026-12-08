public class Main {
    static String add(String a, String b) {
        StringBuilder sb = new StringBuilder();
        int i = a.length() - 1, j = b.length() - 1, carry = 0;
        while (i >= 0 || j >= 0 || carry > 0) {
            int s = carry;
            if (i >= 0) s += a.charAt(i--) - '0';
            if (j >= 0) s += b.charAt(j--) - '0';
            sb.append((char) ('0' + s % 10));
            carry = s / 10;
        }
        return sb.reverse().toString();
    }

    static String multiply(String a, String b) {
        if (a.equals("0") || b.equals("0")) return "0";
        int[] res = new int[a.length() + b.length()];
        for (int i = a.length() - 1; i >= 0; i--) {
            for (int j = b.length() - 1; j >= 0; j--) {
                int p = (a.charAt(i) - '0') * (b.charAt(j) - '0') + res[i + j + 1];
                res[i + j + 1] = p % 10;
                res[i + j] += p / 10;
            }
        }
        StringBuilder sb = new StringBuilder();
        for (int d : res) {
            if (sb.length() == 0 && d == 0) continue;
            sb.append(d);
        }
        return sb.toString();
    }

    static int compare(String a, String b) {
        if (a.length() != b.length()) return a.length() < b.length() ? -1 : 1;
        int c = a.compareTo(b);
        return c < 0 ? -1 : (c > 0 ? 1 : 0);
    }

    static String factorial(int n) {
        String r = "1";
        for (int i = 2; i <= n; i++) r = multiply(r, String.valueOf(i));
        return r;
    }

    static String power(String base, int e) {
        String r = "1";
        for (int i = 0; i < e; i++) r = multiply(r, base);
        return r;
    }

    public static void main(String[] args) {
        System.out.println(add("999", "1"));
        System.out.println(add("0", "0"));
        System.out.println(add("123456789012345678901234567890", "987654321098765432109876543210"));
        System.out.println(add("5", "99999"));
        System.out.println(multiply("123", "456"));
        System.out.println(multiply("0", "98765"));
        System.out.println(multiply("99999999999", "99999999999"));
        System.out.println(multiply("1", "1"));
        System.out.println(compare("100", "99") + " " + compare("99", "100") + " " + compare("12345", "12345") + " " + compare("12346", "12345"));
        System.out.println(factorial(0));
        System.out.println(factorial(10));
        System.out.println(factorial(20));
        System.out.println(factorial(25));
        System.out.println(power("2", 100));
        System.out.println(power("7", 0));
        long f20 = 1;
        for (int i = 2; i <= 20; i++) f20 *= i;
        System.out.println(f20 + " " + factorial(20).equals(String.valueOf(f20)));
        long f21 = f20 * 21;
        System.out.println("long overflow: " + f21);
    }
}
