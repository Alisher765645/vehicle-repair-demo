/* rules.js — бизнес-правила: статусы склада, тип замены, сигнализация */
(function () {
  const VRS = (window.VRS = window.VRS || {});

  const rules = (VRS.rules = {
    UNPLANNED_KEYWORDS: ["внеплан", "авари", "поломк"],
    WARN_KM: 2000, // порог жёлтого сигнала по пробегу

    // Автоопределение типа замены по примечанию (PRD §3.1)
    detectType(note) {
      const t = (note || "").toLowerCase();
      return this.UNPLANNED_KEYWORDS.some((k) => t.includes(k))
        ? "unplanned"
        : "planned";
    },

    // Статус остатка склада (PRD §3.2)
    stockStatus(part) {
      const s = part.current_stock;
      const min = part.min_stock;
      if (s <= 0) return { key: "none", label: "Нет", color: "red" };
      if (s < min) return { key: "crit", label: "Критично", color: "red" };
      if (s < min * 1.5) return { key: "low", label: "Низкий", color: "yellow" };
      return { key: "ok", label: "В норме", color: "green" };
    },

    // Последняя (не удалённая) замена по паре авто+запчасть
    lastReplacement(carId, partId) {
      const list = VRS.store
        .activeReplacements()
        .filter((r) => r.car_id === carId && r.part_id === partId)
        .sort((a, b) => b.mileage_at_replacement - a.mileage_at_replacement);
      return list[0] || null;
    },

    // Сигнал по пробегу для пары авто+запчасть (PRD §3.4)
    mileageSignal(car, part, lastRep) {
      if (!part.interval_km || !lastRep) return null;
      const dueAt = lastRep.mileage_at_replacement + part.interval_km;
      const remaining = dueAt - car.current_mileage;
      let level;
      if (remaining <= 0) level = { key: "crit", label: "Просрочено", color: "red" };
      else if (remaining <= this.WARN_KM)
        level = { key: "warn", label: "Скоро", color: "yellow" };
      else level = { key: "ok", label: "В норме", color: "green" };
      return { remaining, dueAt, level, car, part, lastRep };
    },

    // Все сигналы по пробегу (по всем парам авто+запчасть с историей)
    allMileageSignals() {
      const out = [];
      for (const car of VRS.store.db.cars) {
        for (const part of VRS.store.db.parts) {
          if (!part.interval_km) continue;
          const last = this.lastReplacement(car.id, part.id);
          if (!last) continue;
          const sig = this.mileageSignal(car, part, last);
          if (sig) out.push(sig);
        }
      }
      return out;
    },

    // Сводка сигналов для KPI
    summary() {
      const sigs = this.allMileageSignals();
      const crit = sigs.filter((s) => s.level.key === "crit");
      const warn = sigs.filter((s) => s.level.key === "warn");
      const ok = sigs.filter((s) => s.level.key === "ok");
      const deficit = VRS.store.db.parts.filter((p) => {
        const st = this.stockStatus(p).key;
        return st === "crit" || st === "none";
      });
      const lowStock = VRS.store.db.parts.filter(
        (p) => this.stockStatus(p).key === "low"
      );
      return { sigs, crit, warn, ok, deficit, lowStock };
    },

    // Плановые замены на ближайшие N дней (оценка по среднему пробегу/сутки)
    upcoming(days) {
      const sigs = this.allMileageSignals().filter((s) => s.remaining > 0);
      // грубая оценка: средний пробег ~ парк, считаем по 150 км/сутки
      const KM_PER_DAY = 150;
      return sigs
        .map((s) => ({ ...s, etaDays: Math.round(s.remaining / KM_PER_DAY) }))
        .filter((s) => s.etaDays <= days || s.remaining <= VRS.rules.WARN_KM)
        .sort((a, b) => a.remaining - b.remaining);
    },
  });
})();
