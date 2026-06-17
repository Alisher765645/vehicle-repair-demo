/* analytics.js — экран «Аналитика» */
(function () {
  const VRS = window.VRS;
  const U = VRS.util;

  // фактический средний интервал замены по запчасти (км между заменами одной запчасти на одном авто)
  function factualInterval(partId) {
    const reps = VRS.store.activeReplacements().filter((r) => r.part_id === partId);
    const byCar = {};
    reps.forEach((r) => (byCar[r.car_id] = byCar[r.car_id] || []).push(r.mileage_at_replacement));
    const diffs = [];
    Object.values(byCar).forEach((arr) => {
      arr.sort((a, b) => a - b);
      for (let i = 1; i < arr.length; i++) diffs.push(arr[i] - arr[i - 1]);
    });
    if (!diffs.length) return null;
    return Math.round(diffs.reduce((a, b) => a + b, 0) / diffs.length);
  }

  VRS.screens.analytics = function (view) {
    const C = VRS.colors;
    const reps = VRS.store.activeReplacements();

    view.innerHTML = `
      <div class="page-head"><h2>Аналитика</h2></div>
      <div class="grid-2">
        <div class="card"><h3 class="card-title">Замены по месяцам</h3><div class="chart-box"><canvas id="a-months"></canvas></div></div>
        <div class="card"><h3 class="card-title">Топ-8 заменяемых запчастей</h3><div class="chart-box"><canvas id="a-top"></canvas></div></div>
      </div>
      <div class="grid-2">
        <div class="card"><h3 class="card-title">Плановые vs внеплановые</h3><div class="chart-box"><canvas id="a-type"></canvas></div></div>
        <div class="card"><h3 class="card-title">Остаток склада по категориям</h3><div class="chart-box"><canvas id="a-cat"></canvas></div></div>
      </div>
      <div class="card"><h3 class="card-title">Средний пробег между заменами vs норматив</h3>
        <div class="chart-box tall"><canvas id="a-interval"></canvas></div></div>
      <div class="card"><h3 class="card-title">Сводная таблица по запчастям</h3>
        <table class="table">
          <thead><tr>
            <th>Запчасть</th><th>Категория</th><th class="num">Замен</th>
            <th class="num">Ср. факт. интервал</th><th class="num">Норматив</th>
            <th class="num">% плановых</th><th class="num">Списано</th>
          </tr></thead>
          <tbody id="a-summary"></tbody>
        </table>
      </div>`;

    /* --- по месяцам --- */
    const now = new Date();
    const keys = [];
    for (let i = 11; i >= 0; i--)
      keys.push(new Date(now.getFullYear(), now.getMonth() - i, 1).toISOString().slice(0, 7));
    const months = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
    VRS.ui.makeChart("a-months", {
      type: "bar",
      data: {
        labels: keys.map((k) => months[+k.split("-")[1] - 1] + " " + k.slice(2, 4)),
        datasets: [{ data: keys.map((k) => reps.filter((r) => r.date.slice(0, 7) === k).length), backgroundColor: C.blue, borderRadius: 4 }],
      },
      options: VRS.ui.baseOpts(),
    });

    /* --- топ-8 --- */
    const byPart = {};
    reps.forEach((r) => (byPart[r.part_id] = (byPart[r.part_id] || 0) + 1));
    const top = Object.entries(byPart)
      .map(([id, n]) => ({ name: VRS.store.part(+id).name, n }))
      .sort((a, b) => b.n - a.n)
      .slice(0, 8);
    VRS.ui.makeChart("a-top", {
      type: "bar",
      data: { labels: top.map((t) => t.name), datasets: [{ data: top.map((t) => t.n), backgroundColor: C.green, borderRadius: 4 }] },
      options: Object.assign(VRS.ui.baseOpts(), { indexAxis: "y" }),
    });

    /* --- плановые/внеплановые --- */
    const planned = reps.filter((r) => r.type === "planned").length;
    const unplanned = reps.length - planned;
    VRS.ui.makeChart("a-type", {
      type: "doughnut",
      data: { labels: ["Плановые", "Внеплановые"], datasets: [{ data: [planned, unplanned], backgroundColor: [C.green, C.red] }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "bottom" } } },
    });

    /* --- по категориям --- */
    const catUnits = {};
    VRS.store.db.parts.forEach((p) => (catUnits[p.category] = (catUnits[p.category] || 0) + p.current_stock));
    const cats = Object.keys(catUnits);
    VRS.ui.makeChart("a-cat", {
      type: "doughnut",
      data: { labels: cats, datasets: [{ data: cats.map((c) => catUnits[c]), backgroundColor: C.cats }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "right" } } },
    });

    /* --- факт vs норматив --- */
    const intervalParts = VRS.store.db.parts.filter((p) => p.interval_km && byPart[p.id]);
    const rows = intervalParts
      .map((p) => ({ p, fact: factualInterval(p.id) }))
      .filter((x) => x.fact);
    VRS.ui.makeChart("a-interval", {
      type: "bar",
      data: {
        labels: rows.map((x) => x.p.name),
        datasets: [
          { label: "Факт", data: rows.map((x) => x.fact), backgroundColor: C.blue, borderRadius: 3 },
          { label: "Норматив", data: rows.map((x) => x.p.interval_km), backgroundColor: C.gray, borderRadius: 3 },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: "top" } },
        scales: { y: { beginAtZero: true } },
      },
    });

    /* --- сводная таблица --- */
    const tbody = view.querySelector("#a-summary");
    const summary = VRS.store.db.parts
      .map((p) => {
        const list = reps.filter((r) => r.part_id === p.id);
        if (!list.length) return null;
        const plannedN = list.filter((r) => r.type === "planned").length;
        const written = VRS.store.db.movements
          .filter((m) => m.part_id === p.id && m.type === "out")
          .reduce((a, m) => a + Math.abs(m.qty), 0);
        return {
          p,
          n: list.length,
          fact: factualInterval(p.id),
          plannedPct: Math.round((plannedN / list.length) * 100),
          written,
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.n - a.n);

    tbody.innerHTML = summary
      .map(
        (x) => `<tr>
          <td>${U.esc(x.p.name)}</td>
          <td>${U.esc(x.p.category)}</td>
          <td class="num">${x.n}</td>
          <td class="num">${x.fact ? U.fmtNum(x.fact) : "—"}</td>
          <td class="num muted">${x.p.interval_km ? U.fmtNum(x.p.interval_km) : "—"}</td>
          <td class="num">${x.plannedPct}%</td>
          <td class="num">${U.fmtNum(x.written)} ${U.esc(x.p.unit)}</td>
        </tr>`
      )
      .join("");
  };
})();
