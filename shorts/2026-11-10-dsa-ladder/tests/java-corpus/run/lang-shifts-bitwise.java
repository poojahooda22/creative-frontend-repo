public class Main {
    static int id(int x) { return x; }
    public static void main(String[] args) {
        int a = -16;
        System.out.println("shl " + (1 << 31) + " " + (1 << 30) + " " + (1 << 32) + " " + (1 << 33));
        System.out.println("shr " + (a >> 2) + " " + (a >>> 2) + " " + (a >> 31) + " " + (a >>> 31));
        System.out.println("shr-pos " + (100 >> 3) + " " + (100 >>> 3) + " " + (-1 >>> 0) + " " + (-1 >> 0));
        System.out.println("count-over " + (1 << id(35)) + " " + (-8 >> id(34)) + " " + (-8 >>> id(33)));
        System.out.println("count-neg " + (1 << id(-1)) + " " + (256 >> id(-28)) + " " + (-1 >>> id(-31)));
        long L = -16L;
        System.out.println("lshl " + (1L << 63) + " " + (1L << 62) + " " + (1L << 64) + " " + (1L << 65));
        System.out.println("lshr " + (L >> 2) + " " + (L >>> 2) + " " + (L >>> 63) + " " + (L >> 63));
        System.out.println("l-count " + (1L << id(40)) + " " + (-1L >>> id(-1)) + " " + (1L << id(-60)));
        System.out.println("int<<long " + (1 << 3L) + " " + (1L << 3));
        System.out.println("and " + (-1 & 255) + " " + (-256 & 0xFF) + " " + (0xF0 & 0x3C) + " " + (-5 & 7));
        System.out.println("or " + (0xF0 | 0x0F) + " " + (-8 | 3) + " " + (Integer.MIN_VALUE | 1));
        System.out.println("xor " + (5 ^ 3) + " " + (-1 ^ 5) + " " + (7 ^ 7) + " " + (-5 ^ -3));
        System.out.println("not " + (~0) + " " + (~5) + " " + (~-1) + " " + (~Integer.MAX_VALUE) + " " + (~0L));
        System.out.println("hex " + 0xFFFFFFFF + " " + 0x80000000 + " " + 0x7FFFFFFF + " " + 0xFFFFFFFFL);
        System.out.println("long-and " + (0xFFFFFFFFL & -1) + " " + (-1L & 0xFFFFFFFFL) + " " + (-1 & 0xFFFFFFFFL));
        System.out.println("long-mask " + (Long.MAX_VALUE & ~1L) + " " + (Long.MIN_VALUE | 1L) + " " + (Long.MIN_VALUE ^ -1L));
        int x = 0b1011_0110;
        System.out.println("bits " + x + " " + (x & -x) + " " + (x & (x - 1)) + " " + (x | (x + 1)));
        System.out.println("pow2 " + ((64 & 63) == 0) + " " + ((64 & 63) != 0) + " " + ((64 & (64 - 1)) == 0));
        int count = 0;
        for (int n = x; n != 0; n &= n - 1) count++;
        System.out.println("popcount " + count);
        int v = 0b1010;
        v |= 1 << 2; v &= ~(1 << 3); v ^= 1;
        System.out.println("set-clear-flip " + v);
        v <<= 29; System.out.println("v<<=29 " + v);
        v >>= 28; System.out.println("v>>=28 " + v);
        v >>>= 1; System.out.println("v>>>=1 " + v);
        v = -1; v >>>= 28; System.out.println("-1>>>=28 " + v);
        long w = 1; w <<= 40; w |= 5; System.out.println("w " + w);
        byte b = (byte) 0x80;
        System.out.println("byte " + b + " " + (b >> 1) + " " + (b >>> 1) + " " + (b & 0xFF) + " " + ((byte) (b >>> 1)));
        short sh = (short) 0xFFFF;
        System.out.println("short " + sh + " " + (sh >>> 16) + " " + (sh & 0xFFFF));
        char ch = 'a';
        System.out.println("char " + (ch << 1) + " " + (ch >> 1) + " " + (ch ^ ' ') + " " + (char) (ch ^ 32));
        int p = 12, q = 34;
        p ^= q; q ^= p; p ^= q;
        System.out.println("swap " + p + " " + q);
        System.out.println("prec " + (1 + 2 << 3) + " " + (1 << 2 + 3) + " " + (6 & 3 + 1) + " " + (5 | 2 ^ 7 & 3));
        System.out.println("avg " + ((2000000000 + 2000000000) >>> 1) + " " + ((2000000000 + 2000000000) >> 1));
        System.out.println("rev " + (0x12345678 >>> 24 | 0x12345678 << 8));
    }
}
