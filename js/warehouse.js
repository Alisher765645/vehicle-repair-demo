/* warehouse.js — экран «Склад» */
(function () {
  const VRS = window.VRS;
  const U = VRS.util;
  const f = { cat: "", status: "" };

  VRS.screens.warehouse = function (view) {
    const db = VRS.store.db;
    const parts = db.parts;
    const crit = parts.filter((p) => ["crit", "none"].includes(VRS.rules.stockStatus(p).key));
    const low = parts.filter((p) => VRS.rules.stockStatus(p).key === "low");
    const totalUnits = parts.reduce((s, p) => s + p.current_stock, 0);

    view.innerHTML = `
      <div class="page-head"><h2>Склад</h2></div>
      <div class="kpi-grid">
        ${kpi("Позиций", parts.length, "")}
        ${kpi("Всего единиц", U.fmtNum(totalUnits), "")}
        ${kpi("Критичных", crit.length, crit.length ? "red" : "")}
        ${kpi("Низкий остаток", low.length, low.length ? "yellow" : "")}
      </div>
      <div class="filters">
        ${VRS.ui.select("w-cat", ["Все категории", ...VRS.enums.categories], f.cat || "Все категории")}
        ${VRS.ui.select("w-status", ["Любой статус", "В норме", "Низкий", "Критично", "Нет"], f.status || "Любой статус")}
        <span class="spacer"></span>
        <button class="btn warehouse-only" id="w-in">+ Приход</button>
        <button class="btn btn-primary admin-only" id="w-newpart">+ Новая запчасть</button>
      </div>
      <div class="card"><table class="table">
        <thead><tr>
          <th>Артикул</th><th>Запчасть</th><th>Категория</th><th>Ед.</th>
          <th class="num">На складе</th><th class="num">Мин.</th><th>Заполненность</th>
          <th>Посл. приход</th><th class="num">Расход</th><th>Статус</th><th></th>
        </tr></thead>
        <tbody id="w-rows"></tbody>
      </table></div>`;

    view.querySelector("#w-cat").onchange = (e) => {
      f.cat = e.target.value === "Все категории" ? "" : e.target.value;
      renderRows();
    };
    view.querySelector("#w-status").onchange = (e) => {
      f.status = e.target.value === "Любой статус" ? "" : e.target.value;
      renderRows();
    };
    view.querySelector("#w-in").onclick = () => openIn();
    view.querySelector("#w-newpart").onclick = () => VRS.app.show("refs");

    renderRows();

    function renderRows() {
      const lastIn = {};
      const consumed = {};
      for (const m of db.movements) {
        if (m.type === "in" && (!lastIn[m.part_id] || m.date > lastIn[m.part_id]))
          lastIn[m.part_id] = m.date;
        if (m.type === "out") consumed[m.part_id] = (consumed[m.part_id] || 0) + Math.abs(m.qty);
      }
      let rows = parts.slice();
      if (f.cat) rows = rows.filter((p) => p.category === f.cat);
      if (f.status)
        rows = rows.filter((p) => VRS.rules.stockStatus(p).label === f.status);

      const tbody = view.querySelector("#w-rows");
      tbody.innerHTML = rows
        .map((p) => {
          const st = VRS.rules.stockStatus(p);
          const cap = Math.max(p.min_stock * 2, 1);
          const pct = Math.min(100, Math.round((p.current_stock / cap) * 100));
          return `<tr>
            <td>${U.esc(p.article)}</td>
            <td>${U.esc(p.name)}</td>
            <td>${U.esc(p.category)}</td>
            <td>${U.esc(p.unit)}</td>
            <td class="num strong">${U.fmtNum(p.current_stock)}</td>
            <td class="num muted">${U.fmtNum(p.min_stock)}</td>
            <td><div class="bar"><span class="bar-fill ${st.color}" style="width:${pct}%"></span></div></td>
            <td>${U.fmtDate(lastIn[p.id])}</td>
            <td class="num">${U.fmtNum(consumed[p.id] || 0)}</td>
            <td>${U.badge(st.color, st.label)}</td>
            <td><button class="btn-link warehouse-only" data-in="${p.id}">+ Приход</button></td>
          </tr>`;
        })
        .join("");
      tbody.querySelectorAll("[data-in]").forEach((b) => {
        b.onclick = () => openIn(parseInt(b.dataset.in, 10));
      });
    }
  };

  function openIn(partId) {
    const db = VRS.store.db;
    const partOpts = db.parts
      .map(
        (p) =>
          `<option value="${p.id}" ${p.id === partId ? "selected" : ""}>${U.esc(p.article)} — ${U.esc(p.name)}</option>`
      )
      .join("");
    const supOpts = db.suppliers
      .map((s) => `<option value="${U.esc(s.name)}">${U.esc(s.name)}</option>`)
      .join("");
    const body = `
      ${VRS.ui.field("p", "Запчасть", `<select id="i-part">${partOpts}</select>`)}
      ${VRS.ui.field("s", "Поставщик", `<select id="i-sup">${supOpts}</select>`)}
      ${VRS.ui.field("d", "Дата прихода", `<input id="i-date" type="date" value="${U.todayISO()}">`)}
      ${VRS.ui.field("q", "Количество", `<input id="i-qty" type="number" min="1" value="10">`)}
      ${VRS.ui.field("n", "Накладная / примечание", `<input id="i-note" placeholder="Накладная №…">`)}
      <div class="form-actions">
        <button class="btn" id="i-cancel">Отмена</button>
        <button class="btn btn-primary" id="i-save">Оприходовать</button></div>`;
    VRS.modal.open("Приход на склад", body, {
      onMount(root) {
        root.querySelector("#i-cancel").onclick = () => VRS.modal.close();
        root.querySelector("#i-save").onclick = () => {
          const qty = parseInt(root.querySelector("#i-qty").value, 10);
          if (!qty || qty < 1) return alert("Укажите количество");
          VRS.store.addMovement({
            date: root.querySelector("#i-date").value,
            type: "in",
            part_id: parseInt(root.querySelector("#i-part").value, 10),
            qty: Math.abs(qty),
            car_id: null,
            supplier: root.querySelector("#i-sup").value,
            mileage: null,
            mechanic_id: null,
            note: root.querySelector("#i-note").value.trim(),
          });
          VRS.modal.close();
          VRS.app.refresh();
        };
      },
    });
  }

  function kpi(label, value, color) {
    return `<div class="kpi ${color}"><div class="kpi-val">${value}</div><div class="kpi-lbl">${label}</div></div>`;
  }
  VRS.ui.kpi = kpi;
})();
