public class Main {
    public static void main(String[] args) {
        long fits = 2_000_000_000L;
        System.out.println(Math.toIntExact(fits));
        long tooBig = fits * 2;
        System.out.println(Math.toIntExact(tooBig));
    }
}
