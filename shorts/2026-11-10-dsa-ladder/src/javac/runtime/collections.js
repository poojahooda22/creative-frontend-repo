// The Java runtime, part 2: java.util. Each class follows the JDK's own algorithms where they can be seen
// from outside: HashMap keeps Java's bucket order, PriorityQueue keeps Java's heap layout, and iterators
// fail fast with ConcurrentModificationException. Runs after core.js.

function $forEach(items, c) { for (const it = items.iterator(); it.hasNext();) c.accept(it.next()); }
function $itRemove(it) {
  if (typeof it.remove !== 'function') throw new $UnsupportedOperationException().$i1('remove');
  it.remove();
}
function $sortObjects(a, c) { a.sort(c === null ? $cmp : (x, y) => c.compare(x, y)); }

// ---- collections in general ----

class $AbstractCollection extends $Object {
  isEmpty() { return this.size() === 0; }
  contains(o) {
    for (const it = this.iterator(); it.hasNext();) if ($eq(o, it.next())) return true;
    return false;
  }
  toArray() {
    const a = [];
    for (const it = this.iterator(); it.hasNext();) a.push(it.next());
    return a;
  }
  toArrayT(arr) {
    const src = this.toArray();
    if (arr.length < src.length) return src;
    for (let i = 0; i < src.length; i++) arr[i] = src[i];
    if (arr.length > src.length) arr[src.length] = null;
    return arr;
  }
  toArrayGen(f) { return this.toArrayT(f.apply(0)); }
  add() { return $uoe(); }
  addAll(c) {
    if (c === null) $npe();
    let changed = false;
    for (const x of c.toArray()) if (this.add(x)) changed = true;
    return changed;
  }
  remove(o) {
    for (const it = this.iterator(); it.hasNext();) {
      if ($eq(o, it.next())) {
        it.remove();
        return true;
      }
    }
    return false;
  }
  removeAll(c) {
    if (c === null) $npe();
    let changed = false;
    for (const it = this.iterator(); it.hasNext();) {
      if (c.contains(it.next())) {
        it.remove();
        changed = true;
      }
    }
    return changed;
  }
  retainAll(c) {
    if (c === null) $npe();
    let changed = false;
    for (const it = this.iterator(); it.hasNext();) {
      if (!c.contains(it.next())) {
        it.remove();
        changed = true;
      }
    }
    return changed;
  }
  containsAll(c) {
    for (const it = c.iterator(); it.hasNext();) if (!this.contains(it.next())) return false;
    return true;
  }
  removeIf(p) {
    let changed = false;
    for (const it = this.iterator(); it.hasNext();) {
      if (p.test(it.next())) {
        it.remove();
        changed = true;
      }
    }
    return changed;
  }
  clear() {
    for (const it = this.iterator(); it.hasNext();) {
      it.next();
      it.remove();
    }
  }
  stream() { return new $Stream(this.toArray()); }
  toString() {
    const it = this.iterator();
    if (!it.hasNext()) return '[]';
    let s = '[';
    for (;;) {
      const e = it.next();
      s += e === this ? '(this Collection)' : $str(e);
      if (!it.hasNext()) return s + ']';
      s += ', ';
    }
  }
}

class $AbstractSet extends $AbstractCollection {
  equals(o) {
    if (o === this) return true;
    if (!(o instanceof $AbstractSet) || o.size() !== this.size()) return false;
    return this.containsAll(o);
  }
  hashCode() {
    let h = 0;
    for (const it = this.iterator(); it.hasNext();) h = (h + $hash(it.next())) | 0;
    return h;
  }
}

class $ListItr {
  constructor(list, at) { this.l = list; this.c = at; this.last = -1; this.mc = list.mc; }
  hasNext() { return this.c !== this.l.size(); }
  next() {
    if (this.l.mc !== this.mc) $cme();
    const i = this.c;
    if (i >= this.l.size()) $nsee();
    this.c = i + 1;
    this.last = i;
    return this.l.get(i);
  }
  hasPrevious() { return this.c !== 0; }
  previous() {
    if (this.l.mc !== this.mc) $cme();
    const i = this.c - 1;
    if (i < 0) $nsee();
    this.c = i;
    this.last = i;
    return this.l.get(i);
  }
  nextIndex() { return this.c; }
  previousIndex() { return this.c - 1; }
  remove() {
    if (this.last < 0) throw new $IllegalStateException().$i0();
    if (this.l.mc !== this.mc) $cme();
    this.l.removeAt(this.last);
    this.c = this.last;
    this.last = -1;
    this.mc = this.l.mc;
  }
  set(e) {
    if (this.last < 0) throw new $IllegalStateException().$i0();
    this.l.set(this.last, e);
  }
  add(e) {
    this.l.addAt(this.c++, e);
    this.last = -1;
    this.mc = this.l.mc;
  }
}

class $AbstractList extends $AbstractCollection {
  add(e) { this.addAt(this.size(), e); return true; }
  indexOf(o) {
    for (let i = 0, n = this.size(); i < n; i++) if ($eq(o, this.get(i))) return i;
    return -1;
  }
  lastIndexOf(o) {
    for (let i = this.size() - 1; i >= 0; i--) if ($eq(o, this.get(i))) return i;
    return -1;
  }
  contains(o) { return this.indexOf(o) >= 0; }
  remove(o) {
    const i = this.indexOf(o);
    if (i < 0) return false;
    this.removeAt(i);
    return true;
  }
  iterator() { return new $ListItr(this, 0); }
  listIterator() { return new $ListItr(this, 0); }
  listIteratorAt(i) {
    if (i < 0 || i > this.size()) throw new $IndexOutOfBoundsException().$i1('Index: ' + i);
    return new $ListItr(this, i);
  }
  toArray() {
    const n = this.size();
    const a = new Array(n);
    for (let i = 0; i < n; i++) a[i] = this.get(i);
    return a;
  }
  addAllAt(i, c) {
    if (i < 0 || i > this.size()) throw new $IndexOutOfBoundsException().$i1('Index: ' + i + ', Size: ' + this.size());
    const items = c.toArray();
    for (const x of items) this.addAt(i++, x);
    return items.length > 0;
  }
  subList(from, to) {
    if (from < 0) throw new $IndexOutOfBoundsException().$i1('fromIndex = ' + from);
    if (to > this.size()) throw new $IndexOutOfBoundsException().$i1('toIndex = ' + to);
    if (from > to) $iae('fromIndex(' + from + ') > toIndex(' + to + ')');
    return new $SubList(this, from, to);
  }
  sort(c) {
    const a = this.toArray();
    $sortObjects(a, c);
    for (let i = 0; i < a.length; i++) this.set(i, a[i]);
  }
  replaceAll(op) { for (let i = 0, n = this.size(); i < n; i++) this.set(i, op.apply(this.get(i))); }
  clear() { for (let i = this.size() - 1; i >= 0; i--) this.removeAt(i); }
  getFirst() { if (this.size() === 0) $nsee(); return this.get(0); }
  getLast() { if (this.size() === 0) $nsee(); return this.get(this.size() - 1); }
  removeFirst() { if (this.size() === 0) $nsee(); return this.removeAt(0); }
  removeLast() { if (this.size() === 0) $nsee(); return this.removeAt(this.size() - 1); }
  addFirst(e) { this.addAt(0, e); }
  addLast(e) { this.addAt(this.size(), e); }
  reversed() { return $ArrayList.wrap(this.toArray().reverse()); }
  equals(o) {
    if (o === this) return true;
    if (!(o instanceof $AbstractList)) return false;
    const n = this.size();
    if (o.size() !== n) return false;
    for (let i = 0; i < n; i++) if (!$eq(this.get(i), o.get(i))) return false;
    return true;
  }
  hashCode() {
    let h = 1;
    for (let i = 0, n = this.size(); i < n; i++) h = (Math.imul(31, h) + $hash(this.get(i))) | 0;
    return h;
  }
}

class $ArrItr {
  constructor(list) { this.l = list; this.c = 0; this.last = -1; this.mc = list.mc; }
  hasNext() { return this.c !== this.l.a.length; }
  next() {
    if (this.l.mc !== this.mc) $cme();
    const a = this.l.a;
    const i = this.c;
    if (i >= a.length) $nsee();
    this.c = i + 1;
    this.last = i;
    return a[i];
  }
  remove() {
    if (this.last < 0) throw new $IllegalStateException().$i0();
    if (this.l.mc !== this.mc) $cme();
    this.l.removeAt(this.last);
    this.c = this.last;
    this.last = -1;
    this.mc = this.l.mc;
  }
}

class $ArrayList extends $AbstractList {
  constructor() { super(); this.a = []; this.mc = 0; }
  static cap(n) {
    if (n < 0) $iae('Illegal Capacity: ' + n);
    return new this();
  }
  static from(c) {
    if (c === null) $npe();
    const l = new this();
    l.a = c.toArray();
    return l;
  }
  /** A list that takes over an array nothing else holds. */
  static wrap(a) {
    const l = new $ArrayList();
    l.a = a;
    return l;
  }
  size() { return this.a.length; }
  isEmpty() { return this.a.length === 0; }
  get(i) {
    const a = this.a;
    if (i >>> 0 >= a.length) $ioobe(i, a.length);
    return a[i];
  }
  set(i, v) {
    const a = this.a;
    if (i >>> 0 >= a.length) $ioobe(i, a.length);
    const old = a[i];
    a[i] = v;
    return old;
  }
  add(e) { this.mc++; this.a.push(e); return true; }
  addAt(i, e) {
    const a = this.a;
    if (i < 0 || i > a.length) throw new $IndexOutOfBoundsException().$i1('Index: ' + i + ', Size: ' + a.length);
    this.mc++;
    if (i === a.length) a.push(e);
    else a.splice(i, 0, e);
  }
  removeAt(i) {
    const a = this.a;
    if (i >>> 0 >= a.length) $ioobe(i, a.length);
    this.mc++;
    return i === a.length - 1 ? a.pop() : a.splice(i, 1)[0];
  }
  indexOf(o) {
    const a = this.a;
    if (o === null || typeof o !== 'object') return a.indexOf(o);
    for (let i = 0; i < a.length; i++) if ($eq(o, a[i])) return i;
    return -1;
  }
  lastIndexOf(o) {
    const a = this.a;
    if (o === null || typeof o !== 'object') return a.lastIndexOf(o);
    for (let i = a.length - 1; i >= 0; i--) if ($eq(o, a[i])) return i;
    return -1;
  }
  clear() { this.mc++; this.a = []; }
  addAll(c) {
    if (c === null) $npe();
    const items = c.toArray();
    if (items.length === 0) return false;
    this.mc++;
    const a = this.a;
    for (let i = 0; i < items.length; i++) a.push(items[i]);
    return true;
  }
  addAllAt(i, c) {
    const a = this.a;
    if (i < 0 || i > a.length) throw new $IndexOutOfBoundsException().$i1('Index: ' + i + ', Size: ' + a.length);
    const items = c.toArray();
    if (items.length === 0) return false;
    this.mc++;
    this.a = a.slice(0, i).concat(items, a.slice(i));
    return true;
  }
  toArray() { return this.a.slice(); }
  sort(c) {
    const mc = this.mc;
    $sortObjects(this.a, c);
    if (this.mc !== mc) $cme();
    this.mc++;
  }
  removeIf(p) {
    const a = this.a;
    const kept = [];
    for (let i = 0; i < a.length; i++) if (!p.test(a[i])) kept.push(a[i]);
    if (kept.length === a.length) return false;
    this.a = kept;
    this.mc++;
    return true;
  }
  iterator() { return new $ArrItr(this); }
  ensureCapacity() {}
  trimToSize() {}
}
$ArrayList.$jn = 'java.util.ArrayList';

class $Stack extends $ArrayList {
  push(e) { this.add(e); return e; }
  pop() {
    if (this.a.length === 0) throw new $EmptyStackException().$i0();
    this.mc++;
    return this.a.pop();
  }
  peek() {
    if (this.a.length === 0) throw new $EmptyStackException().$i0();
    return this.a[this.a.length - 1];
  }
  empty() { return this.a.length === 0; }
  search(o) {
    const i = this.lastIndexOf(o);
    return i >= 0 ? this.a.length - i : -1;
  }
  firstElement() { if (this.a.length === 0) $nsee(); return this.a[0]; }
  lastElement() { if (this.a.length === 0) $nsee(); return this.a[this.a.length - 1]; }
}
$Stack.$jn = 'java.util.Stack';

/** list.subList(from, to): a window onto the parent list. Writing through it writes to the parent. */
class $SubList extends $AbstractList {
  constructor(parent, from, to) { super(); this.p = parent; this.off = from; this.n = to - from; this.mc = parent.mc; }
  check() { if (this.p.mc !== this.mc) $cme(); }
  size() { this.check(); return this.n; }
  get(i) {
    this.check();
    if (i >>> 0 >= this.n) $ioobe(i, this.n);
    return this.p.get(this.off + i);
  }
  set(i, v) {
    this.check();
    if (i >>> 0 >= this.n) $ioobe(i, this.n);
    return this.p.set(this.off + i, v);
  }
  addAt(i, e) {
    this.check();
    if (i < 0 || i > this.n) throw new $IndexOutOfBoundsException().$i1('Index: ' + i + ', Size: ' + this.n);
    this.p.addAt(this.off + i, e);
    this.n++;
    this.mc = this.p.mc;
  }
  removeAt(i) {
    this.check();
    if (i >>> 0 >= this.n) $ioobe(i, this.n);
    const old = this.p.removeAt(this.off + i);
    this.n--;
    this.mc = this.p.mc;
    return old;
  }
}

/** Arrays.asList(array): a fixed-size list that reads and writes the array itself. */
class $ArraysList extends $AbstractList {
  constructor(a) { super(); this.a = a; }
  size() { return this.a.length; }
  get(i) {
    if (i >>> 0 >= this.a.length) $oob(i, this.a.length);
    return this.a[i];
  }
  set(i, v) {
    if (i >>> 0 >= this.a.length) $oob(i, this.a.length);
    const old = this.a[i];
    this.a[i] = v;
    return old;
  }
  addAt() { return $uoe(); }
  removeAt() { return $uoe(); }
  toArray() { return this.a.slice(); }
  sort(c) { $sortObjects(this.a, c); }
}

/** A list that cannot change: List.of, Collections.emptyList and the like. */
class $ImmList extends $AbstractList {
  constructor(a, allowNull) { super(); this.a = a; this.allowNull = allowNull; }
  size() { return this.a.length; }
  get(i) {
    if (i >>> 0 >= this.a.length) $ioobe(i, this.a.length);
    return this.a[i];
  }
  indexOf(o) { if (o === null && !this.allowNull) $npe(); return super.indexOf(o); }
  lastIndexOf(o) { if (o === null && !this.allowNull) $npe(); return super.lastIndexOf(o); }
  toArray() { return this.a.slice(); }
  iterator() { return new $ReadItr(new $ListItr(this, 0)); }
  set() { return $uoe(); }
  add() { return $uoe(); }
  addAt() { return $uoe(); }
  removeAt() { return $uoe(); }
  remove() { return $uoe(); }
  addAll() { return $uoe(); }
  addAllAt() { return $uoe(); }
  removeAll() { return $uoe(); }
  retainAll() { return $uoe(); }
  removeIf() { return $uoe(); }
  replaceAll() { return $uoe(); }
  sort() { return $uoe(); }
  clear() { return $uoe(); }
}

/** An iterator that reads another one and refuses to remove. */
class $ReadItr {
  constructor(it) { this.it = it; }
  hasNext() { return this.it.hasNext(); }
  next() { return this.it.next(); }
  remove() { return $uoe(); }
}

/** Collections.unmodifiableList(list): a read-only view that follows the list it wraps. */
class $UnmodList extends $ImmList {
  constructor(l) { super(null, true); this.l = l; }
  size() { return this.l.size(); }
  get(i) { return this.l.get(i); }
  indexOf(o) { return this.l.indexOf(o); }
  lastIndexOf(o) { return this.l.lastIndexOf(o); }
  toArray() { return this.l.toArray(); }
  iterator() { return new $ReadItr(this.l.iterator()); }
}

const $List = {
  of(items) {
    for (const x of items) if (x === null) $npe();
    return new $ImmList(Array.from(items), false);
  },
  copyOf(c) { return $List.of(c.toArray()); },
  /** An unchangeable list that may hold null, for Collections.emptyList and singletonList. */
  imm(items) { return new $ImmList(items, true); },
};

// ---- deques ----

class $DequeItr {
  constructor(d, backwards) { this.d = d; this.back = backwards; this.i = backwards ? d.n - 1 : 0; this.last = -1; this.mc = d.mc; }
  hasNext() { return this.back ? this.i >= 0 : this.i < this.d.n; }
  next() {
    if (this.d.mc !== this.mc) $cme();
    if (!this.hasNext()) $nsee();
    this.last = this.i;
    this.i += this.back ? -1 : 1;
    return this.d.at(this.last);
  }
  remove() {
    if (this.last < 0) throw new $IllegalStateException().$i0();
    this.d.removeIndex(this.last);
    if (!this.back) this.i = this.last;
    this.last = -1;
    this.mc = this.d.mc;
  }
}

/** A ring buffer, as java.util.ArrayDeque is: both ends in constant time. */
class $ArrayDeque extends $AbstractCollection {
  constructor() { super(); this.b = new Array(16); this.h = 0; this.n = 0; this.mc = 0; this.nullOk = false; }
  static cap() { return new this(); }
  static from(c) {
    if (c === null) $npe();
    const d = new this();
    for (const x of c.toArray()) d.addLast(x);
    return d;
  }
  size() { return this.n; }
  isEmpty() { return this.n === 0; }
  at(i) { return this.b[(this.h + i) & (this.b.length - 1)]; }
  grow() {
    const old = this.b;
    const mask = old.length - 1;
    const b = new Array(old.length * 2);
    for (let i = 0; i < this.n; i++) b[i] = old[(this.h + i) & mask];
    this.b = b;
    this.h = 0;
  }
  addLast(e) {
    if (e === null && !this.nullOk) $npe();
    if (this.n === this.b.length) this.grow();
    this.b[(this.h + this.n) & (this.b.length - 1)] = e;
    this.n++;
    this.mc++;
  }
  addFirst(e) {
    if (e === null && !this.nullOk) $npe();
    if (this.n === this.b.length) this.grow();
    this.h = (this.h - 1) & (this.b.length - 1);
    this.b[this.h] = e;
    this.n++;
    this.mc++;
  }
  add(e) { this.addLast(e); return true; }
  offer(e) { this.addLast(e); return true; }
  offerLast(e) { this.addLast(e); return true; }
  offerFirst(e) { this.addFirst(e); return true; }
  push(e) { this.addFirst(e); }
  pollFirst() {
    if (this.n === 0) return null;
    const b = this.b;
    const e = b[this.h];
    b[this.h] = undefined;
    this.h = (this.h + 1) & (b.length - 1);
    this.n--;
    this.mc++;
    return e;
  }
  pollLast() {
    if (this.n === 0) return null;
    const b = this.b;
    const i = (this.h + this.n - 1) & (b.length - 1);
    const e = b[i];
    b[i] = undefined;
    this.n--;
    this.mc++;
    return e;
  }
  poll() { return this.pollFirst(); }
  removeFirst() { if (this.n === 0) $nsee(); return this.pollFirst(); }
  removeLast() { if (this.n === 0) $nsee(); return this.pollLast(); }
  removeHead() { return this.removeFirst(); }
  pop() { return this.removeFirst(); }
  peekFirst() { return this.n === 0 ? null : this.b[this.h]; }
  peekLast() { return this.n === 0 ? null : this.at(this.n - 1); }
  peek() { return this.peekFirst(); }
  getFirst() { if (this.n === 0) $nsee(); return this.b[this.h]; }
  getLast() { if (this.n === 0) $nsee(); return this.at(this.n - 1); }
  element() { return this.getFirst(); }
  removeIndex(i) {
    const b = this.b;
    const mask = b.length - 1;
    for (let k = i; k < this.n - 1; k++) b[(this.h + k) & mask] = b[(this.h + k + 1) & mask];
    b[(this.h + this.n - 1) & mask] = undefined;
    this.n--;
    this.mc++;
  }
  indexOf(o) {
    for (let i = 0; i < this.n; i++) if ($eq(o, this.at(i))) return i;
    return -1;
  }
  lastIndexOf(o) {
    for (let i = this.n - 1; i >= 0; i--) if ($eq(o, this.at(i))) return i;
    return -1;
  }
  contains(o) { return this.indexOf(o) >= 0; }
  remove(o) { return this.removeFirstOccurrence(o); }
  removeFirstOccurrence(o) {
    const i = this.indexOf(o);
    if (i < 0) return false;
    this.removeIndex(i);
    return true;
  }
  removeLastOccurrence(o) {
    const i = this.lastIndexOf(o);
    if (i < 0) return false;
    this.removeIndex(i);
    return true;
  }
  clear() { this.b = new Array(16); this.h = 0; this.n = 0; this.mc++; }
  toArray() {
    const a = new Array(this.n);
    for (let i = 0; i < this.n; i++) a[i] = this.at(i);
    return a;
  }
  iterator() { return new $DequeItr(this, false); }
  descendingIterator() { return new $DequeItr(this, true); }
}
$ArrayDeque.$jn = 'java.util.ArrayDeque';

/** LinkedList is a List and a Deque. It shares the ring buffer and adds the list's indexed methods. */
class $LinkedList extends $AbstractList {
  constructor() { super(); this.b = new Array(16); this.h = 0; this.n = 0; this.mc = 0; this.nullOk = true; }
  static from(c) {
    if (c === null) $npe();
    const d = new this();
    for (const x of c.toArray()) d.addLast(x);
    return d;
  }
  get(i) {
    if (i >>> 0 >= this.n) $ioobe(i, this.n);
    return this.at(i);
  }
  set(i, v) {
    if (i >>> 0 >= this.n) $ioobe(i, this.n);
    const at = (this.h + i) & (this.b.length - 1);
    const old = this.b[at];
    this.b[at] = v;
    return old;
  }
  addAt(i, e) {
    if (i < 0 || i > this.n) throw new $IndexOutOfBoundsException().$i1('Index: ' + i + ', Size: ' + this.n);
    if (i === this.n) { this.addLast(e); return; }
    if (i === 0) { this.addFirst(e); return; }
    if (this.n === this.b.length) this.grow();
    const b = this.b;
    const mask = b.length - 1;
    for (let k = this.n; k > i; k--) b[(this.h + k) & mask] = b[(this.h + k - 1) & mask];
    b[(this.h + i) & mask] = e;
    this.n++;
    this.mc++;
  }
  removeAt(i) {
    if (i >>> 0 >= this.n) $ioobe(i, this.n);
    const old = this.at(i);
    this.removeIndex(i);
    return old;
  }
}
// Everything a deque does, LinkedList does the same way. Methods LinkedList defines itself are kept.
for (const name of Object.getOwnPropertyNames($ArrayDeque.prototype)) {
  if (name !== 'constructor' && !Object.prototype.hasOwnProperty.call($LinkedList.prototype, name)) {
    $LinkedList.prototype[name] = $ArrayDeque.prototype[name];
  }
}
$LinkedList.$jn = 'java.util.LinkedList';

// ---- PriorityQueue ----

/** A binary heap that sifts exactly as java.util.PriorityQueue does, so printing one shows the same order. */
class $PriorityQueue extends $AbstractCollection {
  constructor(cmp) { super(); this.q = []; this.c = cmp; this.mc = 0; }
  static cap(n, cmp) {
    if (n < 1) throw new $IllegalArgumentException().$i0();
    return new $PriorityQueue(cmp);
  }
  static from(c) {
    if (c === null) $npe();
    const sorted = c instanceof $PriorityQueue || c instanceof $TreeSet;
    const p = new $PriorityQueue(c instanceof $PriorityQueue ? c.c : c instanceof $TreeSet ? c.m.c : null);
    p.q = c.toArray();
    for (const x of p.q) if (x === null) $npe();
    if (!sorted) for (let i = (p.q.length >>> 1) - 1; i >= 0; i--) p.down(i, p.q[i]);
    return p;
  }
  cmp(a, b) { return this.c === null ? $cmp(a, b) : this.c.compare(a, b); }
  size() { return this.q.length; }
  isEmpty() { return this.q.length === 0; }
  up(k, x) {
    const q = this.q;
    while (k > 0) {
      const parent = (k - 1) >>> 1;
      const e = q[parent];
      if (this.cmp(x, e) >= 0) break;
      q[k] = e;
      k = parent;
    }
    q[k] = x;
  }
  down(k, x) {
    const q = this.q;
    const n = q.length;
    const half = n >>> 1;
    while (k < half) {
      let child = (k << 1) + 1;
      let c = q[child];
      const right = child + 1;
      if (right < n && this.cmp(c, q[right]) > 0) c = q[(child = right)];
      if (this.cmp(x, c) <= 0) break;
      q[k] = c;
      k = child;
    }
    q[k] = x;
  }
  offer(e) {
    if (e === null) $npe();
    this.mc++;
    this.q.push(e);
    this.up(this.q.length - 1, e);
    return true;
  }
  add(e) { return this.offer(e); }
  peek() { return this.q.length === 0 ? null : this.q[0]; }
  element() { if (this.q.length === 0) $nsee(); return this.q[0]; }
  poll() {
    const q = this.q;
    if (q.length === 0) return null;
    this.mc++;
    const result = q[0];
    const x = q.pop();
    if (q.length > 0) this.down(0, x);
    return result;
  }
  removeHead() { if (this.q.length === 0) $nsee(); return this.poll(); }
  removeIndex(i) {
    const q = this.q;
    this.mc++;
    if (i === q.length - 1) {
      q.pop();
      return;
    }
    const moved = q.pop();
    this.down(i, moved);
    if (q[i] === moved) this.up(i, moved);
  }
  remove(o) {
    const q = this.q;
    for (let i = 0; i < q.length; i++) {
      if ($eq(o, q[i])) {
        this.removeIndex(i);
        return true;
      }
    }
    return false;
  }
  contains(o) {
    for (const x of this.q) if ($eq(o, x)) return true;
    return false;
  }
  clear() { this.mc++; this.q = []; }
  toArray() { return this.q.slice(); }
  comparator() { return this.c; }
  iterator() {
    const self = this;
    let i = 0;
    let last = -1;
    let mc = this.mc;
    return {
      hasNext() { return i < self.q.length; },
      next() {
        if (self.mc !== mc) $cme();
        if (i >= self.q.length) $nsee();
        last = i;
        return self.q[i++];
      },
      remove() {
        if (last < 0) throw new $IllegalStateException().$i0();
        self.removeIndex(last);
        i = last;
        last = -1;
        mc = self.mc;
      },
    };
  }
}
$PriorityQueue.$jn = 'java.util.PriorityQueue';

// ---- maps ----

class $SimpleEntry extends $Object {
  constructor(k, v) { super(); this.k = k; this.v = v; }
  getKey() { return this.k; }
  getValue() { return this.v; }
  setValue(v) { const old = this.v; this.v = v; return old; }
  toString() { return $str(this.k) + '=' + $str(this.v); }
  equals(o) { return o !== null && typeof o === 'object' && typeof o.getKey === 'function' && $eq(this.k, o.getKey()) && $eq(this.v, o.getValue()); }
  hashCode() { return $hash(this.k) ^ $hash(this.v); }
}
$SimpleEntry.$jn = 'java.util.AbstractMap$SimpleEntry';

class $Pair extends $SimpleEntry {
  setValue() { return $uoe(); }
  equals(o) { return o instanceof $Pair && $eq(this.k, o.k) && $eq(this.v, o.v); }
  hashCode() { return (Math.imul($hash(this.k), 13) + $hash(this.v)) | 0; }
}
$Pair.$jn = 'javafx.util.Pair';

class $KeySet extends $AbstractSet {
  constructor(m) { super(); this.m = m; }
  size() { return this.m.size(); }
  contains(o) { return this.m.containsKey(o); }
  remove(o) {
    if (!this.m.containsKey(o)) return false;
    this.m.remove(o);
    return true;
  }
  clear() { this.m.clear(); }
  iterator() {
    const it = this.m.entryIterator();
    return { hasNext() { return it.hasNext(); }, next() { return it.next().getKey(); }, remove() { it.remove(); } };
  }
}

class $Values extends $AbstractCollection {
  constructor(m) { super(); this.m = m; }
  size() { return this.m.size(); }
  clear() { this.m.clear(); }
  iterator() {
    const it = this.m.entryIterator();
    return { hasNext() { return it.hasNext(); }, next() { return it.next().getValue(); }, remove() { it.remove(); } };
  }
}

class $EntrySet extends $AbstractSet {
  constructor(m) { super(); this.m = m; }
  size() { return this.m.size(); }
  contains(e) {
    if (e === null || typeof e.getKey !== 'function') return false;
    return this.m.containsKey(e.getKey()) && $eq(this.m.get(e.getKey()), e.getValue());
  }
  remove(e) {
    if (!this.contains(e)) return false;
    this.m.remove(e.getKey());
    return true;
  }
  clear() { this.m.clear(); }
  iterator() { return this.m.entryIterator(); }
}

/** What every map shares. A subclass supplies size, get, containsKey, put, remove, clear and entryIterator. */
class $AbstractMap extends $Object {
  isEmpty() { return this.size() === 0; }
  getOrDefault(k, d) { return this.containsKey(k) ? this.get(k) : d; }
  putIfAbsent(k, v) {
    const cur = this.get(k);
    if (cur === null) this.put(k, v);
    return cur;
  }
  putAll(m) {
    if (m === null) $npe();
    for (const it = m.entryIterator(); it.hasNext();) {
      const e = it.next();
      this.put(e.getKey(), e.getValue());
    }
  }
  containsValue(v) {
    for (const it = this.entryIterator(); it.hasNext();) if ($eq(v, it.next().getValue())) return true;
    return false;
  }
  computeIfAbsent(k, f) {
    const cur = this.get(k);
    if (cur !== null) return cur;
    const mc = this.mc;
    const v = f.apply(k);
    // Java refuses a function that changed the map while it was computing the value.
    if (this.mc !== mc) $cme();
    if (v !== null) this.put(k, v);
    return v;
  }
  computeIfPresent(k, f) {
    const cur = this.get(k);
    if (cur === null) return null;
    const mc = this.mc;
    const v = f.apply(k, cur);
    if (this.mc !== mc) $cme();
    if (v === null) this.remove(k);
    else this.put(k, v);
    return v;
  }
  compute(k, f) {
    const cur = this.get(k);
    const mc = this.mc;
    const v = f.apply(k, cur);
    if (this.mc !== mc) $cme();
    if (v === null) {
      if (this.containsKey(k)) this.remove(k);
      return null;
    }
    this.put(k, v);
    return v;
  }
  merge(k, v, f) {
    if (v === null || f === null) $npe();
    const cur = this.get(k);
    if (cur === null) {
      this.put(k, v);
      return v;
    }
    const mc = this.mc;
    const r = f.apply(cur, v);
    if (this.mc !== mc) $cme();
    if (r === null) this.remove(k);
    else this.put(k, r);
    return r;
  }
  forEach(c) {
    const mc = this.mc;
    for (const it = this.entryIterator(); it.hasNext();) {
      const e = it.next();
      c.accept(e.getKey(), e.getValue());
    }
    if (this.mc !== mc) $cme();
  }
  replaceAll(f) {
    for (const it = this.entryIterator(); it.hasNext();) {
      const e = it.next();
      e.setValue(f.apply(e.getKey(), e.getValue()));
    }
  }
  replace(k, v) { return this.containsKey(k) ? this.put(k, v) : null; }
  replace3(k, old, v) {
    if (!this.containsKey(k) || !$eq(this.get(k), old)) return false;
    this.put(k, v);
    return true;
  }
  remove2(k, v) {
    if (!this.containsKey(k) || !$eq(this.get(k), v)) return false;
    this.remove(k);
    return true;
  }
  keySet() { return new $KeySet(this); }
  values() { return new $Values(this); }
  entrySet() { return new $EntrySet(this); }
  equals(o) {
    if (o === this) return true;
    if (!(o instanceof $AbstractMap) || o.size() !== this.size()) return false;
    for (const it = this.entryIterator(); it.hasNext();) {
      const e = it.next();
      const k = e.getKey();
      if (!o.containsKey(k) || !$eq(e.getValue(), o.get(k))) return false;
    }
    return true;
  }
  hashCode() {
    let h = 0;
    for (const it = this.entryIterator(); it.hasNext();) {
      const e = it.next();
      h = (h + ($hash(e.getKey()) ^ $hash(e.getValue()))) | 0;
    }
    return h;
  }
  toString() {
    const it = this.entryIterator();
    if (!it.hasNext()) return '{}';
    let s = '{';
    for (;;) {
      const e = it.next();
      const k = e.getKey();
      const v = e.getValue();
      s += (k === this ? '(this Map)' : $str(k)) + '=' + (v === this ? '(this Map)' : $str(v));
      if (!it.hasNext()) return s + '}';
      s += ', ';
    }
  }
}

class $HNode {
  constructor(h, k, v) { this.h = h; this.k = k; this.v = v; this.next = null; this.before = null; this.after = null; }
  getKey() { return this.k; }
  getValue() { return this.v; }
  setValue(v) { const old = this.v; this.v = v; return old; }
  toString() { return $str(this.k) + '=' + $str(this.v); }
  equals(o) { return o !== null && typeof o === 'object' && typeof o.getKey === 'function' && $eq(this.k, o.getKey()) && $eq(this.v, o.getValue()); }
  hashCode() { return $hash(this.k) ^ $hash(this.v); }
}

function $tableSizeFor(c) {
  const n = (-1 >>> Math.clz32(c - 1)) | 0;
  return n < 0 ? 1 : n >= 1073741824 ? 1073741824 : n + 1;
}

class $HashItr {
  constructor(m) {
    this.m = m;
    this.mc = m.mc;
    this.i = 0;
    this.nx = null;
    this.cur = null;
    const t = m.t;
    if (t !== null && m.n > 0) this.advance(t);
  }
  advance(t) {
    this.nx = null;
    while (this.i < t.length && (this.nx = t[this.i++]) === null);
  }
  hasNext() { return this.nx !== null; }
  next() {
    if (this.m.mc !== this.mc) $cme();
    const e = this.nx;
    if (e === null) $nsee();
    this.cur = e;
    if (e.next !== null) this.nx = e.next;
    else this.advance(this.m.t);
    return e;
  }
  remove() {
    const p = this.cur;
    if (p === null) throw new $IllegalStateException().$i0();
    if (this.m.mc !== this.mc) $cme();
    this.cur = null;
    this.m.remove(p.k);
    this.mc = this.m.mc;
  }
}

/**
 * java.util.HashMap as the JDK builds it: a table whose size is a power of two, buckets as linked lists,
 * growth at three quarters full with each bucket split in order. Keys therefore come out in Java's order.
 * One difference: a bucket that grows very long stays a list here, where the JDK turns it into a tree.
 */
class $HashMap extends $AbstractMap {
  constructor() { super(); this.t = null; this.n = 0; this.thr = 0; this.mc = 0; }
  static cap(c) {
    if (c < 0) $iae('Illegal initial capacity: ' + c);
    const m = new this();
    m.thr = $tableSizeFor(c);
    return m;
  }
  static from(src) {
    if (src === null) $npe();
    const m = new this();
    m.putAll(src);
    return m;
  }
  size() { return this.n; }
  resize() {
    const old = this.t;
    const oldCap = old === null ? 0 : old.length;
    const oldThr = this.thr;
    let newCap;
    let newThr = 0;
    if (oldCap > 0) {
      if (oldCap >= 1073741824) {
        this.thr = 2147483647;
        return old;
      }
      newCap = oldCap << 1;
      if (newCap < 1073741824 && oldCap >= 16) newThr = oldThr << 1;
    } else if (oldThr > 0) {
      newCap = oldThr;
    } else {
      newCap = 16;
      newThr = 12;
    }
    if (newThr === 0) {
      const ft = newCap * 0.75;
      newThr = newCap < 1073741824 && ft < 1073741824 ? Math.trunc(ft) : 2147483647;
    }
    this.thr = newThr;
    const tab = new Array(newCap).fill(null);
    this.t = tab;
    for (let j = 0; j < oldCap; j++) {
      let e = old[j];
      if (e === null) continue;
      if (e.next === null) {
        tab[e.h & (newCap - 1)] = e;
        continue;
      }
      let loHead = null;
      let loTail = null;
      let hiHead = null;
      let hiTail = null;
      do {
        const next = e.next;
        if ((e.h & oldCap) === 0) {
          if (loTail === null) loHead = e;
          else loTail.next = e;
          loTail = e;
        } else {
          if (hiTail === null) hiHead = e;
          else hiTail.next = e;
          hiTail = e;
        }
        e = next;
      } while (e !== null);
      if (loTail !== null) {
        loTail.next = null;
        tab[j] = loHead;
      }
      if (hiTail !== null) {
        hiTail.next = null;
        tab[j + oldCap] = hiHead;
      }
    }
    return tab;
  }
  node(k) {
    const tab = this.t;
    if (tab === null) return null;
    let h = $hash(k);
    h ^= h >>> 16;
    let e = tab[h & (tab.length - 1)];
    while (e !== null) {
      if (e.h === h && (e.k === k || $eq(k, e.k))) return e;
      e = e.next;
    }
    return null;
  }
  get(k) {
    const e = this.node(k);
    return e === null ? null : e.v;
  }
  containsKey(k) { return this.node(k) !== null; }
  link() {}
  unlink() {}
  put(k, v) {
    let tab = this.t;
    if (tab === null) tab = this.resize();
    let h = $hash(k);
    h ^= h >>> 16;
    const i = h & (tab.length - 1);
    let p = tab[i];
    if (p === null) {
      this.link((tab[i] = new $HNode(h, k, v)));
    } else {
      for (let bin = 0; ; bin++) {
        if (p.h === h && (p.k === k || $eq(k, p.k))) {
          const old = p.v;
          p.v = v;
          return old;
        }
        if (p.next === null) {
          this.link((p.next = new $HNode(h, k, v)));
          // The JDK grows a small table instead of turning a long bucket into a tree.
          if (bin >= 7 && this.t.length < 64) this.resize();
          break;
        }
        p = p.next;
      }
    }
    this.mc++;
    if (++this.n > this.thr) this.resize();
    return null;
  }
  putAll(src) {
    if (src === null) $npe();
    const s = src.size();
    if (s === 0) return;
    if (this.t === null) {
      const ft = Math.fround(Math.fround(s / 0.75) + 1);
      const t = ft < 1073741824 ? Math.trunc(ft) : 1073741824;
      if (t > this.thr) this.thr = $tableSizeFor(t);
    } else {
      while (s > this.thr && this.t.length < 1073741824) this.resize();
    }
    for (const it = src.entryIterator(); it.hasNext();) {
      const e = it.next();
      this.put(e.getKey(), e.getValue());
    }
  }
  remove(k) {
    const tab = this.t;
    if (tab === null) return null;
    let h = $hash(k);
    h ^= h >>> 16;
    const i = h & (tab.length - 1);
    let p = tab[i];
    let prev = null;
    while (p !== null) {
      if (p.h === h && (p.k === k || $eq(k, p.k))) {
        if (prev === null) tab[i] = p.next;
        else prev.next = p.next;
        this.mc++;
        this.n--;
        this.unlink(p);
        return p.v;
      }
      prev = p;
      p = p.next;
    }
    return null;
  }
  clear() {
    this.mc++;
    if (this.t !== null && this.n > 0) {
      this.n = 0;
      this.t.fill(null);
    }
  }
  entryIterator() { return new $HashItr(this); }
  /** How compute, computeIfAbsent and merge begin: grow the table if it is due, then look for the key in its bucket. */
  probe(k) {
    let tab = this.t;
    if (this.n > this.thr || tab === null) tab = this.resize();
    let h = $hash(k);
    h ^= h >>> 16;
    const i = h & (tab.length - 1);
    const first = tab[i];
    let old = null;
    let bin = 0;
    for (let e = first; e !== null; e = e.next) {
      if (e.h === h && (e.k === k || $eq(k, e.k))) {
        old = e;
        break;
      }
      bin++;
    }
    return { tab, h, i, first, old, bin };
  }
  /** These three methods put a new key at the front of its bucket; put() adds it at the back. The order of keys shows it. */
  insertFirst(p, k, v) {
    const node = new $HNode(p.h, k, v);
    node.next = p.first;
    p.tab[p.i] = node;
    this.link(node);
    if (p.bin >= 7 && p.tab.length < 64) this.resize();
    this.n++;
  }
  computeIfAbsent(k, f) {
    if (f === null) $npe();
    const p = this.probe(k);
    if (p.old !== null && p.old.v !== null) return p.old.v;
    const mc = this.mc;
    const v = f.apply(k);
    // Java refuses a function that changed the map while it was computing the value.
    if (mc !== this.mc) $cme();
    if (v === null) return null;
    if (p.old !== null) {
      p.old.v = v;
      return v;
    }
    this.insertFirst(p, k, v);
    this.mc = mc + 1;
    return v;
  }
  compute(k, f) {
    if (f === null) $npe();
    const p = this.probe(k);
    const mc = this.mc;
    const v = f.apply(k, p.old === null ? null : p.old.v);
    if (mc !== this.mc) $cme();
    if (p.old !== null) {
      if (v !== null) p.old.v = v;
      else this.remove(k);
    } else if (v !== null) {
      this.insertFirst(p, k, v);
      this.mc = mc + 1;
    }
    return v;
  }
  merge(k, v, f) {
    if (v === null || f === null) $npe();
    const p = this.probe(k);
    if (p.old === null) {
      this.insertFirst(p, k, v);
      this.mc++;
      return v;
    }
    let r = v;
    if (p.old.v !== null) {
      const mc = this.mc;
      r = f.apply(p.old.v, v);
      if (mc !== this.mc) $cme();
    }
    if (r !== null) p.old.v = r;
    else this.remove(k);
    return r;
  }
}
$HashMap.$jn = 'java.util.HashMap';

/** HashMap that also remembers the order keys were first put in, and iterates in that order. */
class $LinkedHashMap extends $HashMap {
  constructor() { super(); this.head = null; this.tail = null; }
  link(e) {
    const last = this.tail;
    this.tail = e;
    if (last === null) this.head = e;
    else {
      e.before = last;
      last.after = e;
    }
  }
  unlink(e) {
    const b = e.before;
    const a = e.after;
    e.before = e.after = null;
    if (b === null) this.head = a;
    else b.after = a;
    if (a === null) this.tail = b;
    else a.before = b;
  }
  clear() { super.clear(); this.head = this.tail = null; }
  entryIterator() {
    const m = this;
    let nx = this.head;
    let cur = null;
    let mc = this.mc;
    return {
      hasNext() { return nx !== null; },
      next() {
        if (m.mc !== mc) $cme();
        if (nx === null) $nsee();
        cur = nx;
        nx = nx.after;
        return cur;
      },
      remove() {
        if (cur === null) throw new $IllegalStateException().$i0();
        if (m.mc !== mc) $cme();
        m.remove(cur.k);
        cur = null;
        mc = m.mc;
      },
    };
  }
}
$LinkedHashMap.$jn = 'java.util.LinkedHashMap';

// ---- TreeMap ----

let $treapSeed = 0x9e3779b9;
function $treapPriority() {
  $treapSeed ^= $treapSeed << 13;
  $treapSeed ^= $treapSeed >>> 17;
  $treapSeed ^= $treapSeed << 5;
  return $treapSeed >>> 0;
}

class $TNode {
  constructor(k, v) { this.k = k; this.v = v; this.p = $treapPriority(); this.l = null; this.r = null; }
  getKey() { return this.k; }
  getValue() { return this.v; }
  setValue(v) { const old = this.v; this.v = v; return old; }
  toString() { return $str(this.k) + '=' + $str(this.v); }
  equals(o) { return o !== null && typeof o === 'object' && typeof o.getKey === 'function' && $eq(this.k, o.getKey()) && $eq(this.v, o.getValue()); }
  hashCode() { return $hash(this.k) ^ $hash(this.v); }
}

/**
 * A sorted map. The JDK uses a red-black tree and this uses a treap; both keep the keys in order, which is
 * all a program can see.
 */
class $TreeMap extends $AbstractMap {
  constructor(cmp) { super(); this.c = cmp; this.root = null; this.n = 0; this.mc = 0; }
  static from(m) {
    if (m === null) $npe();
    const t = new $TreeMap(m instanceof $TreeMap ? m.c : null);
    t.putAll(m);
    return t;
  }
  cmp(a, b) { return this.c === null ? $cmp(a, b) : this.c.compare(a, b); }
  comparator() { return this.c; }
  size() { return this.n; }
  find(k) {
    let t = this.root;
    while (t !== null) {
      const d = this.cmp(k, t.k);
      if (d === 0) return t;
      t = d < 0 ? t.l : t.r;
    }
    return null;
  }
  get(k) {
    if (this.root === null) { if (k === null && this.c === null) $npe(); return null; }
    const t = this.find(k);
    return t === null ? null : t.v;
  }
  containsKey(k) { return this.root !== null && this.find(k) !== null; }
  put(k, v) {
    // Even an empty TreeMap compares the key with itself, which rejects null and keys that cannot be ordered.
    if (this.root === null) this.cmp(k, k);
    const found = this.find(k);
    if (found !== null) return found.setValue(v);
    this.root = this.insert(this.root, new $TNode(k, v));
    this.n++;
    this.mc++;
    return null;
  }
  insert(t, node) {
    if (t === null) return node;
    if (this.cmp(node.k, t.k) < 0) {
      t.l = this.insert(t.l, node);
      if (t.l.p > t.p) {
        const l = t.l;
        t.l = l.r;
        l.r = t;
        return l;
      }
    } else {
      t.r = this.insert(t.r, node);
      if (t.r.p > t.p) {
        const r = t.r;
        t.r = r.l;
        r.l = t;
        return r;
      }
    }
    return t;
  }
  join(a, b) {
    if (a === null) return b;
    if (b === null) return a;
    if (a.p > b.p) {
      a.r = this.join(a.r, b);
      return a;
    }
    b.l = this.join(a, b.l);
    return b;
  }
  erase(t, k) {
    const d = this.cmp(k, t.k);
    if (d === 0) return this.join(t.l, t.r);
    if (d < 0) t.l = this.erase(t.l, k);
    else t.r = this.erase(t.r, k);
    return t;
  }
  remove(k) {
    if (this.root === null) return null;
    const found = this.find(k);
    if (found === null) return null;
    this.root = this.erase(this.root, k);
    this.n--;
    this.mc++;
    return found.v;
  }
  clear() { this.root = null; this.n = 0; this.mc++; }
  firstNode() {
    let t = this.root;
    if (t === null) return null;
    while (t.l !== null) t = t.l;
    return t;
  }
  lastNode() {
    let t = this.root;
    if (t === null) return null;
    while (t.r !== null) t = t.r;
    return t;
  }
  /** The nearest node on one side of `k`. `below` picks the side, `inclusive` whether `k` itself counts. */
  near(k, below, inclusive) {
    let t = this.root;
    let best = null;
    while (t !== null) {
      const d = this.cmp(k, t.k);
      if (d === 0 && inclusive) return t;
      if (below ? d > 0 : d < 0) {
        best = t;
        t = below ? t.r : t.l;
      } else {
        t = below ? t.l : t.r;
      }
    }
    return best;
  }
  snap(t) { return t === null ? null : new $SimpleEntry(t.k, t.v); }
  key(t) { return t === null ? null : t.k; }
  firstKey() { const t = this.firstNode(); if (t === null) $nsee(); return t.k; }
  lastKey() { const t = this.lastNode(); if (t === null) $nsee(); return t.k; }
  firstEntry() { return this.snap(this.firstNode()); }
  lastEntry() { return this.snap(this.lastNode()); }
  floorKey(k) { return this.key(this.near(k, true, true)); }
  ceilingKey(k) { return this.key(this.near(k, false, true)); }
  lowerKey(k) { return this.key(this.near(k, true, false)); }
  higherKey(k) { return this.key(this.near(k, false, false)); }
  floorEntry(k) { return this.snap(this.near(k, true, true)); }
  ceilingEntry(k) { return this.snap(this.near(k, false, true)); }
  lowerEntry(k) { return this.snap(this.near(k, true, false)); }
  higherEntry(k) { return this.snap(this.near(k, false, false)); }
  pollFirstEntry() {
    const t = this.firstNode();
    if (t === null) return null;
    this.remove(t.k);
    return this.snap(t);
  }
  pollLastEntry() {
    const t = this.lastNode();
    if (t === null) return null;
    this.remove(t.k);
    return this.snap(t);
  }
  entryIterator() { return this.walk(false); }
  walk(backwards) {
    const m = this;
    let nx = backwards ? this.lastNode() : this.firstNode();
    let cur = null;
    let mc = this.mc;
    return {
      hasNext() { return nx !== null; },
      next() {
        if (m.mc !== mc) $cme();
        if (nx === null) $nsee();
        cur = nx;
        nx = m.near(cur.k, backwards, false);
        return cur;
      },
      remove() {
        if (cur === null) throw new $IllegalStateException().$i0();
        if (m.mc !== mc) $cme();
        m.remove(cur.k);
        cur = null;
        mc = m.mc;
      },
    };
  }
  /** A live view of the keys between two bounds, given in this map's own order. */
  sub(from, fromInclusive, hasFrom, to, toInclusive, hasTo) {
    return new $NavView(this, from, fromInclusive, hasFrom, to, toInclusive, hasTo, false);
  }
  headMap1(to) { return this.sub(null, false, false, to, false, true); }
  headMap2(to, inclusive) { return this.sub(null, false, false, to, inclusive, true); }
  tailMap1(from) { return this.sub(from, true, true, null, false, false); }
  tailMap2(from, inclusive) { return this.sub(from, inclusive, true, null, false, false); }
  subMap2(from, to) {
    if (this.cmp(from, to) > 0) $iae('fromKey > toKey');
    return this.sub(from, true, true, to, false, true);
  }
  subMap4(from, fromInclusive, to, toInclusive) {
    if (this.cmp(from, to) > 0) $iae('fromKey > toKey');
    return this.sub(from, fromInclusive, true, to, toInclusive, true);
  }
  descendingMap() { return new $NavView(this, null, false, false, null, false, false, true); }
  navigableKeySet() { return $TreeSet.over(this); }
  descendingKeySet() { return $TreeSet.over(this.descendingMap()); }
}
$TreeMap.$jn = 'java.util.TreeMap';

/**
 * A window onto a TreeMap: a range of its keys, read forwards or backwards. It is what headMap, tailMap,
 * subMap and descendingMap return, and like theirs it is live: a change on either side shows on the other.
 * It only replaces the few methods TreeMap builds everything else from.
 */
class $NavView extends $TreeMap {
  constructor(base, lo, loInclusive, hasLo, hi, hiInclusive, hasHi, descending) {
    super(null);
    this.base = base;
    this.lo = lo;
    this.loInc = loInclusive;
    this.hasLo = hasLo;
    this.hi = hi;
    this.hiInc = hiInclusive;
    this.hasHi = hasHi;
    this.desc = descending;
  }
  // The size, the root, the comparator and the change count belong to the base map. The getters read them
  // from there; the empty setters take the assignments TreeMap's constructor makes, so no copy is kept here.
  get mc() { return this.base.mc; }
  set mc(v) {}
  get n() { return this.size(); }
  set n(v) {}
  get root() { return this.firstNode(); }
  set root(v) {}
  get c() {
    const base = this.base;
    return this.desc ? { compare(a, b) { return base.cmp(b, a); } } : base.c;
  }
  set c(v) {}
  cmp(a, b) { return this.desc ? this.base.cmp(b, a) : this.base.cmp(a, b); }
  tooLow(k) {
    if (!this.hasLo) return false;
    const d = this.base.cmp(k, this.lo);
    return d < 0 || (d === 0 && !this.loInc);
  }
  tooHigh(k) {
    if (!this.hasHi) return false;
    const d = this.base.cmp(k, this.hi);
    return d > 0 || (d === 0 && !this.hiInc);
  }
  inRange(k) { return !this.tooLow(k) && !this.tooHigh(k); }
  lowest() {
    const t = this.hasLo ? this.base.near(this.lo, false, this.loInc) : this.base.firstNode();
    return t === null || this.tooHigh(t.k) ? null : t;
  }
  highest() {
    const t = this.hasHi ? this.base.near(this.hi, true, this.hiInc) : this.base.lastNode();
    return t === null || this.tooLow(t.k) ? null : t;
  }
  firstNode() { return this.desc ? this.highest() : this.lowest(); }
  lastNode() { return this.desc ? this.lowest() : this.highest(); }
  near(k, below, inclusive) {
    // `below` is in this view's order; a descending view searches the base map the other way.
    if (this.desc ? !below : below) {
      if (this.tooHigh(k)) return this.highest();
      const t = this.base.near(k, true, inclusive);
      return t === null || this.tooLow(t.k) ? null : t;
    }
    if (this.tooLow(k)) return this.lowest();
    const t = this.base.near(k, false, inclusive);
    return t === null || this.tooHigh(t.k) ? null : t;
  }
  size() {
    let count = 0;
    for (let t = this.firstNode(); t !== null; t = this.near(t.k, false, false)) count++;
    return count;
  }
  find(k) { return this.inRange(k) ? this.base.find(k) : null; }
  get(k) {
    const t = this.find(k);
    return t === null ? null : t.v;
  }
  containsKey(k) { return this.find(k) !== null; }
  put(k, v) {
    if (!this.inRange(k)) $iae('key out of range');
    return this.base.put(k, v);
  }
  remove(k) { return this.inRange(k) ? this.base.remove(k) : null; }
  clear() {
    for (const it = this.entryIterator(); it.hasNext();) {
      it.next();
      it.remove();
    }
  }
  sub(from, fromInclusive, hasFrom, to, toInclusive, hasTo) {
    const within = (k) => !(this.hasLo && this.base.cmp(k, this.lo) < 0) && !(this.hasHi && this.base.cmp(k, this.hi) > 0);
    if ((hasFrom && !within(from)) || (hasTo && !within(to))) $iae('key out of range');
    // The bounds arrive in this view's order. In the base map's order a descending view starts at its high end.
    const low = this.desc ? [to, toInclusive, hasTo] : [from, fromInclusive, hasFrom];
    const high = this.desc ? [from, fromInclusive, hasFrom] : [to, toInclusive, hasTo];
    const lo = low[2] ? low : [this.lo, this.loInc, this.hasLo];
    const hi = high[2] ? high : [this.hi, this.hiInc, this.hasHi];
    return new $NavView(this.base, lo[0], lo[1], lo[2], hi[0], hi[1], hi[2], this.desc);
  }
  descendingMap() { return new $NavView(this.base, this.lo, this.loInc, this.hasLo, this.hi, this.hiInc, this.hasHi, !this.desc); }
}

// ---- sets ----

class $HashSet extends $AbstractSet {
  constructor() { super(); this.m = this.makeMap(); }
  makeMap() { return new $HashMap(); }
  static cap(c) {
    const s = new this();
    s.m = s.m.constructor.cap(c);
    return s;
  }
  static from(c) {
    if (c === null) $npe();
    const s = new this();
    s.m = s.m.constructor.cap(Math.max(Math.trunc(Math.fround(c.size() / 0.75)) + 1, 16));
    s.addAll(c);
    return s;
  }
  get mc() { return this.m.mc; }
  size() { return this.m.n; }
  isEmpty() { return this.m.n === 0; }
  contains(o) { return this.m.containsKey(o); }
  add(e) { return this.m.put(e, true) === null; }
  remove(o) { return this.m.remove(o) === true; }
  clear() { this.m.clear(); }
  iterator() {
    const it = this.m.entryIterator();
    return { hasNext() { return it.hasNext(); }, next() { return it.next().k; }, remove() { it.remove(); } };
  }
}
$HashSet.$jn = 'java.util.HashSet';

class $LinkedHashSet extends $HashSet {
  makeMap() { return new $LinkedHashMap(); }
}
$LinkedHashSet.$jn = 'java.util.LinkedHashSet';

class $TreeSet extends $AbstractSet {
  constructor(cmp) { super(); this.m = new $TreeMap(cmp); }
  static from(c) {
    if (c === null) $npe();
    const s = new $TreeSet(c instanceof $TreeSet ? c.m.c : null);
    s.addAll(c);
    return s;
  }
  /** A set that shows the keys of a sorted map, or of a view of one, and stays in step with it. */
  static over(map) {
    const s = new $TreeSet(null);
    s.m = map;
    return s;
  }
  get mc() { return this.m.mc; }
  comparator() { return this.m.c; }
  size() { return this.m.n; }
  isEmpty() { return this.m.n === 0; }
  contains(o) { return this.m.containsKey(o); }
  add(e) { return this.m.put(e, true) === null; }
  remove(o) { return this.m.remove(o) === true; }
  clear() { this.m.clear(); }
  first() { return this.m.firstKey(); }
  last() { return this.m.lastKey(); }
  floor(e) { return this.m.floorKey(e); }
  ceiling(e) { return this.m.ceilingKey(e); }
  lower(e) { return this.m.lowerKey(e); }
  higher(e) { return this.m.higherKey(e); }
  pollFirst() { const e = this.m.pollFirstEntry(); return e === null ? null : e.k; }
  pollLast() { const e = this.m.pollLastEntry(); return e === null ? null : e.k; }
  headSet1(to) { return $TreeSet.over(this.m.headMap1(to)); }
  headSet2(to, inclusive) { return $TreeSet.over(this.m.headMap2(to, inclusive)); }
  tailSet1(from) { return $TreeSet.over(this.m.tailMap1(from)); }
  tailSet2(from, inclusive) { return $TreeSet.over(this.m.tailMap2(from, inclusive)); }
  subSet2(from, to) { return $TreeSet.over(this.m.subMap2(from, to)); }
  subSet4(from, fromInclusive, to, toInclusive) { return $TreeSet.over(this.m.subMap4(from, fromInclusive, to, toInclusive)); }
  descendingSet() { return $TreeSet.over(this.m.descendingMap()); }
  keysOf(it) { return { hasNext() { return it.hasNext(); }, next() { return it.next().k; }, remove() { it.remove(); } }; }
  iterator() { return this.keysOf(this.m.walk(false)); }
  descendingIterator() { return this.keysOf(this.m.walk(true)); }
}
$TreeSet.$jn = 'java.util.TreeSet';

/** A set or collection that can be read and not changed. */
class $UnmodSet extends $AbstractSet {
  constructor(s) { super(); this.s = s; }
  size() { return this.s.size(); }
  contains(o) { return this.s.contains(o); }
  iterator() { return new $ReadItr(this.s.iterator()); }
  add() { return $uoe(); }
  remove() { return $uoe(); }
  addAll() { return $uoe(); }
  removeAll() { return $uoe(); }
  retainAll() { return $uoe(); }
  removeIf() { return $uoe(); }
  clear() { return $uoe(); }
}

class $UnmodMap extends $AbstractMap {
  constructor(m) { super(); this.m = m; }
  size() { return this.m.size(); }
  get(k) { return this.m.get(k); }
  containsKey(k) { return this.m.containsKey(k); }
  entryIterator() { return new $ReadItr(this.m.entryIterator()); }
  put() { return $uoe(); }
  remove() { return $uoe(); }
  clear() { return $uoe(); }
  putAll() { return $uoe(); }
  putIfAbsent() { return $uoe(); }
  computeIfAbsent() { return $uoe(); }
  computeIfPresent() { return $uoe(); }
  compute() { return $uoe(); }
  merge() { return $uoe(); }
  replaceAll() { return $uoe(); }
  replace() { return $uoe(); }
  replace3() { return $uoe(); }
  remove2() { return $uoe(); }
}

const $Set = {
  of(items) {
    const s = new $HashSet();
    for (const x of items) {
      if (x === null) $npe();
      if (!s.add(x)) $iae('duplicate element: ' + $str(x));
    }
    return new $UnmodSet(s);
  },
  copyOf(c) {
    const s = new $HashSet();
    for (const x of c.toArray()) {
      if (x === null) $npe();
      s.add(x);
    }
    return new $UnmodSet(s);
  },
  imm(items) {
    const s = new $HashSet();
    for (const x of items) s.add(x);
    return new $UnmodSet(s);
  },
};

const $Map = {
  /** Map.of(k1, v1, k2, v2, ...). */
  of(pairs) {
    if (pairs.length % 2 !== 0) $iae('Map.of needs a value for every key');
    const m = new $HashMap();
    for (let i = 0; i < pairs.length; i += 2) {
      if (pairs[i] === null || pairs[i + 1] === null) $npe();
      if (m.containsKey(pairs[i])) $iae('duplicate key: ' + $str(pairs[i]));
      m.put(pairs[i], pairs[i + 1]);
    }
    return new $UnmodMap(m);
  },
  copyOf(src) { return new $UnmodMap($HashMap.from(src)); },
  imm(pairs) {
    const m = new $HashMap();
    for (let i = 0; i < pairs.length; i += 2) m.put(pairs[i], pairs[i + 1]);
    return new $UnmodMap(m);
  },
};

// ---- comparators and functions ----

const $NATURAL = { compare(a, b) { return $cmp(a, b); } };
const $REVERSE = { compare(a, b) { return $cmp(b, a); } };
const $Comparator = {
  naturalOrder() { return $NATURAL; },
  reverseOrder() { return $REVERSE; },
  reversed(c) { return { compare(a, b) { return c.compare(b, a); } }; },
  then(c, d) {
    return { compare(a, b) { const r = c.compare(a, b); return r !== 0 ? r : d.compare(a, b); } };
  },
  comparing(f) { return { compare(a, b) { return $cmp(f.apply(a), f.apply(b)); } }; },
  comparing2(f, c) { return { compare(a, b) { return c.compare(f.apply(a), f.apply(b)); } }; },
  comparingInt(f) {
    return { compare(a, b) { const x = f.applyAsInt(a); const y = f.applyAsInt(b); return x < y ? -1 : x > y ? 1 : 0; } };
  },
  comparingLong(f) {
    return { compare(a, b) { const x = f.applyAsLong(a); const y = f.applyAsLong(b); return x < y ? -1 : x > y ? 1 : 0; } };
  },
  comparingDouble(f) { return { compare(a, b) { return $Double.compare(f.applyAsDouble(a), f.applyAsDouble(b)); } }; },
  entryByKey() { return { compare(a, b) { return $cmp(a.getKey(), b.getKey()); } }; },
  entryByValue() { return { compare(a, b) { return $cmp(a.getValue(), b.getValue()); } }; },
};

const $fn = {
  andThen(f, g) { return { apply(x) { return g.apply(f.apply(x)); } }; },
  biAndThen(f, g) { return { apply(a, b) { return g.apply(f.apply(a, b)); } }; },
  identity() { return { apply(x) { return x; } }; },
  negate(p) { return { test(x) { return !p.test(x); } }; },
  and(p, q) { return { test(x) { return p.test(x) && q.test(x); } }; },
  or(p, q) { return { test(x) { return p.test(x) || q.test(x); } }; },
};

// ---- Arrays and Collections ----

function $rangeCheck(length, from, to) {
  if (from > to) $iae('fromIndex(' + from + ') > toIndex(' + to + ')');
  if (from < 0) throw new $ArrayIndexOutOfBoundsException().$i1('Array index out of range: ' + from);
  if (to > length) throw new $ArrayIndexOutOfBoundsException().$i1('Array index out of range: ' + to);
}

function $elemText(a, i) {
  const x = a[i];
  if (a instanceof Uint16Array) return String.fromCharCode(x);
  if (a instanceof Float64Array) return $dstr(x);
  return ArrayBuffer.isView(a) ? String(x) : $str(x);
}

function $elemHash(a, i) {
  const x = a[i];
  return a instanceof Float64Array ? $Double.hash(x) : $hash(x);
}

function $longRange(a, from, to) {
  $rangeCheck(a.length, from, to);
  const part = a.slice(from, to).sort($lcmp);
  for (let i = 0; i < part.length; i++) a[from + i] = part[i];
}

const $Arrays = {
  sortP(a) { a.sort(); },
  // A long[] is a plain array of numbers and BigInts, so it needs its own versions of what a typed array does by itself.
  sortJ(a) { a.sort($lcmp); },
  sortJR(a, from, to) { $longRange(a, from, to); },
  copyOfJ(a, n) {
    if (n < 0) $nase(n);
    const b = a.slice(0, n);
    while (b.length < n) b.push(0);
    return b;
  },
  copyOfRangeJ(a, from, to) {
    if (from > to) $iae(from + ' > ' + to);
    if (from < 0 || from > a.length) throw new $ArrayIndexOutOfBoundsException().$i1('Array index out of range: ' + from);
    const b = a.slice(from, Math.min(to, a.length));
    while (b.length < to - from) b.push(0);
    return b;
  },
  hashCodeJ(a) {
    if (a === null) return 0;
    let h = 1;
    for (let i = 0; i < a.length; i++) h = (Math.imul(31, h) + $lhash(a[i])) | 0;
    return h;
  },
  binarySearchJ(a, from, to, key) {
    $rangeCheck(a.length, from, to);
    let lo = from;
    let hi = to - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      const x = a[mid];
      if (x < key) lo = mid + 1;
      else if (x > key) hi = mid - 1;
      else return mid;
    }
    return -(lo + 1);
  },
  binarySearchAllJ(a, key) { return $Arrays.binarySearchJ(a, 0, a.length, key); },
  sortPR(a, from, to) { $rangeCheck(a.length, from, to); a.subarray(from, to).sort(); },
  sortO(a, c) { $sortObjects(a, c); },
  sortOR(a, from, to, c) {
    $rangeCheck(a.length, from, to);
    const part = a.slice(from, to);
    $sortObjects(part, c);
    for (let i = 0; i < part.length; i++) a[from + i] = part[i];
  },
  fill(a, v) { a.fill(v); },
  fillR(a, from, to, v) { $rangeCheck(a.length, from, to); a.fill(v, from, to); },
  copyOf(a, n) {
    if (n < 0) $nase(n);
    if (ArrayBuffer.isView(a)) {
      const b = new a.constructor(n);
      b.set(n < a.length ? a.subarray(0, n) : a);
      return b;
    }
    const b = a.slice(0, n);
    while (b.length < n) b.push(null);
    return b;
  },
  copyOfZ(a, n) {
    if (n < 0) $nase(n);
    const b = a.slice(0, n);
    while (b.length < n) b.push(false);
    return b;
  },
  copyOfRange(a, from, to) {
    if (from > to) $iae(from + ' > ' + to);
    if (from < 0 || from > a.length) throw new $ArrayIndexOutOfBoundsException().$i1('Array index out of range: ' + from);
    const end = Math.min(to, a.length);
    if (ArrayBuffer.isView(a)) {
      const b = new a.constructor(to - from);
      b.set(a.subarray(from, end));
      return b;
    }
    const b = a.slice(from, end);
    while (b.length < to - from) b.push(null);
    return b;
  },
  copyOfRangeZ(a, from, to) {
    if (from > to) $iae(from + ' > ' + to);
    if (from < 0 || from > a.length) throw new $ArrayIndexOutOfBoundsException().$i1('Array index out of range: ' + from);
    const b = a.slice(from, Math.min(to, a.length));
    while (b.length < to - from) b.push(false);
    return b;
  },
  toString(a) {
    if (a === null) return 'null';
    let s = '[';
    for (let i = 0; i < a.length; i++) s += (i > 0 ? ', ' : '') + $elemText(a, i);
    return s + ']';
  },
  deepToString(a) {
    if (a === null) return 'null';
    let s = '[';
    for (let i = 0; i < a.length; i++) {
      const x = a[i];
      s += (i > 0 ? ', ' : '') + (ArrayBuffer.isView(x) ? $Arrays.toString(x) : Array.isArray(x) ? $Arrays.deepToString(x) : $str(x));
    }
    return s + ']';
  },
  equals(a, b) {
    if (a === b) return true;
    if (a === null || b === null || a.length !== b.length) return false;
    const plain = !ArrayBuffer.isView(a);
    const real = a instanceof Float64Array;
    for (let i = 0; i < a.length; i++) {
      if (plain ? !$eq(a[i], b[i]) : real ? $Double.compare(a[i], b[i]) !== 0 : a[i] !== b[i]) return false;
    }
    return true;
  },
  deepEquals(a, b) {
    if (a === b) return true;
    if (a === null || b === null || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      const x = a[i];
      const y = b[i];
      if ($isJavaArray(x) && $isJavaArray(y)) {
        if (!(Array.isArray(x) && Array.isArray(y) ? $Arrays.deepEquals(x, y) : $Arrays.equals(x, y))) return false;
      } else if (!$eq(x, y)) return false;
    }
    return true;
  },
  hashCode(a) {
    if (a === null) return 0;
    let h = 1;
    for (let i = 0; i < a.length; i++) h = (Math.imul(31, h) + $elemHash(a, i)) | 0;
    return h;
  },
  deepHashCode(a) {
    if (a === null) return 0;
    let h = 1;
    for (let i = 0; i < a.length; i++) {
      const x = a[i];
      const e = Array.isArray(x) ? $Arrays.deepHashCode(x) : ArrayBuffer.isView(x) ? $Arrays.hashCode(x) : $hash(x);
      h = (Math.imul(31, h) + e) | 0;
    }
    return h;
  },
  asList(a) { return new $ArraysList(a); },
  binarySearch(a, from, to, key, c) {
    $rangeCheck(a.length, from, to);
    const real = a instanceof Float64Array;
    const plain = !ArrayBuffer.isView(a);
    let lo = from;
    let hi = to - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      const x = a[mid];
      const d = plain ? (c === null ? $cmp(x, key) : c.compare(x, key)) : real ? $Double.compare(x, key) : x < key ? -1 : x > key ? 1 : 0;
      if (d < 0) lo = mid + 1;
      else if (d > 0) hi = mid - 1;
      else return mid;
    }
    return -(lo + 1);
  },
  binarySearchAll(a, key, c) { return $Arrays.binarySearch(a, 0, a.length, key, c); },
  setAll(a, f) { for (let i = 0; i < a.length; i++) a[i] = f.applyAsInt(i); },
};

const $Collections = {
  sort(l, c) { l.sort(c); },
  reverse(l) {
    for (let i = 0, j = l.size() - 1; i < j; i++, j--) {
      const t = l.get(i);
      l.set(i, l.get(j));
      l.set(j, t);
    }
  },
  shuffle(l) {
    for (let i = l.size() - 1; i > 0; i--) $Collections.swap(l, i, Math.floor(Math.random() * (i + 1)));
  },
  swap(l, i, j) { l.set(i, l.set(j, l.get(i))); },
  rotate(l, d) {
    const n = l.size();
    if (n === 0) return;
    d = ((d % n) + n) % n;
    if (d === 0) return;
    const a = l.toArray();
    for (let i = 0; i < n; i++) l.set((i + d) % n, a[i]);
  },
  fill(l, v) { for (let i = 0, n = l.size(); i < n; i++) l.set(i, v); },
  max(c, cmp) {
    const it = c.iterator();
    if (!it.hasNext()) $nsee();
    let best = it.next();
    while (it.hasNext()) {
      const x = it.next();
      if ((cmp === null ? $cmp(x, best) : cmp.compare(x, best)) > 0) best = x;
    }
    return best;
  },
  min(c, cmp) {
    const it = c.iterator();
    if (!it.hasNext()) $nsee();
    let best = it.next();
    while (it.hasNext()) {
      const x = it.next();
      if ((cmp === null ? $cmp(x, best) : cmp.compare(x, best)) < 0) best = x;
    }
    return best;
  },
  frequency(c, o) {
    let count = 0;
    for (const it = c.iterator(); it.hasNext();) if ($eq(o, it.next())) count++;
    return count;
  },
  disjoint(a, b) {
    for (const it = a.iterator(); it.hasNext();) if (b.contains(it.next())) return false;
    return true;
  },
  nCopies(n, v) {
    if (n < 0) $iae('List length = ' + n);
    return new $ImmList(new Array(n).fill(v), true);
  },
  addAll(c, items) {
    let changed = false;
    for (const x of items) if (c.add(x)) changed = true;
    return changed;
  },
  unmodifiableList(l) { if (l === null) $npe(); return new $UnmodList(l); },
  unmodifiableSet(s) { if (s === null) $npe(); return new $UnmodSet(s); },
  unmodifiableCollection(c) { if (c === null) $npe(); return new $UnmodSet(c); },
  unmodifiableMap(m) { if (m === null) $npe(); return new $UnmodMap(m); },
  binarySearch(l, key, c) {
    let lo = 0;
    let hi = l.size() - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      const x = l.get(mid);
      const d = c === null ? $cmp(x, key) : c.compare(x, key);
      if (d < 0) lo = mid + 1;
      else if (d > 0) hi = mid - 1;
      else return mid;
    }
    return -(lo + 1);
  },
};

// ---- streams (the small part interview code uses) ----

function $noValue() { throw new $NoSuchElementException().$i1('No value present'); }

class $OptionalInt {
  constructor(has, v) { this.has = has; this.v = v; }
  getAsInt() { if (!this.has) $noValue(); return this.v; }
  isPresent() { return this.has; }
  isEmpty() { return !this.has; }
  orElse(d) { return this.has ? this.v : d; }
  toString() { return this.has ? 'OptionalInt[' + this.v + ']' : 'OptionalInt.empty'; }
}

class $OptionalDouble {
  constructor(has, v) { this.has = has; this.v = v; }
  getAsDouble() { if (!this.has) $noValue(); return this.v; }
  isPresent() { return this.has; }
  isEmpty() { return !this.has; }
  orElse(d) { return this.has ? this.v : d; }
  toString() { return this.has ? 'OptionalDouble[' + $dstr(this.v) + ']' : 'OptionalDouble.empty'; }
}

class $Optional {
  constructor(has, v) { this.has = has; this.v = v; }
  get() { if (!this.has) $noValue(); return this.v; }
  isPresent() { return this.has; }
  isEmpty() { return !this.has; }
  orElse(d) { return this.has ? this.v : d; }
  toString() { return this.has ? 'Optional[' + $str(this.v) + ']' : 'Optional.empty'; }
}

class $IntStream {
  /** @param {number[]} a The values, in a plain array this stream owns. */
  constructor(a) { this.a = a; }
  static of(values) { return new $IntStream(Array.from(values)); }
  static range(from, to) {
    const a = [];
    for (let i = from; i < to; i++) a.push(i);
    return new $IntStream(a);
  }
  sum() {
    let s = 0;
    for (const x of this.a) s = (s + x) | 0;
    return s;
  }
  max() {
    if (this.a.length === 0) return new $OptionalInt(false, 0);
    let m = this.a[0];
    for (const x of this.a) if (x > m) m = x;
    return new $OptionalInt(true, m);
  }
  min() {
    if (this.a.length === 0) return new $OptionalInt(false, 0);
    let m = this.a[0];
    for (const x of this.a) if (x < m) m = x;
    return new $OptionalInt(true, m);
  }
  average() {
    if (this.a.length === 0) return new $OptionalDouble(false, 0);
    let s = 0;
    for (const x of this.a) s += x;
    return new $OptionalDouble(true, s / this.a.length);
  }
  count() { return this.a.length; }
  toArray() { return Int32Array.from(this.a); }
  boxed() { return new $Stream(this.a.slice()); }
  map(f) { return new $IntStream(this.a.map((x) => f.applyAsInt(x))); }
  filter(p) { return new $IntStream(this.a.filter((x) => p.test(x))); }
  mapToObj(f) { return new $Stream(this.a.map((x) => f.apply(x))); }
  forEach(c) { for (const x of this.a) c.accept(x); }
  sorted() { return new $IntStream(this.a.slice().sort((x, y) => x - y)); }
  distinct() { return new $IntStream(Array.from(new Set(this.a))); }
  limit(n) { return new $IntStream(this.a.slice(0, Number(n))); }
  skip(n) { return new $IntStream(this.a.slice(Number(n))); }
  anyMatch(p) { return this.a.some((x) => p.test(x)); }
  allMatch(p) { return this.a.every((x) => p.test(x)); }
  noneMatch(p) { return !this.a.some((x) => p.test(x)); }
  reduce(identity, op) {
    let r = identity;
    for (const x of this.a) r = op.applyAsInt(r, x);
    return r;
  }
}

class $Stream {
  /** @param {unknown[]} a The elements, in a plain array this stream owns. */
  constructor(a) { this.a = a; }
  static of(values) { return new $Stream(Array.from(values)); }
  map(f) { return new $Stream(this.a.map((x) => f.apply(x))); }
  filter(p) { return new $Stream(this.a.filter((x) => p.test(x))); }
  mapToInt(f) { return new $IntStream(this.a.map((x) => f.applyAsInt(x))); }
  sorted0() { const b = this.a.slice(); $sortObjects(b, null); return new $Stream(b); }
  sorted(c) { const b = this.a.slice(); $sortObjects(b, c); return new $Stream(b); }
  distinct() {
    const seen = new $LinkedHashSet();
    for (const x of this.a) seen.add(x);
    return new $Stream(seen.toArray());
  }
  limit(n) { return new $Stream(this.a.slice(0, Number(n))); }
  skip(n) { return new $Stream(this.a.slice(Number(n))); }
  count() { return this.a.length; }
  forEach(c) { for (const x of this.a) c.accept(x); }
  toArray() { return this.a.slice(); }
  toArrayGen(f) {
    const out = f.apply(this.a.length);
    for (let i = 0; i < this.a.length; i++) out[i] = this.a[i];
    return out;
  }
  collect(collector) { return collector.finish(this.a); }
  toList() { return new $ImmList(this.a.slice(), true); }
  anyMatch(p) { return this.a.some((x) => p.test(x)); }
  allMatch(p) { return this.a.every((x) => p.test(x)); }
  noneMatch(p) { return !this.a.some((x) => p.test(x)); }
  findFirst() { return this.a.length === 0 ? new $Optional(false, null) : new $Optional(true, this.a[0]); }
  max(c) {
    if (this.a.length === 0) return new $Optional(false, null);
    let m = this.a[0];
    for (const x of this.a) if (c.compare(x, m) > 0) m = x;
    return new $Optional(true, m);
  }
  min(c) {
    if (this.a.length === 0) return new $Optional(false, null);
    let m = this.a[0];
    for (const x of this.a) if (c.compare(x, m) < 0) m = x;
    return new $Optional(true, m);
  }
  reduce(identity, op) {
    let r = identity;
    for (const x of this.a) r = op.apply(r, x);
    return r;
  }
}

const $Collectors = {
  toList() { return { finish(a) { return $ArrayList.wrap(a.slice()); } }; },
  toSet() {
    return {
      finish(a) {
        const s = new $HashSet();
        for (const x of a) s.add(x);
        return s;
      },
    };
  },
  joining(sep, prefix, suffix) { return { finish(a) { return prefix + a.map($str).join(sep) + suffix; } }; },
  counting() { return { finish(a) { return BigInt(a.length); } }; },
  /** Groups in a HashMap, keeping each group's elements in the order they arrived, then finishes each group with `down`. */
  groupingBy(classify, down) {
    const fresh = { apply() { return []; } };
    return {
      finish(a) {
        const groups = new $HashMap();
        for (const x of a) {
          const key = classify.apply(x);
          if (key === null) throw new $NullPointerException().$i1('element cannot be mapped to a null key');
          // computeIfAbsent, as in the JDK: it puts a new key at the head of its bucket, which decides the order printed.
          groups.computeIfAbsent(key, fresh).push(x);
        }
        // The JDK finishes each group inside the same map, so the keys keep the order they were first seen in.
        for (const it = groups.entryIterator(); it.hasNext();) {
          const e = it.next();
          e.setValue(down.finish(e.getValue()));
        }
        return groups;
      },
    };
  },
  toMap(keyOf, valueOf, merge) {
    return {
      finish(a) {
        const out = new $HashMap();
        for (const x of a) {
          const key = keyOf.apply(x);
          const value = valueOf.apply(x);
          if (value === null) $npe();
          if (merge !== null) {
            out.merge(key, value, merge);
            continue;
          }
          const had = out.putIfAbsent(key, value);
          if (had !== null) throw new $IllegalStateException().$i1('Duplicate key ' + $str(key) + ' (attempted merging values ' + $str(had) + ' and ' + $str(value) + ')');
        }
        return out;
      },
    };
  },
};

// ---- java.util.Random, with the JDK's generator so a seeded sequence is the same ----

class $Random extends $Object {
  constructor(seed) {
    super();
    const s = BigInt(seed === null ? Math.floor(Math.random() * 281474976710656) : seed);
    this.s = (s ^ 0x5deece66dn) & 0xffffffffffffn;
  }
  bits(n) {
    this.s = (this.s * 0x5deece66dn + 0xbn) & 0xffffffffffffn;
    return Number(BigInt.asIntN(32, this.s >> BigInt(48 - n)));
  }
  nextInt0() { return this.bits(32); }
  nextInt1(bound) {
    if (bound <= 0) $iae('bound must be positive');
    let r = this.bits(31);
    const m = bound - 1;
    if ((bound & m) === 0) return Number((BigInt(bound) * BigInt(r)) >> 31n);
    for (let u = r; ((u - (r = u % bound) + m) | 0) < 0; u = this.bits(31));
    return r;
  }
  nextInt2(origin, bound) {
    if (origin >= bound) $iae('bound must be greater than origin');
    return (origin + this.nextInt1(bound - origin)) | 0;
  }
  nextLong() { return $lwrap((BigInt(this.bits(32)) << 32n) + BigInt(this.bits(32))); }
  nextDouble() { return (this.bits(26) * 134217728 + this.bits(27)) / 9007199254740992; }
  nextBoolean() { return this.bits(1) !== 0; }
}
$Random.$jn = 'java.util.Random';
