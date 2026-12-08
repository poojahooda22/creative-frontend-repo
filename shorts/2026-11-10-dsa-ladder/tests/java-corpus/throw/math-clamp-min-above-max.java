public class Main {
    public static void main(String[] args) {
        System.out.println("ok " + Math.clamp(5, 1, 9));
        int lo = 8;
        int hi = 3;
        System.out.println(Math.clamp(5, lo, hi));
    }
}
