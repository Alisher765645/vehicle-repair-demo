/* alerts.js — экран «Сигнализация» */
(function () {
  const VRS = window.VRS;
  const U = VRS.util;

  VRS.screens.alerts = function (view) {
    const s = VRS.rules.summary();

    const sigRow = (sig) => {
      const car = sig.car;
      const part = sig.part;
      const rem = sig.remaining;
      const txt =
        rem <= 0
          ? `просрочено на ${U.fmtNum(-rem)} км`
          : `осталось ${U.fmtNum(rem)} км`;
      return `<div class="alert-row ${sig.level.color}">
        <div class="ar-main">
          <b>${U.esc(car.num)}</b> · ${U.esc(car.plate)} — ${U.esc(part.name)}
        </div>
        <div class="ar-sub">Замена при ${U.fmtNum(sig.dueAt)} км · текущий ${U.fmtNum(car.current_mileage)} км · <b>${txt}</b></div>
      </div>`;
    };

    const stockRow = (p) => {
      const st = VRS.rules.stockStatus(p);
      return `<div class="alert-row ${st.color}">
        <div class="ar-main"><b>${U.esc(p.name)}</b> · ${U.esc(p.article)}</div>
        <div class="ar-sub">Остаток ${U.fmtNum(p.current_stock)} ${p.unit} · минимум ${U.fmtNum(p.min_stock)} · ${st.label}</div>
      </div>`;
    };

    const upcoming = VRS.rules.upcoming(30);

    view.innerHTML = `
      <div class="page-head"><h2>Система сигнализации</h2></div>
      <div class="kpi-grid">
        ${VRS.ui.kpi("Критичных замен", s.crit.length, s.crit.length ? "red" : "")}
        ${VRS.ui.kpi("Предупреждений", s.warn.length, s.warn.length ? "yellow" : "")}
        ${VRS.ui.kpi("Дефицит склада", s.deficit.length, s.deficit.length ? "red" : "")}
        ${VRS.ui.kpi("Под контролем", s.ok.length, "green")}
      </div>
      <div class="two-col">
        <div class="card">
          <h3 class="card-title red-text">Критичные замены (просрочено)</h3>
          ${s.crit.length ? s.crit.sort((a, b) => a.remaining - b.remaining).map(sigRow).join("") : empty()}
          <h3 class="card-title yellow-text">Предупреждения (скоро замена)</h3>
          ${s.warn.length ? s.warn.sort((a, b) => a.remaining - b.remaining).map(sigRow).join("") : empty()}
        </div>
        <div class="card">
          <h3 class="card-title red-text">Дефицит на складе</h3>
          ${s.deficit.length ? s.deficit.map(stockRow).join("") : empty()}
          ${s.lowStock.length ? `<h3 class="card-title yellow-text">Низкий остаток</h3>${s.lowStock.map(stockRow).join("")}` : ""}
          <h3 class="card-title">Плановые замены — ближайшие 30 дней</h3>
          <table class="table compact">
            <thead><tr><th>Авто</th><th>Запчасть</th><th class="num">Осталось, км</th><th class="num">≈ дней</th></tr></thead>
            <tbody>${
              upcoming.length
                ? upcoming
                    .slice(0, 20)
                    .map(
                      (u) =>
                        `<tr><td>${U.esc(u.car.num)}</td><td>${U.esc(u.part.name)}</td><td class="num">${U.fmtNum(u.remaining)}</td><td class="num">${u.etaDays}</td></tr>`
                    )
                    .join("")
                : `<tr><td colspan="4" class="muted">Нет ближайших плановых замен</td></tr>`
            }</tbody>
          </table>
        </div>
      </div>`;

    function empty() {
      return `<div class="muted pad">Нет записей</div>`;
    }
  };
})();
