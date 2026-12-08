class InsufficientFundsException extends RuntimeException {
    InsufficientFundsException(String msg) {
        super(msg);
    }
}

public class Main {
    static int balance = 100;

    static void withdraw(int amt) {
        if (amt > balance) throw new InsufficientFundsException("need " + amt + " have " + balance);
        balance -= amt;
    }

    public static void main(String[] args) {
        withdraw(30);
        System.out.println("balance " + balance);
        withdraw(500);
    }
}
