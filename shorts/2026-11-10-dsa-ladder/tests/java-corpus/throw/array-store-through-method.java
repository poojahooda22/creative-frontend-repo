public class Main {
    static int lastSlot(int[] a) {
        return a.length;
    }

    public static void main(String[] args) {
        int[] buf = new int[4];
        buf[0] = 1;
        System.out.println("slot " + lastSlot(buf));
        buf[lastSlot(buf)] = 2;
        System.out.println("stored");
    }
}
