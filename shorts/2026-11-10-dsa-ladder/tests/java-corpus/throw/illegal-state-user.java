public class Main {
    static class Door {
        boolean open;
        void open() {
            if (open) throw new IllegalStateException("door already open");
            open = true;
        }
    }

    public static void main(String[] args) {
        Door d = new Door();
        d.open();
        System.out.println("opened once");
        d.open();
        System.out.println("opened twice");
    }
}
