public class Main {
    public static void main(String[] args) {
        int[][] grid = new int[3][4];
        grid[2][3] = 7;
        System.out.println("rows " + grid.length + " cols " + grid[0].length);
        int c = 4;
        grid[1][c] = 9;
        System.out.println("done");
    }
}
