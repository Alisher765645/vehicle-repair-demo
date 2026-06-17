/* movements.js — экран «Движение запчастей» */
(function () {
  const VRS = window.VRS;
  const U = VRS.util;
  const f = { type: "", part: "", car: "", from: "", to: "" };

  VRS.screens.movements = function (view) {
    view.innerHTML = `
      <div class="page-head"><h2>Движение запчастей</h2></div>
      <div class="filters">
        ${VRS.ui.select("m-type", ["Все операции", "Приход", "Расход", "Корректировка"], typeLabel(f.type))}
        ${partSelect("m-part", f.part)}
        ${carSelect("m-car", f.car)}
        <label class="inline">с <input type="date" id="m-from" value="${f.from}"></label>
        <label class="inline">по <input type="date" id="m-to" value="${f.to}"></label>
        <span class="spacer"></span>
        <button class="btn" id="m-csv">↓ Экспорт CSV</button>
      </div>
      <div class="card"><table class="table">
        <thead><tr>
          <th>Дата</th><th>Тип</th><th>Запчасть</th><th class="num">Кол-во</th>
          <th>Авто / Источник</th><th class="num">Пробег</th><th>Исполнитель</th>
          <th class="num">Остаток после</th><th>Примечание</th>
        </tr></thead>
        <tbody id="m-rows"></tbody>
      </table></div>`;

    view.querySelector("#m-type").onchange = (e) => {
      f.type = { Приход: "in", Расход: "out", Корректировка: "adj" }[e.target.value] || "";
      renderRows();
    };
    bind("#m-part", "part");
    bind("#m-car", "car");
    bind("#m-from", "from");
    bind("#m-to", "to");
    view.querySelector("#m-csv").onclick = exportCSV;
    renderRows();

    function bind(sel, key) {
      view.querySelector(sel).onchange = (e) => {
        f[key] = e.target.value;
        renderRows();
      };
    }

    function getRows() {
      let rows = VRS.store.db.movements.slice();
      if (f.type) rows = rows.filter((m) => m.type === f.type);
      if (f.part) rows = rows.filter((m) => m.part_id === +f.part);
      if (f.car) rows = rows.filter((m) => m.car_id === +f.car);
      if (f.from) rows = rows.filter((m) => m.date >= f.from);
      if (f.to) rows = rows.filter((m) => m.date <= f.to);
      return rows.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id));
    }

    function source(m) {
      if (m.type === "out") {
        const c = VRS.store.car(m.car_id);
        return c ? `${c.num} (${c.plate})` : "—";
      }
      if (m.type === "in") return m.supplier || "—";
      return "Инвентаризация";
    }
    function executor(m) {
      if (m.type === "out") {
        const me = VRS.store.mechanic(m.mechanic_id);
        return me ? me.name : "—";
      }
      return m.supplier || "—";
    }

    function renderRows() {
      const rows = getRows();
      const tbody = view.querySelector("#m-rows");
      tbody.innerHTML = rows.length
        ? rows
            .map((m) => {
              const part = VRS.store.part(m.part_id);
              const typeCell =
                m.type === "out"
                  ? `<span class="mv out">▼ Расход</span>`
                  : m.type === "in"
                  ? `<span class="mv in">▲ Приход</span>`
                  : `<span class="mv adj">↺ Коррект.</span>`;
              return `<tr>
                <td>${U.fmtDate(m.date)}</td>
                <td>${typeCell}</td>
                <td>${U.esc(part ? part.name : "—")}</td>
                <td class="num ${m.qty < 0 ? "neg" : "pos"}">${U.fmtSigned(m.qty)}</td>
                <td>${U.esc(source(m))}</td>
                <td class="num muted">${m.mileage ? U.fmtNum(m.mileage) : "—"}</td>
                <td>${U.esc(executor(m))}</td>
                <td class="num">${U.fmtNum(m.stock_after)}</td>
                <td class="muted">${U.esc(m.note || "")}</td>
              </tr>`;
            })
            .join("")
        : `<tr><td colspan="9" class="muted">Нет операций по фильтру</td></tr>`;
    }

    function exportCSV() {
      const rows = getRows();
      const data = [
        ["Дата", "Тип", "Запчасть", "Кол-во", "Авто/Источник", "Пробег", "Исполнитель", "Остаток после", "Примечание"],
      ];
      for (const m of rows) {
        const part = VRS.store.part(m.part_id);
        data.push([
          U.fmtDate(m.date), VRS.enums.moveTypes[m.type], part ? part.name : "",
          m.qty, source(m), m.mileage || "", executor(m), m.stock_after, m.note || "",
        ]);
      }
      U.downloadCSV("Движение_склада.csv", data);
    }
  };

  function typeLabel(t) {
    return { in: "Приход", out: "Расход", adj: "Корректировка" }[t] || "Все операции";
  }
  function carSelect(id, val) {
    return `<select id="${id}"><option value="">Все авто</option>${VRS.store.db.cars
      .map((c) => `<option value="${c.id}" ${+val === c.id ? "selected" : ""}>${U.esc(c.num)}</option>`)
      .join("")}</select>`;
  }
  function partSelect(id, val) {
    return `<select id="${id}"><option value="">Все запчасти</option>${VRS.store.db.parts
      .map((p) => `<option value="${p.id}" ${+val === p.id ? "selected" : ""}>${U.esc(p.name)}</option>`)
      .join("")}</select>`;
  }
})();
