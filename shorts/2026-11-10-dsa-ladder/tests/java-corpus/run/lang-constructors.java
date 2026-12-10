class Point {
    int x, y;
    String note = "none";
    Point() { this(0, 0); System.out.println("Point()"); }
    Point(int v) { this(v, v); System.out.println("Point(int)"); }
    Point(int x, int y) { this.x = x; this.y = y; System.out.println("Point(int,int) " + x + "," + y + " note=" + note); }
    Point(Point other) { this(other.x + 1, other.y + 1); note = "copy"; }
    Point(long v) { this((int) v, -1); System.out.println("Point(long)"); }
    Point(double d) { this((int) d); System.out.println("Point(double)"); }
    public String toString() { return "(" + x + "," + y + ")" + note; }
}

class Shape {
    String name;
    int sides = 0;
    Shape(String name) { this.name = name; System.out.println("Shape(" + name + ") sides=" + sides); }
    Shape(String name, int sides) { this(name); this.sides = sides; System.out.println("Shape sides set " + this.sides); }
}

class Square extends Shape {
    int len = 5;
    Square() { super("square", 4); System.out.println("Square() len=" + len); }
    Square(int len) { this(); this.len = len; System.out.println("Square(int) len=" + this.len); }
    int area() { return len * len; }
}

class Init {
    int a = 1;
    int b = a + 1;
    int c;
    int d = 5;
    Init() { c = a + b + d; d = 100; }
    Init(int extra) { this(); c += extra; }
}

class Chain {
    static int seq = 0;
    int mark;
    Chain() { mark = ++seq; }
    Chain(int base) { this(); mark += base; }
    Chain(int base, int more) { this(base); mark += more; }
}

class Holder {
    final int id;
    final int[] data = new int[2];
    static int made;
    Holder(int id) { this.id = id; data[0] = id; made++; }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Point());
        System.out.println(new Point(3));
        System.out.println(new Point(1, 2));
        System.out.println(new Point(new Point(7, 8)));
        System.out.println(new Point(5L));
        System.out.println(new Point(2.9));
        System.out.println(new Point('a'));
        System.out.println(new Point((byte) 3));
        Square sq = new Square(6);
        System.out.println(sq.name + " " + sq.sides + " " + sq.len + " " + sq.area());
        Init i1 = new Init();
        Init i2 = new Init(10);
        System.out.println(i1.a + " " + i1.b + " " + i1.c + " " + i1.d + " | " + i2.c + " " + i2.d);
        Chain c1 = new Chain();
        Chain c2 = new Chain(10);
        Chain c3 = new Chain(100, 5);
        System.out.println(c1.mark + " " + c2.mark + " " + c3.mark + " seq=" + Chain.seq);
        Holder h = new Holder(9);
        h.data[1] = 4;
        System.out.println(h.id + " " + h.data[0] + h.data[1] + " " + Holder.made);
        Point[] pts = new Point[2];
        System.out.println("arr " + pts[0] + " " + pts.length);
    }
}
