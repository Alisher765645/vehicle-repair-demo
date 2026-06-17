/* store.js — слой данных: localStorage, инварианты остатков, CRUD-доступ */
(function () {
  const VRS = (window.VRS = window.VRS || {});

  VRS.DB_KEY = "vrs_demo_db_v1";

  VRS.enums = {
    carTypes: ["Грузовой", "Легковой", "Спецтехника"],
    categories: [
      "Фильтры",
      "Тормозная система",
      "Ходовая",
      "Двигатель",
      "Электрика",
      "Трансмиссия",
      "Охлаждение",
      "Прочее",
    ],
    units: ["шт.", "л.", "кг", "компл."],
    moveTypes: { in: "Приход", out: "Расход", adj: "Корректировка" },
    repTypes: { planned: "Плановая", unplanned: "Внеплановая" },
    roles: ["Администратор", "Руководитель", "Кладовщик", "Механик"],
  };

  const store = (VRS.store = {
    db: null,

    load() {
      let raw = null;
      try {
        raw = localStorage.getItem(VRS.DB_KEY);
      } catch (e) {
        raw = null;
      }
      if (raw) {
        try {
          this.db = JSON.parse(raw);
        } catch (e) {
          this.db = null;
        }
      }
      if (!this.db) {
        this.db = VRS.seed.generate();
      }
      this.recompute();
      return this.db;
    },

    save() {
      try {
        localStorage.setItem(VRS.DB_KEY, JSON.stringify(this.db));
      } catch (e) {
        /* приватный режим / переполнение — работаем из памяти */
      }
    },

    reset() {
      this.db = VRS.seed.generate();
      this.recompute();
      this.save();
      return this.db;
    },

    /* Инвариант: stock = сумма движений по запчасти (со знаком).
       Пересчитывает stock_after для каждой операции и current_stock запчасти. */
    recompute() {
      const db = this.db;
      const moves = db.movements
        .slice()
        .sort((a, b) =>
          a.date === b.date ? a.id - b.id : a.date < b.date ? -1 : 1
        );
      const running = {};
      for (const m of moves) {
        running[m.part_id] = (running[m.part_id] || 0) + m.qty;
        m.stock_after = running[m.part_id];
      }
      for (const p of db.parts) {
        p.current_stock = running[p.id] || 0;
      }
    },

    nextId(coll) {
      const arr = this.db[coll] || [];
      return arr.reduce((mx, x) => Math.max(mx, x.id), 0) + 1;
    },

    /* --- удобные геттеры --- */
    car: (id) => store.db.cars.find((c) => c.id === id),
    part: (id) => store.db.parts.find((p) => p.id === id),
    mechanic: (id) => store.db.mechanics.find((m) => m.id === id),
    supplier: (id) => store.db.suppliers.find((s) => s.id === id),

    activeReplacements() {
      return this.db.replacements.filter((r) => !r.deleted_at);
    },

    /* --- мутации --- */
    addReplacement(rec) {
      rec.id = this.nextId("replacements");
      this.db.replacements.push(rec);
      // автосписание со склада
      this.db.movements.push({
        id: this.nextId("movements"),
        date: rec.date,
        type: "out",
        part_id: rec.part_id,
        qty: -Math.abs(rec.qty),
        car_id: rec.car_id,
        supplier: null,
        mileage: rec.mileage_at_replacement,
        mechanic_id: rec.mechanic_id,
        stock_after: 0,
        note: rec.note || "",
        rep_id: rec.id,
      });
      // обновление пробега авто
      const car = this.car(rec.car_id);
      if (car && rec.mileage_at_replacement > car.current_mileage) {
        car.current_mileage = rec.mileage_at_replacement;
      }
      this.recompute();
      this.save();
      return rec;
    },

    deleteReplacement(id) {
      const r = this.db.replacements.find((x) => x.id === id);
      if (r) {
        r.deleted_at = new Date().toISOString().slice(0, 10);
        this.save(); // движение склада сохраняется (PRD §3.1, §4.2)
      }
    },

    addMovement(mv) {
      mv.id = this.nextId("movements");
      mv.stock_after = 0;
      this.db.movements.push(mv);
      this.recompute();
      this.save();
      return mv;
    },

    addPart(p) {
      p.id = this.nextId("parts");
      p.current_stock = 0;
      this.db.parts.push(p);
      this.save();
      return p;
    },

    addCar(c) {
      c.id = this.nextId("cars");
      c.created_at = new Date().toISOString().slice(0, 10);
      this.db.cars.push(c);
      this.save();
      return c;
    },

    addMechanic(m) {
      m.id = this.nextId("mechanics");
      this.db.mechanics.push(m);
      this.save();
      return m;
    },
  });
})();
