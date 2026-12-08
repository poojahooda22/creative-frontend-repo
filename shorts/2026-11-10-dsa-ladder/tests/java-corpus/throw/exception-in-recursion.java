public class Main {
    static int sumFrom(int[] a, int i) {
        if (i > a.length) return 0;
        return a[i] + sumFrom(a, i + 1);
    }

    public static void main(String[] args) {
        int[] a = {1, 2, 3};
        System.out.println("start");
        System.out.println(sumFrom(a, 0));
    }
}
