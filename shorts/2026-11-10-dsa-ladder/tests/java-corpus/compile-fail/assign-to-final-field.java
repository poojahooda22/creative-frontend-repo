public class Main {
    static class Box {
        final int size = 3;
    }

    public static void main(String[] args) {
        Box b = new Box();
        b.size = 4;
        System.out.println(b.size);
    }
}
