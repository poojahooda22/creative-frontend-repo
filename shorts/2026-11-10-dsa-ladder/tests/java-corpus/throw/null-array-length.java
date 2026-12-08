public class Main {
    static int[] find(int[] a, int target) {
        for (int x : a) {
            if (x == target) return new int[] {x};
        }
        return null;
    }

    public static void main(String[] args) {
        int[] r = find(new int[] {1, 2, 3}, 9);
        System.out.println("searched");
        System.out.println(r.length);
    }
}
