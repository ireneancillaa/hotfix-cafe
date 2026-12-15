export interface Poolable {
  active: boolean;
}

/**
 * Fixed-capacity zero-allocation object pool to eliminate GC hitches during 60 FPS swarms.
 */
export class ObjectPool<T extends Poolable> {
  public readonly items: T[];

  constructor(capacity: number, factory: () => T) {
    this.items = Array.from({ length: capacity }, () => {
      const obj = factory();
      obj.active = false;
      return obj;
    });
  }

  public acquire(): T | null {
    for (let i = 0; i < this.items.length; i++) {
      if (!this.items[i].active) {
        this.items[i].active = true;
        return this.items[i];
      }
    }
    return null;
  }

  public releaseAll(): void {
    for (let i = 0; i < this.items.length; i++) {
      this.items[i].active = false;
    }
  }
}
