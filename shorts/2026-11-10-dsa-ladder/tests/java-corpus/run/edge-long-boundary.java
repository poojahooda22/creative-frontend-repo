import java.util.*;

// Long values on both sides of 2^53. The page holds a long as a plain number up to that size and as a
// big integer beyond it, so every operation is checked where the two forms meet.
public class Main {
    static long id(long x) {
        return x;
    }

    public static void main(String[] args) {
        long safe = 9007199254740991L;          // 2^53 - 1
        long edge = 9007199254740992L;          // 2^53
        long over = 9007199254740993L;          // 2^53 + 1
        System.out.println("vals " + safe + " " + edge + " " + over + " " + (-safe) + " " + (-edge) + " " + (-over));
        System.out.println("add " + (safe + 1) + " " + (safe + 2) + " " + (edge + 1) + " " + (over - 2) + " " + (edge - 1) + " " + (safe + safe));
        System.out.println("add-neg " + (-safe - 1) + " " + (-safe - 2) + " " + (-edge + 1) + " " + (-over + over));
        System.out.println("cross-eq " + (safe + 1 == edge) + " " + (edge - 1 == safe) + " " + (over - 1 == edge) + " " + (id(edge) - id(edge) == 0) + " " + (over - edge == 1));
        System.out.println("cmp " + (safe < edge) + " " + (edge < over) + " " + (over > safe) + " " + (-over < -edge) + " " + Long.compare(edge, safe) + " " + Long.compare(safe, over));
        long a = 94906265L, b = 94906267L;       // the product is just under and just over 2^53
        System.out.println("mul " + (a * a) + " " + (a * b) + " " + (b * b) + " " + (-a * b) + " " + (3037000499L * 3037000499L) + " " + (3037000500L * 3037000500L));
        System.out.println("mul-big " + (edge * 2) + " " + (over * 3) + " " + (safe * safe) + " " + (edge * edge) + " " + (Long.MAX_VALUE * 2) + " " + (Long.MIN_VALUE * -1));
        System.out.println("div " + (safe / 3) + " " + (edge / 3) + " " + (over / 3) + " " + (-safe / 7) + " " + (over / over) + " " + (edge / -1) + " " + (Long.MIN_VALUE / -1) + " " + (safe / safe));
        System.out.println("div-near " + (9007199254740990L / 94906266L) + " " + (9007199254740989L / 3) + " " + (4503599627370497L / 2) + " " + (-4503599627370497L / 2) + " " + (1L / 3) + " " + (-1L / 3));
        System.out.println("mod " + (safe % 1000) + " " + (edge % 1000) + " " + (over % 1000) + " " + (-safe % 7) + " " + (-over % 7) + " " + (over % -7) + " " + (-4L % 2) + " " + (Long.MIN_VALUE % 10));
        System.out.println("neg " + (-id(0L)) + " " + (0L * -5) + " " + (-id(edge)) + " " + (-Long.MIN_VALUE) + " " + (-id(safe)));
        System.out.println("shift " + (1L << 52) + " " + (1L << 53) + " " + (1L << 54) + " " + (1L << 62) + " " + (1L << 63) + " " + (1L << 64) + " " + (3L << 52) + " " + (-1L << 53));
        System.out.println("shift-r " + (edge >> 1) + " " + (over >> 53) + " " + (-over >> 1) + " " + (-1L >> 60) + " " + (-1L >>> 60) + " " + (-1L >>> 1) + " " + (over >>> 2) + " " + (Long.MIN_VALUE >>> 63) + " " + (5L >> 70));
        System.out.println("bits " + (over & 0xFFL) + " " + (edge | 1) + " " + (over ^ edge) + " " + (~edge) + " " + (~0L) + " " + (-1L & 0xFFFFFFFFL) + " " + (0x123456789AL & 0xFF00FF00FFL) + " " + (0x123456789AL | 0x0F0F0F0F0FL) + " " + (0x123456789AL ^ 0x1FFFFFFFFFL));
        System.out.println("bits-neg " + (-5L & 0x7FFFFFFFFFL) + " " + (-5L | 4) + " " + (-5L ^ 3) + " " + (-1L ^ over) + " " + (Long.MIN_VALUE | 1) + " " + (Long.MAX_VALUE & over));
        System.out.println("casts " + (int) over + " " + (int) edge + " " + (int) 4294967297L + " " + (short) 70000L + " " + (byte) 300L + " " + (char) 65601L + " " + (double) over + " " + (double) safe + " " + (long) 9.007199254740993E15 + " " + (long) 1e19 + " " + (long) -1e19 + " " + (long) 123.9 + " " + (long) -0.5);
        System.out.println("hash " + Long.hashCode(safe) + " " + Long.hashCode(edge) + " " + Long.hashCode(over) + " " + Long.hashCode(-1L) + " " + Long.hashCode(-over) + " " + Long.hashCode(1L << 32) + " " + Long.valueOf(over).hashCode() + " " + Long.valueOf(5).hashCode());
        long acc = 1;
        for (int i = 0; i < 70; i++) acc = acc * 31 + i;
        System.out.println("rolling " + acc + " " + (acc % 1000000007L) + " " + Math.floorMod(acc, 1000000007L) + " " + Math.abs(acc % 97));
        long mod = 1_000_000_007L, x = 999_999_999L, y = 999_999_998L;
        System.out.println("modmul " + (x * y % mod) + " " + (x * y) + " " + ((x * y % mod) * x % mod) + " " + (mod * mod) + " " + (mod * mod % 998244353L));
        long[] arr = {over, 3, -edge, safe, 0, edge, -1, Long.MAX_VALUE, Long.MIN_VALUE, 3};
        long[] copy = Arrays.copyOf(arr, 12);
        Arrays.sort(arr);
        System.out.println("array " + Arrays.toString(arr) + " " + Arrays.toString(copy) + " " + Arrays.binarySearch(arr, edge) + " " + Arrays.binarySearch(arr, 4) + " " + Arrays.hashCode(arr) + " " + Arrays.equals(arr, copy));
        long[] zeros = new long[3];
        zeros[1] += over;
        zeros[2]--;
        System.out.println("array-ops " + Arrays.toString(zeros) + " " + (zeros[0] == 0) + " " + (zeros[1] - over) + " " + Arrays.toString(Arrays.copyOfRange(arr, 8, 12)));
        Map<Long, String> map = new HashMap<>();
        map.put(5L, "five");
        map.put(over, "over");
        map.put(edge, "edge");
        map.put(-over, "minus");
        int five = 5;
        System.out.println("map " + map.get(5L) + " " + map.get(over) + " " + map.get(edge + 1) + " " + map.get(five) + " " + map.get((long) five) + " " + map.containsKey(safe + 1) + " " + map.size() + " " + map);
        List<Long> list = new ArrayList<>(List.of(over, 2L, edge, -3L, safe));
        Collections.sort(list);
        long total = 0;
        for (long v : list) total += v;
        System.out.println("list " + list + " " + total + " " + list.contains(2L) + " " + list.indexOf(edge) + " " + Collections.max(list) + " " + list.get(0).equals(-3L) + " " + list.get(1).equals(2));
        System.out.println("mixed " + (over + 1.5) + " " + (edge * 2.0) + " " + (5L / 2.0) + " " + (over > 9.0e15) + " " + (int) (over % 10) + " " + (over + 'a') + " " + (edge == 9007199254740992.0) + " " + Math.max(over, 7) + " " + Math.min(-over, 7) + " " + Math.abs(-over));
        System.out.println("parse " + Long.parseLong("9007199254740993") + " " + Long.parseLong("-9007199254740992") + " " + Long.parseLong("42") + " " + (Long.parseLong("9007199254740992") == edge) + " " + Long.toString(over, 16) + " " + Long.toBinaryString(5) + " " + Long.toHexString(-over));
        System.out.println("exact " + Math.addExact(safe, 1L) + " " + Math.multiplyExact(a, b) + " " + Math.subtractExact(-safe, 2L) + " " + Math.floorDiv(-over, 2L) + " " + Math.floorMod(-over, 2L) + " " + Math.round(9.007199254740993E15) + " " + Math.round(2.5) + " " + Math.round(-2.5));
    }
}
