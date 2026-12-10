import java.util.function.IntSupplier;

public class Main {
    public static void main(String[] args) {
        int n = 1;
        n++;
        IntSupplier s = () -> n;
        System.out.println(s.getAsInt());
    }
}
