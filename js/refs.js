/* refs.js — экран «Справочники» (авто, запчасти, механики, поставщики) */
(function () {
  const VRS = window.VRS;
  const U = VRS.util;
  let tab = "cars";

  VRS.screens.refs = function (view) {
    const tabs = [
      ["cars", "Автомобили"],
      ["parts", "Запчасти"],
      ["mechanics", "Механики"],
      ["suppliers", "Поставщики"],
    ];
    view.innerHTML = `
      <div class="page-head">
        <h2>Справочники</h2>
      </div>
      <div class="subtabs">
        ${tabs
          .map(
            (t) =>
              `<button class="subtab ${t[0] === tab ? "active" : ""}" data-tab="${t[0]}">${t[1]}</button>`
          )
          .join("")}
      </div>
      <div id="ref-body"></div>`;

    view.querySelectorAll(".subtab").forEach((b) => {
      b.onclick = () => {
        tab = b.dataset.tab;
        VRS.app.refresh();
      };
    });
    renderTab(view.querySelector("#ref-body"));
  };

  function renderTab(box) {
    const db = VRS.store.db;
    if (tab === "cars") {
      box.innerHTML =
        actionBar("car", "+ Автомобиль") +
        table(
          ["№", "Модель", "Гос. номер", "Тип", "Пробег, км"],
          db.cars.map((c) => [
            c.num,
            c.model || "—",
            c.plate,
            c.type,
            U.fmtNum(c.current_mileage),
          ])
        );
    } else if (tab === "parts") {
      box.innerHTML =
        actionBar("part", "+ Запчасть") +
        table(
          ["Артикул", "Название", "Категория", "Ед.", "Мин.", "Интервал, км", "Остаток"],
          db.parts.map((p) => [
            p.article,
            p.name,
            p.category,
            p.unit,
            U.fmtNum(p.min_stock),
            p.interval_km ? U.fmtNum(p.interval_km) : "по возрасту",
            U.fmtNum(p.current_stock),
          ])
        );
    } else if (tab === "mechanics") {
      box.innerHTML =
        actionBar("mechanic", "+ Механик") +
        table(
          ["ID", "ФИО"],
          db.mechanics.map((m) => [m.id, m.name])
        );
    } else {
      box.innerHTML =
        actionBar("supplier", "+ Поставщик") +
        table(
          ["ID", "Название"],
          db.suppliers.map((s) => [s.id, s.name])
        );
    }
    const add = box.querySelector(".add-btn");
    if (add) add.onclick = () => openForm(add.dataset.kind);
  }

  function actionBar(kind, label) {
    return `<div class="filters"><span class="spacer"></span>
      <button class="btn btn-primary add-btn admin-only" data-kind="${kind}">${label}</button></div>`;
  }

  function table(headers, rows) {
    return `<div class="card"><table class="table">
      <thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${
        rows.length
          ? rows
              .map(
                (r) => `<tr>${r.map((c) => `<td>${U.esc(c)}</td>`).join("")}</tr>`
              )
              .join("")
          : `<tr><td colspan="${headers.length}" class="muted">Нет записей</td></tr>`
      }</tbody></table></div>`;
  }

  function openForm(kind) {
    const E = VRS.enums;
    let body = "";
    if (kind === "car") {
      body = `
        ${field("num", "Номер ТС", `<input id="f-num" value="ТС-${100 + VRS.store.db.cars.length + 1}">`)}
        ${field("model", "Модель", `<input id="f-model" placeholder="Напр. КамАЗ-5490">`)}
        ${field("plate", "Гос. номер", `<input id="f-plate" placeholder="А123ВС">`)}
        ${field("type", "Тип", select("f-type", E.carTypes))}
        ${field("mileage", "Текущий пробег, км", `<input id="f-mileage" type="number" value="0">`)}`;
    } else if (kind === "part") {
      body = `
        ${field("name", "Название", `<input id="f-name">`)}
        ${field("article", "Артикул", `<input id="f-article">`)}
        ${field("cat", "Категория", select("f-cat", E.categories))}
        ${field("unit", "Ед. измерения", select("f-unit", E.units))}
        ${field("min", "Мин. остаток", `<input id="f-min" type="number" value="5">`)}
        ${field("interval", "Интервал замены, км (0 = по возрасту)", `<input id="f-interval" type="number" value="0">`)}`;
    } else if (kind === "mechanic") {
      body = field("name", "ФИО", `<input id="f-name" placeholder="Иванов И. И.">`);
    } else {
      body = field("name", "Название", `<input id="f-name" placeholder="ООО Поставщик">`);
    }
    body += `<div class="form-actions">
      <button class="btn" id="f-cancel">Отмена</button>
      <button class="btn btn-primary" id="f-save">Сохранить</button></div>`;

    const titles = {
      car: "Новый автомобиль",
      part: "Новая запчасть",
      mechanic: "Новый механик",
      supplier: "Новый поставщик",
    };
    VRS.modal.open(titles[kind], body, {
      onMount(root) {
        root.querySelector("#f-cancel").onclick = () => VRS.modal.close();
        root.querySelector("#f-save").onclick = () => save(kind, root);
      },
    });
  }

  function save(kind, root) {
    const v = (id) => (root.querySelector(id) ? root.querySelector(id).value.trim() : "");
    const n = (id) => parseInt(v(id) || "0", 10) || 0;
    if (kind === "car") {
      if (!v("#f-plate")) return alert("Укажите гос. номер");
      VRS.store.addCar({
        num: v("#f-num"),
        model: v("#f-model"),
        plate: v("#f-plate"),
        type: v("#f-type"),
        current_mileage: n("#f-mileage"),
      });
    } else if (kind === "part") {
      if (!v("#f-name")) return alert("Укажите название");
      VRS.store.addPart({
        name: v("#f-name"),
        article: v("#f-article"),
        category: v("#f-cat"),
        unit: v("#f-unit"),
        min_stock: n("#f-min"),
        interval_km: n("#f-interval"),
      });
    } else if (kind === "mechanic") {
      if (!v("#f-name")) return alert("Укажите ФИО");
      VRS.store.addMechanic({ name: v("#f-name") });
    } else {
      if (!v("#f-name")) return alert("Укажите название");
      const s = { id: VRS.store.nextId("suppliers"), name: v("#f-name") };
      VRS.store.db.suppliers.push(s);
      VRS.store.save();
    }
    VRS.modal.close();
    VRS.app.refresh();
  }

  function field(id, label, control) {
    return `<label class="field"><span>${label}</span>${control}</label>`;
  }
  function select(id, options, selected) {
    return `<select id="${id}">${options
      .map(
        (o) =>
          `<option value="${U.esc(o)}" ${o === selected ? "selected" : ""}>${U.esc(o)}</option>`
      )
      .join("")}</select>`;
  }

  VRS.ui = VRS.ui || {};
  VRS.ui.field = field;
  VRS.ui.select = select;
  VRS.ui.refTable = table;
})();
