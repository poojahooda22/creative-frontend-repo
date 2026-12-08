public class Main {
    static int sqrtFloor(int n) {
        if (n < 0) {
            throw new IllegalArgumentException("n must be non-negative, got " + n);
        }
        return (int) Math.sqrt(n);
    }

    public static void main(String[] args) {
        System.out.println(sqrtFloor(17));
        System.out.println(sqrtFloor(-4));
    }
}
