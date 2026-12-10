public class Main {
    public static void main(String[] args) {
        int big = Integer.MAX_VALUE;
        System.out.println(Math.addExact(big - 1, 1));
        System.out.println(Math.addExact(big, 1));
    }
}
