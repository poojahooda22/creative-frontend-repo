public class Main {
    static void risky(int d) {
        try {
            System.out.println("in try");
            System.out.println(10 / d);
        } finally {
            System.out.println("cleanup");
        }
    }

    public static void main(String[] args) {
        risky(2);
        risky(0);
        System.out.println("unreachable");
    }
}
