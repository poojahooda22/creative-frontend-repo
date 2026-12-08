public class Main {
    public static void main(String[] args) {
        System.out.println("limits " + Integer.MAX_VALUE + " " + Integer.MIN_VALUE + " " + Long.MAX_VALUE + " " + Long.MIN_VALUE);
        System.out.println("parse " + Integer.parseInt("123") + " " + Integer.parseInt("-45") + " " + Integer.parseInt("+7") + " " + Integer.parseInt("007") + " " + Integer.parseInt("2147483647") + " " + Integer.parseInt("-2147483648"));
        System.out.println("radix " + Integer.parseInt("ff", 16) + " " + Integer.parseInt("-101", 2) + " " + Integer.parseInt("zz", 36) + " " + Integer.parseInt("777", 8) + " " + Long.parseLong("7fffffffffffffff", 16));
        System.out.println("valueOf " + Integer.valueOf("42") + " " + Integer.valueOf(42) + " " + Long.valueOf("9000000000") + " " + Integer.valueOf("-1", 2));
        System.out.println("toString " + Integer.toString(255, 16) + " " + Integer.toString(-255, 2) + " " + Integer.toString(35, 36) + " " + Long.toString(1L << 40, 8) + " " + Integer.toString(0, 7));
        System.out.println("binary " + Integer.toBinaryString(10) + " " + Integer.toBinaryString(-1) + " " + Integer.toBinaryString(0) + " " + Integer.toBinaryString(Integer.MIN_VALUE));
        System.out.println("hex " + Integer.toHexString(255) + " " + Integer.toHexString(-1) + " " + Integer.toHexString(Integer.MIN_VALUE) + " " + Integer.toHexString(0) + " " + Integer.toHexString(48879));
        System.out.println("octal " + Integer.toOctalString(8) + " " + Integer.toOctalString(-1) + " " + Integer.toOctalString(511));
        System.out.println("bitCount " + Integer.bitCount(0) + " " + Integer.bitCount(255) + " " + Integer.bitCount(-1) + " " + Integer.bitCount(Integer.MIN_VALUE));
        System.out.println("nlz " + Integer.numberOfLeadingZeros(0) + " " + Integer.numberOfLeadingZeros(1) + " " + Integer.numberOfLeadingZeros(255) + " " + Integer.numberOfLeadingZeros(-1));
        System.out.println("ntz " + Integer.numberOfTrailingZeros(0) + " " + Integer.numberOfTrailingZeros(8) + " " + Integer.numberOfTrailingZeros(12) + " " + Integer.numberOfTrailingZeros(Integer.MIN_VALUE));
        System.out.println("highest " + Integer.highestOneBit(0) + " " + Integer.highestOneBit(100) + " " + Integer.highestOneBit(-1) + " " + Integer.highestOneBit(1));
        System.out.println("lowest " + Integer.lowestOneBit(0) + " " + Integer.lowestOneBit(12) + " " + Integer.lowestOneBit(-8) + " " + Integer.lowestOneBit(Integer.MIN_VALUE));
        System.out.println("reverse " + Integer.reverse(1) + " " + Integer.reverse(0x0F) + " " + Integer.reverse(-1) + " " + Integer.reverseBytes(0x01020304));
        System.out.println("rotate " + Integer.rotateLeft(1, 33) + " " + Integer.rotateLeft(0x80000001, 1) + " " + Integer.rotateRight(1, 1));
        System.out.println("compare " + Integer.compare(1, 2) + " " + Integer.compare(2, 2) + " " + Integer.compare(Integer.MAX_VALUE, Integer.MIN_VALUE) + " " + Integer.compare(-5, -9));
        System.out.println("signum " + Integer.signum(-99) + " " + Integer.signum(0) + " " + Integer.signum(7) + " " + Long.signum(-5000000000L));
        System.out.println("sum/max/min " + Integer.sum(2, 3) + " " + Integer.sum(Integer.MAX_VALUE, 1) + " " + Integer.max(4, 9) + " " + Integer.min(4, 9) + " " + Long.sum(1L << 62, 1L << 62) + " " + Long.max(-1, 5) + " " + Long.min(-1, 5));
        System.out.println("unsigned " + Integer.toUnsignedString(-1) + " " + Integer.divideUnsigned(-1, 2) + " " + Integer.remainderUnsigned(-1, 10) + " " + Integer.compareUnsigned(-1, 1) + " " + Integer.toUnsignedLong(-1));
        System.out.println("long-bits " + Long.bitCount(-1L) + " " + Long.bitCount(0xFFFFFFFFL) + " " + Long.numberOfLeadingZeros(1L) + " " + Long.numberOfLeadingZeros(0L) + " " + Long.numberOfTrailingZeros(1L << 40) + " " + Long.numberOfTrailingZeros(0L));
        System.out.println("long-one-bit " + Long.highestOneBit(1000L) + " " + Long.lowestOneBit(1000L) + " " + Long.highestOneBit(-1L) + " " + Long.lowestOneBit(Long.MIN_VALUE));
        System.out.println("long-str " + Long.toBinaryString(5L) + " " + Long.toBinaryString(-1L).length() + " " + Long.toHexString(-1L) + " " + Long.toHexString(255L) + " " + Long.toOctalString(64L) + " " + Long.toString(-255L, 16));
        System.out.println("long-misc " + Long.compare(Long.MIN_VALUE, Long.MAX_VALUE) + " " + Long.reverse(1L) + " " + Long.rotateLeft(1L, 65) + " " + Long.signum(0L));
        System.out.println("long-hash " + Long.hashCode(1L << 32) + " " + Long.hashCode(-1L) + " " + Integer.hashCode(-7) + " " + Long.valueOf(123456789012L).hashCode());
        System.out.println("decode " + Integer.decode("0x10") + " " + Integer.decode("-010") + " " + Integer.decode("#ff") + " " + Long.decode("0x7fffffffffff"));
        System.out.println("parse-ws " + Integer.parseInt("-0") + " " + Long.parseLong("-9223372036854775808"));
        try { Integer.parseInt(" 5"); } catch (NumberFormatException e) { System.out.println("nfe " + e.getMessage()); }
        try { Integer.parseInt("2147483648"); } catch (NumberFormatException e) { System.out.println("nfe " + e.getMessage()); }
        try { Integer.parseInt(null); } catch (NumberFormatException e) { System.out.println("nfe null"); }
        try { Integer.parseInt("12", 2); } catch (NumberFormatException e) { System.out.println("nfe " + e.getMessage()); }
        try { Long.parseLong("1L"); } catch (NumberFormatException e) { System.out.println("nfe " + e.getMessage()); }
        System.out.println("minus " + -Integer.MIN_VALUE + " " + Math.abs(Integer.MIN_VALUE) + " " + (Integer.MIN_VALUE == -Integer.MIN_VALUE));
        System.out.println("bytes " + Integer.BYTES + " " + Integer.SIZE + " " + Long.BYTES + " " + Long.SIZE + " " + Byte.MAX_VALUE + " " + Byte.MIN_VALUE + " " + Short.MAX_VALUE + " " + Short.MIN_VALUE + " " + (int) Character.MAX_VALUE);
    }
}
