public class Main {
    static String yn(boolean b) { return b ? "1" : "0"; }

    public static void main(String[] args) {
        StringBuilder digit = new StringBuilder(), letter = new StringBuilder(), ld = new StringBuilder(), alpha = new StringBuilder();
        StringBuilder upper = new StringBuilder(), lower = new StringBuilder(), ws = new StringBuilder();
        for (char c = 0; c < 128; c++) {
            digit.append(yn(Character.isDigit(c)));
            letter.append(yn(Character.isLetter(c)));
            ld.append(yn(Character.isLetterOrDigit(c)));
            alpha.append(yn(Character.isAlphabetic(c)));
            upper.append(yn(Character.isUpperCase(c)));
            lower.append(yn(Character.isLowerCase(c)));
            ws.append(yn(Character.isWhitespace(c)));
        }
        System.out.println("digit  " + digit);
        System.out.println("letter " + letter);
        System.out.println("ld     " + ld);
        System.out.println("alpha  " + alpha);
        System.out.println("upper  " + upper);
        System.out.println("lower  " + lower);
        System.out.println("ws     " + ws);
        StringBuilder up = new StringBuilder(), lo = new StringBuilder();
        for (char c = 33; c < 127; c++) { up.append(Character.toUpperCase(c)); lo.append(Character.toLowerCase(c)); }
        System.out.println("toUpper " + up);
        System.out.println("toLower " + lo);
        StringBuilder nv = new StringBuilder();
        for (char c = '0'; c <= 'z'; c++) nv.append(Character.getNumericValue(c)).append(',');
        System.out.println("numeric " + nv);
        System.out.println("digit() " + Character.digit('7', 10) + " " + Character.digit('f', 16) + " " + Character.digit('g', 16) + " " + Character.digit('z', 36) + " " + Character.digit('8', 8));
        System.out.println("forDigit " + Character.forDigit(7, 10) + Character.forDigit(11, 16) + Character.forDigit(35, 36) + " " + (int) Character.forDigit(16, 16));
        System.out.println("toString " + Character.toString('a') + Character.toString(66) + " " + Character.valueOf('x') + " " + String.valueOf('q') + " " + Character.toString('a').length());
        System.out.println("compare " + Character.compare('a', 'b') + " " + Character.compare('b', 'a') + " " + Character.compare('a', 'a') + " " + Character.valueOf('a').compareTo('d'));
        System.out.println("hash " + Character.hashCode('A') + " " + Character.valueOf('z').hashCode() + " " + Character.valueOf('z').equals('z') + " " + Character.valueOf('z').equals('y'));
        System.out.println("min/max " + (int) Character.MIN_VALUE + " " + (int) Character.MAX_VALUE);
        char c = 'm';
        System.out.println("idioms " + (char) (c - 'a' + 'A') + " " + (Character.isLetter(c) && Character.isLowerCase(c)) + " " + (c - 'a' + 1) + " " + (char) ((c - 'a' + 13) % 26 + 'a') + " " + (char) ((c - 'a' + 20) % 26 + 'a'));
        String text = "Hello, World 123!";
        int letters = 0, digits = 0, spaces = 0, others = 0, uppers = 0;
        for (char ch : text.toCharArray()) {
            if (Character.isLetter(ch)) { letters++; if (Character.isUpperCase(ch)) uppers++; }
            else if (Character.isDigit(ch)) digits++;
            else if (Character.isWhitespace(ch)) spaces++;
            else others++;
        }
        System.out.println("counts " + letters + " " + digits + " " + spaces + " " + others + " " + uppers);
        StringBuilder swapped = new StringBuilder();
        for (char ch : text.toCharArray()) swapped.append(Character.isUpperCase(ch) ? Character.toLowerCase(ch) : Character.toUpperCase(ch));
        System.out.println(swapped);
        int num = 0;
        for (char ch : "90210".toCharArray()) num = num * 10 + Character.getNumericValue(ch);
        System.out.println("num " + (num + 1));
        System.out.println("isDigit-int " + Character.isDigit(48) + " " + Character.isLetter(65) + " " + Character.isUpperCase(97) + " " + (int) Character.toUpperCase(97) + " " + (int) Character.toLowerCase((int) 'Q'));
        System.out.println("ws-chars " + Character.isWhitespace('\t') + Character.isWhitespace('\n') + Character.isWhitespace(' ') + Character.isWhitespace('_') + Character.isWhitespace('\r') + Character.isWhitespace((char) 11) + Character.isWhitespace((char) 160));
        System.out.println("space-char " + Character.isSpaceChar(' ') + Character.isSpaceChar('\t'));
    }
}
