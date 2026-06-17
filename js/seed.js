/* seed.js — детерминированная генерация демо-данных */
(function () {
  const VRS = (window.VRS = window.VRS || {});

  // Детерминированный ГПСЧ (mulberry32) — данные стабильны между запусками.
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function isoDaysAgo(days) {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d.toISOString().slice(0, 10);
  }

  VRS.seed = {
    generate() {
      const r = rng(20260617);
      const ri = (min, max) => Math.floor(min + r() * (max - min + 1));
      const pick = (arr) => arr[Math.floor(r() * arr.length)];

      /* ---------- Справочники ---------- */
      const mechanicsNames = [
        "Иванов А. С.",
        "Петров В. М.",
        "Сидоренко О. И.",
        "Кузьмин Д. А.",
        "Гаврилов Р. П.",
        "Назаров Е. В.",
      ];
      const mechanics = mechanicsNames.map((name, i) => ({ id: i + 1, name }));

      const supplierNames = [
        "АвтоТрейд ООО",
        "ЗапчастьПром",
        "ТД Магистраль",
        "СеверДеталь",
      ];
      const suppliers = supplierNames.map((name, i) => ({ id: i + 1, name }));

      const carDefs = [
        ["КамАЗ-5490", "Грузовой"],
        ["МАЗ-6312", "Грузовой"],
        ["Volvo FH", "Грузовой"],
        ["ГАЗель Next", "Грузовой"],
        ["MAN TGS", "Грузовой"],
        ["Toyota Camry", "Легковой"],
        ["Skoda Octavia", "Легковой"],
        ["Lada Vesta", "Легковой"],
        ["UAZ Patriot", "Легковой"],
        ["Hyundai Solaris", "Легковой"],
        ["Экскаватор JCB", "Спецтехника"],
        ["Погрузчик Komatsu", "Спецтехника"],
        ["Кран КС-45717", "Спецтехника"],
        ["Трактор МТЗ-82", "Спецтехника"],
      ];
      const lettersRu = "АВЕКМНОРСТУХ";
      const usedPlates = new Set();
      function plate() {
        let p;
        do {
          p =
            lettersRu[ri(0, 11)] +
            String(ri(100, 999)) +
            lettersRu[ri(0, 11)] +
            lettersRu[ri(0, 11)];
        } while (usedPlates.has(p));
        usedPlates.add(p);
        return p;
      }
      const cars = carDefs.map((d, i) => {
        const type = d[1];
        const base =
          type === "Спецтехника" ? ri(2000, 9000) : ri(40000, 320000);
        return {
          id: i + 1,
          num: "ТС-" + String(101 + i),
          plate: plate(),
          type,
          model: d[0],
          current_mileage: base,
          created_at: isoDaysAgo(ri(400, 1200)),
        };
      });

      // [name, article, category, unit, min_stock, interval_km]
      const partDefs = [
        ["Масляный фильтр", "ФМ-009", "Фильтры", "шт.", 10, 10000],
        ["Воздушный фильтр", "ФВ-220", "Фильтры", "шт.", 8, 20000],
        ["Топливный фильтр", "ФТ-118", "Фильтры", "шт.", 6, 30000],
        ["Салонный фильтр", "ФС-045", "Фильтры", "шт.", 5, 15000],
        ["Колодки тормозные перед.", "ТК-310", "Тормозная система", "компл.", 6, 40000],
        ["Колодки тормозные задн.", "ТК-320", "Тормозная система", "компл.", 4, 60000],
        ["Диск тормозной", "ТД-512", "Тормозная система", "шт.", 4, 80000],
        ["Жидкость тормозная DOT-4", "ТЖ-004", "Тормозная система", "л.", 10, 40000],
        ["Амортизатор передний", "АМ-701", "Ходовая", "шт.", 4, 90000],
        ["Амортизатор задний", "АМ-702", "Ходовая", "шт.", 4, 100000],
        ["Шаровая опора", "ШО-114", "Ходовая", "шт.", 6, 70000],
        ["Наконечник рулевой", "РН-208", "Ходовая", "шт.", 6, 80000],
        ["Масло моторное 10W-40", "ММ-540", "Двигатель", "л.", 40, 10000],
        ["Ремень ГРМ", "РГ-330", "Двигатель", "шт.", 3, 60000],
        ["Свеча зажигания", "СЗ-077", "Двигатель", "шт.", 24, 30000],
        ["Помпа водяная", "ПВ-410", "Охлаждение", "шт.", 2, 90000],
        ["Термостат", "ТС-088", "Охлаждение", "шт.", 3, 80000],
        ["Антифриз G12", "АФ-012", "Охлаждение", "л.", 20, 60000],
        ["Аккумулятор 60Ah", "АКБ-060", "Электрика", "шт.", 2, 0],
        ["Лампа фары H4", "ЛФ-004", "Электрика", "шт.", 20, 0],
        ["Сцепление в сборе", "СЦ-900", "Трансмиссия", "компл.", 1, 150000],
        ["Масло трансмиссионное 75W-90", "МТ-790", "Трансмиссия", "л.", 15, 60000],
        ["Ремень приводной", "ПР-150", "Двигатель", "шт.", 5, 50000],
        ["Щётки стеклоочистителя", "СО-450", "Прочее", "компл.", 8, 0],
        ["Подшипник ступицы", "ПС-330", "Ходовая", "шт.", 5, 80000],
      ];
      const parts = partDefs.map((d, i) => ({
        id: i + 1,
        name: d[0],
        article: d[1],
        category: d[2],
        unit: d[3],
        min_stock: d[4],
        interval_km: d[5],
        current_stock: 0,
      }));

      const qtyFor = (part) => {
        if (part.unit === "л.") return part.id === 13 ? ri(4, 8) : ri(2, 6);
        if (part.unit === "компл.") return 1;
        if (part.name === "Свеча зажигания") return ri(4, 8);
        if (part.name === "Лампа фары H4") return ri(1, 2);
        return ri(1, 2);
      };

      /* ---------- Замены (и расходные движения) ---------- */
      const intervalParts = parts.filter((p) => p.interval_km > 0);
      const allPartsWeighted = parts; // равная вероятность достаточно
      const replacements = [];
      const movements = [];
      const SPAN = 430; // дней истории

      for (const car of cars) {
        const yearly =
          car.type === "Спецтехника" ? ri(3000, 9000) : ri(28000, 70000);
        const startMileage = Math.max(
          1000,
          Math.round(car.current_mileage - (yearly * SPAN) / 365)
        );
        const nEvents = ri(5, 9);
        const fracs = [];
        for (let i = 0; i < nEvents; i++) fracs.push(r());
        fracs.sort((a, b) => a - b);
        for (const f of fracs) {
          const daysAgo = Math.round(SPAN * (1 - f));
          const mileage = Math.round(
            startMileage + f * (car.current_mileage - startMileage)
          );
          const part = pick(allPartsWeighted);
          const qty = qtyFor(part);
          const unplanned = r() < 0.18;
          const noteOptions = unplanned
            ? ["внеплановая замена — поломка", "авария, срочная замена", "дефект, замена вне графика"]
            : ["", "", "плановое ТО", ""];
          const note = pick(noteOptions);
          const rec = {
            id: replacements.length + 1,
            date: isoDaysAgo(daysAgo),
            car_id: car.id,
            part_id: part.id,
            qty,
            mileage_at_replacement: mileage,
            next_mileage: part.interval_km ? mileage + part.interval_km : null,
            mechanic_id: pick(mechanics).id,
            type: unplanned ? "unplanned" : "planned",
            note,
            deleted_at: null,
          };
          replacements.push(rec);
          movements.push({
            id: movements.length + 1,
            date: rec.date,
            type: "out",
            part_id: part.id,
            qty: -qty,
            car_id: car.id,
            supplier: null,
            mileage,
            mechanic_id: rec.mechanic_id,
            stock_after: 0,
            note: rec.note,
            rep_id: rec.id,
          });
        }
      }

      // помечаем 2 записи удалёнными (флаг deleted_at), движения остаются
      if (replacements.length > 5) {
        replacements[3].deleted_at = isoDaysAgo(10);
        replacements[7].deleted_at = isoDaysAgo(5);
      }

      /* ---------- Гарантированные сигналы по пробегу ----------
         Подгоняем последнюю замену по (авто+запчасть), чтобы получить
         красные и жёлтые сигналы для наглядной демонстрации. */
      function lastRep(carId, partId) {
        const list = replacements
          .filter((x) => x.car_id === carId && x.part_id === partId && !x.deleted_at)
          .sort((a, b) => b.mileage_at_replacement - a.mileage_at_replacement);
        return list[0];
      }
      function forceSignal(carId, partId, remaining) {
        const car = cars.find((c) => c.id === carId);
        const part = parts.find((p) => p.id === partId);
        let rep = lastRep(carId, partId);
        // remaining = желаемый «остаток до замены» (отрицательный = просрочено)
        const targetLast = car.current_mileage - part.interval_km + remaining;
        if (!rep) {
          rep = {
            id: replacements.length + 1,
            date: isoDaysAgo(ri(60, 300)),
            car_id: carId,
            part_id: partId,
            qty: qtyFor(part),
            mileage_at_replacement: 0,
            next_mileage: 0,
            mechanic_id: pick(mechanics).id,
            type: "planned",
            note: "",
            deleted_at: null,
          };
          replacements.push(rep);
          movements.push({
            id: movements.length + 1,
            date: rep.date,
            type: "out",
            part_id: partId,
            qty: -rep.qty,
            car_id: carId,
            supplier: null,
            mileage: 0,
            mechanic_id: rep.mechanic_id,
            stock_after: 0,
            note: "",
            rep_id: rep.id,
          });
        }
        rep.mileage_at_replacement = Math.max(500, Math.round(targetLast));
        rep.next_mileage = rep.mileage_at_replacement + part.interval_km;
      }
      // красные (просрочено): remaining <= 0
      forceSignal(1, 1, -4200); // КамАЗ — масляный фильтр
      forceSignal(2, 5, -1500); // МАЗ — колодки перед.
      forceSignal(6, 15, -800); // Camry — свечи
      // жёлтые (0 < remaining <= 2000)
      forceSignal(3, 1, 1200); // Volvo — масляный фильтр
      forceSignal(7, 2, 900); // Octavia — воздушный фильтр
      forceSignal(5, 13, 600); // MAN — моторное масло
      forceSignal(10, 4, 1700); // Solaris — салонный фильтр

      /* ---------- Приходы и корректировки склада ---------- */
      // случайные приходы для истории движения
      const extraIns = [];
      for (let i = 0; i < 14; i++) {
        const part = pick(parts);
        extraIns.push({
          id: 0,
          date: isoDaysAgo(ri(5, 380)),
          type: "in",
          part_id: part.id,
          qty: Math.max(2, Math.round(part.min_stock * (0.5 + r()))),
          car_id: null,
          supplier: pick(suppliers).name,
          mileage: null,
          mechanic_id: null,
          stock_after: 0,
          note: "Накладная №" + ri(1000, 9999),
        });
      }
      const adjs = [];
      for (let i = 0; i < 4; i++) {
        const part = pick(parts);
        adjs.push({
          id: 0,
          date: isoDaysAgo(ri(10, 200)),
          type: "adj",
          part_id: part.id,
          qty: pick([-2, -1, 1, 2, 3]),
          car_id: null,
          supplier: null,
          mileage: null,
          mechanic_id: null,
          stock_after: 0,
          note: "Корректировка по инвентаризации",
        });
      }

      // целевой остаток по запчасти → задаём начальный приход так,
      // чтобы итог соответствовал нужному статусу.
      const targetStatus = {}; // part_id -> 'green'|'low'|'crit'|'none'
      targetStatus[1] = "low"; // масляный фильтр — низкий
      targetStatus[13] = "crit"; // моторное масло — критично
      targetStatus[5] = "low"; // колодки перед. — низкий
      targetStatus[19] = "none"; // аккумулятор — нет в наличии
      targetStatus[8] = "crit"; // тормозная жидкость — критично

      const consumed = {};
      for (const m of movements) consumed[m.part_id] = (consumed[m.part_id] || 0) + m.qty; // отрицательные
      const extraSum = {};
      for (const m of extraIns.concat(adjs))
        extraSum[m.part_id] = (extraSum[m.part_id] || 0) + m.qty;

      const initialIns = [];
      for (const part of parts) {
        const ts = targetStatus[part.id] || "green";
        let target;
        if (ts === "none") target = 0;
        else if (ts === "crit")
          target = Math.max(0, part.min_stock - ri(1, 2));
        else if (ts === "low")
          target = part.min_stock + ri(0, Math.ceil(part.min_stock * 0.4));
        else target = Math.round(part.min_stock * (1.8 + r() * 1.2));

        const cons = consumed[part.id] || 0; // <= 0
        const extra = extraSum[part.id] || 0;
        let initQty = target - cons - extra; // cons отрицателен → прибавляем расход
        if (initQty < 1) initQty = 1;
        initialIns.push({
          id: 0,
          date: isoDaysAgo(SPAN + 5),
          type: "in",
          part_id: part.id,
          qty: initQty,
          car_id: null,
          supplier: pick(suppliers).name,
          mileage: null,
          mechanic_id: null,
          stock_after: 0,
          note: "Начальный остаток",
        });
      }

      // собираем все движения и нумеруем
      const allMoves = initialIns.concat(extraIns, adjs, movements);
      allMoves.forEach((m, i) => (m.id = i + 1));

      return {
        cars,
        parts,
        mechanics,
        suppliers,
        replacements,
        movements: allMoves,
        meta: { generated_at: new Date().toISOString(), span_days: SPAN },
      };
    },
  };
})();
