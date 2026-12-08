public class Main {
    public static void main(String[] args) {
        int[][] rows = new int[3][];
        System.out.println("rows " + rows.length);
        rows[0] = new int[] {1, 2};
        rows[0][1] = 5;
        rows[1][0] = 4;
        System.out.println("filled");
    }
}
