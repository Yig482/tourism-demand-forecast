// Shared helpers: theme, Chart.js defaults, value labels, chart registry.
window.UI = (() => {
  const root = document.documentElement;
  const css = (name) => getComputedStyle(root).getPropertyValue(name).trim();
  const isDark = () =>
    root.dataset.theme === "dark" || (!root.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches);
  try { const saved = localStorage.getItem("theme"); if (saved) root.dataset.theme = saved; } catch (e) {}

  const renderers = [];
  const onRender = (fn) => renderers.push(fn);
  const renderAll = () => { applyDefaults(); renderers.forEach((f) => f()); };

  document.getElementById("themeToggle").addEventListener("click", () => {
    root.dataset.theme = isDark() ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
    renderAll();
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", renderAll);

  function applyDefaults() {
    Chart.defaults.font.family = "Inter, system-ui, sans-serif";
    Chart.defaults.font.size = 12;
    Chart.defaults.color = css("--text-2");
    Chart.defaults.borderColor = css("--grid");
    Chart.defaults.animation.duration = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 400;
  }
  const tooltip = (extra = {}) => ({
    backgroundColor: css("--surface"), titleColor: css("--text"), bodyColor: css("--text"),
    borderColor: css("--border"), borderWidth: 1, padding: 10, cornerRadius: 8,
    boxWidth: 10, boxHeight: 10, boxPadding: 4, usePointStyle: true, titleFont: { weight: "600" }, ...extra,
  });

  const barValues = {
    id: "barValues",
    afterDatasetsDraw(chart, _a, opts) {
      if (!opts || !opts.format) return;
      const ctx = chart.ctx;
      const horizontal = chart.options.indexAxis === "y";
      ctx.save();
      ctx.font = "600 12px Inter, system-ui, sans-serif";
      ctx.fillStyle = css("--text");
      chart.data.datasets.forEach((ds, di) => {
        if (opts.datasets && !opts.datasets.includes(di)) return;
        chart.getDatasetMeta(di).data.forEach((bar, i) => {
          const v = ds.data[i];
          if (v == null) return;
          const t = opts.format(v);
          if (horizontal) { ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(t, bar.x + 8, bar.y); }
          else { ctx.textAlign = "center"; ctx.textBaseline = "bottom"; ctx.fillText(t, bar.x, bar.y - 5); }
        });
      });
      ctx.restore();
    },
  };
  const endLabels = {
    id: "endLabels",
    afterDatasetsDraw(chart, _a, opts) {
      if (!opts || !opts.format) return;
      const ctx = chart.ctx;
      const items = [];
      chart.data.datasets.forEach((ds, di) => {
        const meta = chart.getDatasetMeta(di);
        if (meta.hidden || ds.noLabel) return;
        let idx = ds.data.length - 1;
        while (idx >= 0 && ds.data[idx] == null) idx--;
        if (idx < 0) return;
        const pt = meta.data[idx];
        items.push({ y: pt.y, x: pt.x, text: `${ds.label} ${opts.format(ds.data[idx])}`, strong: ds.strong !== false });
      });
      items.sort((a, b) => a.y - b.y);
      for (let i = 1; i < items.length; i++) if (items[i].y - items[i - 1].y < 15) items[i].y = items[i - 1].y + 15;
      ctx.save();
      ctx.font = "500 12px Inter, system-ui, sans-serif";
      ctx.textBaseline = "middle";
      items.forEach((it) => { ctx.fillStyle = it.strong ? css("--text") : css("--text-3"); ctx.fillText(it.text, it.x + 10, it.y); });
      ctx.restore();
    },
  };

  const charts = {};
  function chart(id, config) {
    if (charts[id]) charts[id].destroy();
    charts[id] = new Chart(document.getElementById(id), config);
    return charts[id];
  }
  const axisX = () => ({ grid: { display: false }, border: { color: css("--border") } });
  const axisY = (cb, extra = {}) => ({ beginAtZero: true, border: { display: false }, grid: { color: css("--grid") }, ticks: { maxTicksLimit: 6, padding: 6, callback: cb }, ...extra });

  // Chart / table toggle + pill picker wiring
  function segToggle(onChange) {
    document.querySelectorAll(".seg").forEach((b) => b.addEventListener("click", () => {
      document.querySelectorAll(".seg").forEach((s) => { s.classList.toggle("active", s === b); s.setAttribute("aria-pressed", s === b); });
      onChange(b.dataset.view);
    }));
  }
  function pills(el, items, onChange) {
    el.innerHTML = items.map((m, i) => `<button type="button" class="pill" role="tab" aria-selected="${i === 0}" data-key="${m.key}">${m.label}</button>`).join("");
    el.addEventListener("click", (e) => {
      const b = e.target.closest(".pill");
      if (!b) return;
      el.querySelectorAll(".pill").forEach((p) => p.setAttribute("aria-selected", p === b));
      onChange(items.find((m) => m.key === b.dataset.key));
    });
  }
  function sources(list) {
    document.getElementById("sources").innerHTML = list.map(
      ([k, what, url]) => `<li><span class="src-co">${k}:</span> <a href="${url}" target="_blank" rel="noopener">${what}</a></li>`).join("");
  }
  function start() {
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(renderAll); else renderAll();
    let rt;
    addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(renderAll, 200); });
  }
  const fmt = {
    m: (v, d = 1) => (v == null ? "–" : (v / 1e6).toFixed(d) + "m"),
    eur: (v) => (v == null ? "–" : "€" + v.toFixed(2)),
    eurm: (v, d = 1) => (v == null ? "–" : "€" + v.toFixed(d) + "m"),
    pct: (v, d = 0) => (v == null || v === "" ? "–" : (v * 100).toFixed(d) + "%"),
    n: (v) => (v == null ? "–" : Math.round(v).toLocaleString("en-GB")),
  };
  return { css, chart, axisX, axisY, tooltip, barValues, endLabels, onRender, renderAll, segToggle, pills, sources, start, fmt };
})();
