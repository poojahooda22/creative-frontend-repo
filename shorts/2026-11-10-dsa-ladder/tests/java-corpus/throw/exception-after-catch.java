public class Main {
    public static void main(String[] args) {
        int[] a = new int[2];
        try {
            a[2] = 1;
        } catch (ArrayIndexOutOfBoundsException e) {
            System.out.println("caught " + e.getMessage());
        }
        String s = "ab";
        System.out.println("continuing");
        System.out.println(s.substring(3));
    }
}
