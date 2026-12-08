public class Main {
    static int pick(int[] a, int i) {
        return a[i];
    }

    static int middle(int[] a) {
        return pick(a, a.length);
    }

    public static void main(String[] args) {
        int[] a = {5, 6, 7};
        System.out.println(pick(a, 1));
        System.out.println(middle(a));
    }
}
