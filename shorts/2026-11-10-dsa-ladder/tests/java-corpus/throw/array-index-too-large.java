public class Main {
    public static void main(String[] args) {
        int[] scores = {10, 20, 30, 40};
        System.out.println("length " + scores.length);
        int slot = scores.length;
        scores[slot] = 50;
        System.out.println("stored");
    }
}
