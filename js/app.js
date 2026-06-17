/* app.js — утилиты, роутинг, модальные окна, инициализация */
(function () {
  const VRS = (window.VRS = window.VRS || {});
  VRS.screens = VRS.screens || {};

  /* ---------- Утилиты ---------- */
  const util = (VRS.util = {
    fmtNum(n) {
      if (n === null || n === undefined || isNaN(n)) return "—";
      return Math.round(n)
        .toString()
        .replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    },
    fmtSigned(n) {
      const s = util.fmtNum(Math.abs(n));
      return (n < 0 ? "−" : "+") + s;
    },
    fmtDate(iso) {
      if (!iso) return "—";
      const [y, m, d] = iso.split("-");
      return `${d}.${m}.${y}`;
    },
    todayISO() {
      return new Date().toISOString().slice(0, 10);
    },
    esc(s) {
      return (s == null ? "" : String(s)).replace(/[&<>"']/g, (c) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      }[c]));
    },
    badge(color, label) {
      return `<span class="badge ${color}">${util.esc(label)}</span>`;
    },
    downloadCSV(filename, rows) {
      const csv = rows
        .map((row) =>
          row
            .map((cell) => {
              const s = cell == null ? "" : String(cell);
              return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
            })
            .join(";")
        )
        .join("\r\n");
      const blob = new Blob(["﻿" + csv], {
        type: "text/csv;charset=utf-8;",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    },
  });

  /* ---------- Модальные окна ---------- */
  const modal = (VRS.modal = {
    open(title, bodyHTML, opts = {}) {
      const root = document.getElementById("modal-root");
      root.innerHTML = `
        <div class="modal-overlay">
          <div class="modal ${opts.wide ? "wide" : ""}">
            <div class="modal-head">
              <h3>${util.esc(title)}</h3>
              <button class="modal-x" aria-label="Закрыть">✕</button>
            </div>
            <div class="modal-body">${bodyHTML}</div>
          </div>
        </div>`;
      root.querySelector(".modal-x").onclick = () => modal.close();
      root.querySelector(".modal-overlay").onclick = (e) => {
        if (e.target.classList.contains("modal-overlay")) modal.close();
      };
      if (opts.onMount) opts.onMount(root.querySelector(".modal-body"));
    },
    close() {
      document.getElementById("modal-root").innerHTML = "";
    },
  });

  /* ---------- Приложение / роутинг ---------- */
  const app = (VRS.app = {
    current: "dashboard",
    role: "Администратор",
    charts: [],

    clearCharts() {
      this.charts.forEach((c) => {
        try {
          c.destroy();
        } catch (e) {}
      });
      this.charts = [];
    },

    show(name) {
      if (!VRS.screens[name]) name = "dashboard";
      this.current = name;
      this.clearCharts();
      document
        .querySelectorAll(".nav-btn")
        .forEach((b) => b.classList.toggle("active", b.dataset.screen === name));
      const view = document.getElementById("view");
      view.scrollTop = 0;
      VRS.screens[name](view);
    },

    refresh() {
      this.show(this.current);
    },

    setRole(role) {
      this.role = role;
      document.body.dataset.role = role;
    },

    init() {
      VRS.store.load();
      this.setRole("Администратор");

      document.querySelectorAll(".nav-btn").forEach((btn) => {
        btn.onclick = () => this.show(btn.dataset.screen);
      });

      const roleSel = document.getElementById("role-select");
      if (roleSel) {
        roleSel.onchange = () => this.setRole(roleSel.value);
      }

      const resetBtn = document.getElementById("reset-btn");
      if (resetBtn) {
        resetBtn.onclick = () => {
          if (confirm("Сбросить демо-данные к исходному состоянию?")) {
            VRS.store.reset();
            this.refresh();
          }
        };
      }

      this.show("dashboard");
    },
  });

  document.addEventListener("DOMContentLoaded", () => app.init());
})();
