// A queue that always gives back the earliest event. Ties keep their order.
export class Heap {
  #a = [];
  #n = 0;
  static #before = (x, y) => x.t < y.t || (x.t === y.t && x.k < y.k);
  peek() { return this.#a[0]?.t ?? Infinity; }
  push(t, fn) {
    const a = this.#a, item = { t, k: this.#n++, fn };
    let i = a.length;
    a.push(item);
    while (i) {
      const p = (i - 1) >> 1;
      if (!Heap.#before(item, a[p])) break;
      a[i] = a[p];
      i = p;
    }
    a[i] = item;
  }
  pop() {
    const a = this.#a, top = a[0], last = a.pop();
    if (!a.length) return top;
    let i = 0;
    for (;;) {
      let c = 2 * i + 1;
      if (c >= a.length) break;
      if (c + 1 < a.length && Heap.#before(a[c + 1], a[c])) c++;
      if (Heap.#before(last, a[c])) break;
      a[i] = a[c];
      i = c;
    }
    a[i] = last;
    return top;
  }
}
