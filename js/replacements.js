/* replacements.js — экран «Журнал замен» */
(function () {
  const VRS = window.VRS;
  const U = VRS.util;
  const f = { car: "", part: "", type: "", from: "", to: "" };

  VRS.screens.replacements = function (view) {
    const db = VRS.store.db;
    view.innerHTML = `
      <div class="page-head">
        <h2>Журнал замены запасных частей</h2>
        <button class="btn btn-primary mechanic-only" id="r-add">+ Добавить замену</button>
      </div>
      <div class="filters">
        ${carSelect("r-car", f.car)}
        ${partSelect("r-part", f.part)}
        ${VRS.ui.select("r-type", ["Все типы", "Плановая", "Внеплановая"], typeLabel(f.type))}
        <label class="inline">с <input type="date" id="r-from" value="${f.from}"></label>
        <label class="inline">по <input type="date" id="r-to" value="${f.to}"></label>
        <span class="spacer"></span>
        <button class="btn" id="r-csv">↓ Экспорт CSV</button>
      </div>
      <div class="card"><table class="table">
        <thead><tr>
          <th>№</th><th>Дата</th><th>Авто</th><th>Гос. номер</th><th>Запчасть</th>
          <th class="num">Пробег</th><th class="num">След. замена</th><th>Механик</th>
          <th class="num">Расход</th><th>Тип</th><th></th>
        </tr></thead>
        <tbody id="r-rows"></tbody>
      </table></div>`;

    view.querySelector("#r-add").onclick = () => openForm();
    view.querySelector("#r-csv").onclick = exportCSV;
    bindFilter(view, "#r-car", "car");
    bindFilter(view, "#r-part", "part");
    view.querySelector("#r-type").onchange = (e) => {
      f.type = { "Плановая": "planned", "Внеплановая": "unplanned" }[e.target.value] || "";
      renderRows();
    };
    bindFilter(view, "#r-from", "from");
    bindFilter(view, "#r-to", "to");

    renderRows();

    function bindFilter(v, sel, key) {
      v.querySelector(sel).onchange = (e) => {
        f[key] = e.target.value;
        renderRows();
      };
    }

    function getRows() {
      let rows = VRS.store.activeReplacements();
      if (f.car) rows = rows.filter((r) => r.car_id === +f.car);
      if (f.part) rows = rows.filter((r) => r.part_id === +f.part);
      if (f.type) rows = rows.filter((r) => r.type === f.type);
      if (f.from) rows = rows.filter((r) => r.date >= f.from);
      if (f.to) rows = rows.filter((r) => r.date <= f.to);
      return rows.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id));
    }

    function renderRows() {
      const rows = getRows();
      const tbody = view.querySelector("#r-rows");
      tbody.innerHTML = rows.length
        ? rows
            .map((r) => {
              const car = VRS.store.car(r.car_id);
              const part = VRS.store.part(r.part_id);
              const mech = VRS.store.mechanic(r.mechanic_id);
              const typ =
                r.type === "unplanned"
                  ? U.badge("red", "Внеплановая")
                  : U.badge("green", "Плановая");
              return `<tr>
                <td>${r.id}</td>
                <td>${U.fmtDate(r.date)}</td>
                <td>${U.esc(car ? car.num : "—")}</td>
                <td>${U.esc(car ? car.plate : "—")}</td>
                <td>${U.esc(part ? part.name : "—")}</td>
                <td class="num">${U.fmtNum(r.mileage_at_replacement)}</td>
                <td class="num muted">${r.next_mileage ? U.fmtNum(r.next_mileage) : "—"}</td>
                <td>${U.esc(mech ? mech.name : "—")}</td>
                <td class="num">${U.fmtNum(r.qty)} ${U.esc(part ? part.unit : "")}</td>
                <td>${typ}</td>
                <td><button class="btn-link danger admin-only" data-del="${r.id}" title="Удалить">✕</button></td>
              </tr>`;
            })
            .join("")
        : `<tr><td colspan="11" class="muted">Нет записей по фильтру</td></tr>`;
      tbody.querySelectorAll("[data-del]").forEach((b) => {
        b.onclick = () => {
          if (confirm("Удалить запись? Движение склада сохранится.")) {
            VRS.store.deleteReplacement(+b.dataset.del);
            VRS.app.refresh();
          }
        };
      });
    }

    function exportCSV() {
      const rows = getRows();
      const data = [
        ["№", "Дата", "Авто", "Гос. номер", "Запчасть", "Пробег", "След. замена", "Механик", "Кол-во", "Ед.", "Тип", "Примечание"],
      ];
      for (const r of rows) {
        const car = VRS.store.car(r.car_id);
        const part = VRS.store.part(r.part_id);
        const mech = VRS.store.mechanic(r.mechanic_id);
        data.push([
          r.id, U.fmtDate(r.date), car ? car.num : "", car ? car.plate : "",
          part ? part.name : "", r.mileage_at_replacement, r.next_mileage || "",
          mech ? mech.name : "", r.qty, part ? part.unit : "",
          VRS.enums.repTypes[r.type], r.note || "",
        ]);
      }
      U.downloadCSV("Журнал_замен.csv", data);
    }
  };

  /* --- Форма добавления замены --- */
  function openForm() {
    const db = VRS.store.db;
    const body = `
      ${VRS.ui.field("d", "Дата замены", `<input id="x-date" type="date" value="${U.todayISO()}">`)}
      ${VRS.ui.field("c", "Автомобиль", carSelect("x-car", ""))}
      ${VRS.ui.field("m", "Пробег при замене, км", `<input id="x-mileage" type="number" min="0" value="0">`)}
      ${VRS.ui.field("p", "Запчасть", partSelect("x-part", ""))}
      ${VRS.ui.field("q", "Количество", `<input id="x-qty" type="number" min="1" value="1">`)}
      ${VRS.ui.field("me", "Механик", mechSelect("x-mech"))}
      ${VRS.ui.field("n", "Примечание (внеплановая / поломка / авария → внеплановая)", `<textarea id="x-note" rows="2"></textarea>`)}
      <div id="x-hint" class="hint"></div>
      <div class="form-actions">
        <button class="btn" id="x-cancel">Отмена</button>
        <button class="btn btn-primary" id="x-save">Сохранить замену</button></div>`;

    VRS.modal.open("Регистрация замены", body, {
      onMount(root) {
        const carSel = root.querySelector("#x-car");
        const partSel = root.querySelector("#x-part");
        const mileageInp = root.querySelector("#x-mileage");
        const hint = root.querySelector("#x-hint");

        function syncMileage() {
          const car = VRS.store.car(+carSel.value);
          if (car && +mileageInp.value === 0) mileageInp.value = car.current_mileage;
        }
        function updateHint() {
          const part = VRS.store.part(+partSel.value);
          const qty = parseInt(root.querySelector("#x-qty").value, 10) || 0;
          let h = [];
          if (part) {
            if (part.interval_km) {
              const next = (parseInt(mileageInp.value, 10) || 0) + part.interval_km;
              h.push(`След. замена при <b>${U.fmtNum(next)}</b> км`);
            }
            if (qty > part.current_stock) {
              h.push(
                `<span class="warn-text">⚠ На складе ${U.fmtNum(part.current_stock)} ${part.unit} — меньше запрошенного (${qty}). Замена будет зарегистрирована, остаток уйдёт в минус.</span>`
              );
            } else {
              h.push(`На складе: ${U.fmtNum(part.current_stock)} ${part.unit}`);
            }
          }
          hint.innerHTML = h.join("<br>");
        }
        carSel.onchange = () => {
          syncMileage();
          updateHint();
        };
        partSel.onchange = updateHint;
        mileageInp.oninput = updateHint;
        root.querySelector("#x-qty").oninput = updateHint;
        syncMileage();
        updateHint();

        root.querySelector("#x-cancel").onclick = () => VRS.modal.close();
        root.querySelector("#x-save").onclick = () => {
          const car_id = +carSel.value;
          const part_id = +partSel.value;
          const mileage = parseInt(mileageInp.value, 10) || 0;
          const qty = parseInt(root.querySelector("#x-qty").value, 10) || 0;
          const note = root.querySelector("#x-note").value.trim();
          if (!qty || qty < 1) return alert("Укажите количество");
          const part = VRS.store.part(part_id);
          const type = VRS.rules.detectType(note);
          VRS.store.addReplacement({
            date: root.querySelector("#x-date").value,
            car_id,
            part_id,
            qty,
            mileage_at_replacement: mileage,
            next_mileage: part.interval_km ? mileage + part.interval_km : null,
            mechanic_id: +root.querySelector("#x-mech").value,
            type,
            note,
            deleted_at: null,
          });
          VRS.modal.close();
          VRS.app.refresh();
        };
      },
    });
  }

  function typeLabel(t) {
    return { planned: "Плановая", unplanned: "Внеплановая" }[t] || "Все типы";
  }
  function carSelect(id, val) {
    const opts = ['<option value="">Все авто</option>']
      .concat(
        VRS.store.db.cars.map(
          (c) => `<option value="${c.id}" ${+val === c.id ? "selected" : ""}>${U.esc(c.num)} (${U.esc(c.plate)})</option>`
        )
      )
      .join("");
    return `<select id="${id}">${opts}</select>`;
  }
  function partSelect(id, val) {
    const opts = ['<option value="">Все запчасти</option>']
      .concat(
        VRS.store.db.parts.map(
          (p) => `<option value="${p.id}" ${+val === p.id ? "selected" : ""}>${U.esc(p.name)}</option>`
        )
      )
      .join("");
    return `<select id="${id}">${opts}</select>`;
  }
  function mechSelect(id) {
    return `<select id="${id}">${VRS.store.db.mechanics
      .map((m) => `<option value="${m.id}">${U.esc(m.name)}</option>`)
      .join("")}</select>`;
  }
})();
