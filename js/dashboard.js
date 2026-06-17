/* dashboard.js — экран «Обзор» */
(function () {
  const VRS = window.VRS;
  const U = VRS.util;

  // палитра
  const C = {
    blue: "#2563eb",
    green: "#16a34a",
    yellow: "#d97706",
    red: "#dc2626",
    gray: "#94a3b8",
    cats: ["#2563eb", "#16a34a", "#d97706", "#dc2626", "#7c3aed", "#0891b2", "#db2777", "#64748b"],
  };
  VRS.colors = C;

  // безопасное создание графика (если Chart.js не загрузился — заглушка)
  VRS.ui.makeChart = function (canvasId, config) {
    const cv = document.getElementById(canvasId);
    if (!cv) return;
    if (typeof Chart === "undefined") {
      cv.outerHTML = `<div class="muted pad">График недоступен (нет подключения к CDN Chart.js)</div>`;
      return;
    }
    const ch = new Chart(cv.getContext("2d"), config);
    VRS.app.charts.push(ch);
    return ch;
  };

  function monthKey(iso) {
    return iso.slice(0, 7);
  }
  function monthLabel(key) {
    const months = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
    const [y, m] = key.split("-");
    return months[+m - 1] + " " + y.slice(2);
  }

  VRS.screens.dashboard = function (view) {
    const reps = VRS.store.activeReplacements();
    const s = VRS.rules.summary();
    const totalUnits = VRS.store.db.parts.reduce((a, p) => a + p.current_stock, 0);
    const unplanned = reps.filter((r) => r.type === "unplanned").length;

    view.innerHTML = `
      <div class="page-head"><h2>Обзор парка</h2></div>
      <div class="kpi-grid">
        ${VRS.ui.kpi("Всего замен", U.fmtNum(reps.length), "")}
        ${VRS.ui.kpi("Внеплановых", U.fmtNum(unplanned), unplanned ? "yellow" : "")}
        ${VRS.ui.kpi("Дефицит склада", s.deficit.length, s.deficit.length ? "red" : "")}
        ${VRS.ui.kpi("Единиц на складе", U.fmtNum(totalUnits), "")}
      </div>
      <div class="grid-2">
        <div class="card"><h3 class="card-title">Замены по месяцам</h3><div class="chart-box"><canvas id="ch-months"></canvas></div></div>
        <div class="card"><h3 class="card-title">Топ заменяемых запчастей</h3><div class="chart-box"><canvas id="ch-top"></canvas></div></div>
      </div>
      <div class="grid-2">
        <div class="card"><h3 class="card-title">Состояние склада по категориям</h3><div class="chart-box"><canvas id="ch-cat"></canvas></div></div>
        <div class="card"><h3 class="card-title">Последние замены</h3>
          <table class="table compact">
            <thead><tr><th>Дата</th><th>Авто</th><th>Запчасть</th><th>Тип</th></tr></thead>
            <tbody>${reps
              .slice()
              .sort((a, b) => (a.date < b.date ? 1 : -1))
              .slice(0, 6)
              .map((r) => {
                const car = VRS.store.car(r.car_id);
                const part = VRS.store.part(r.part_id);
                return `<tr><td>${U.fmtDate(r.date)}</td><td>${U.esc(car ? car.num : "—")}</td><td>${U.esc(part ? part.name : "—")}</td><td>${
                  r.type === "unplanned" ? U.badge("red", "Внепл.") : U.badge("green", "План.")
                }</td></tr>`;
              })
              .join("")}</tbody>
          </table>
        </div>
      </div>`;

    // --- Замены по месяцам (12 мес) ---
    const now = new Date();
    const keys = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      keys.push(d.toISOString().slice(0, 7));
    }
    const counts = keys.map((k) => reps.filter((r) => monthKey(r.date) === k).length);
    VRS.ui.makeChart("ch-months", {
      type: "bar",
      data: {
        labels: keys.map(monthLabel),
        datasets: [{ label: "Замен", data: counts, backgroundColor: C.blue, borderRadius: 4 }],
      },
      options: baseOpts(),
    });

    // --- Топ запчастей ---
    const byPart = {};
    reps.forEach((r) => (byPart[r.part_id] = (byPart[r.part_id] || 0) + 1));
    const top = Object.entries(byPart)
      .map(([id, n]) => ({ name: VRS.store.part(+id).name, n }))
      .sort((a, b) => b.n - a.n)
      .slice(0, 8);
    VRS.ui.makeChart("ch-top", {
      type: "bar",
      data: {
        labels: top.map((t) => t.name),
        datasets: [{ label: "Замен", data: top.map((t) => t.n), backgroundColor: C.green, borderRadius: 4 }],
      },
      options: Object.assign(baseOpts(), { indexAxis: "y" }),
    });

    // --- Состояние склада по категориям (донат) ---
    const catUnits = {};
    VRS.store.db.parts.forEach(
      (p) => (catUnits[p.category] = (catUnits[p.category] || 0) + p.current_stock)
    );
    const cats = Object.keys(catUnits);
    VRS.ui.makeChart("ch-cat", {
      type: "doughnut",
      data: {
        labels: cats,
        datasets: [{ data: cats.map((c) => catUnits[c]), backgroundColor: C.cats }],
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "right" } } },
    });
  };

  function baseOpts() {
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
    };
  }
  VRS.ui.baseOpts = baseOpts;
})();
