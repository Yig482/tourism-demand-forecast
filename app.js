(() => {
  const { css, chart, axisX, axisY, tooltip, barValues, endLabels, fmt } = UI;
  const M = window.MONTHLY; // [period, nights, temp]
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const COVID = [2020, 2021];
  const byYear = {};
  M.forEach(([p, n]) => { const y = +p.slice(0, 4); (byYear[y] = byYear[y] || []).push(n); });
  const total = (y) => byYear[y].reduce((s, v) => s + v, 0);
  const fullYears = Object.keys(byYear).map(Number).filter((y) => byYear[y].length === 12);
  // Seasonal index from 2022-2025 (same formula as the workbook)
  const shareYears = [2022, 2023, 2024, 2025];
  const share = MONTHS.map((_, i) => shareYears.reduce((s, y) => s + byYear[y][i] / total(y), 0) / shareYears.length);
  const index = share.map((s) => s * 12);
  const ytd26 = byYear[2026].reduce((s, v) => s + v, 0);
  const est26 = ytd26 / share.slice(0, byYear[2026].length).reduce((s, v) => s + v, 0);
  const growth = Math.pow(total(2025) / total(2022), 1 / 3) - 1;
  const fc27 = est26 * (1 + growth);
  const B = window.BACKTEST;
  const err = (k) => B.reduce((s, r) => s + Math.abs(r[1] - r[k]), 0) / B.reduce((s, r) => s + r[1], 0);
  const mape = (k) => B.reduce((s, r) => s + Math.abs(r[1] - r[k]) / r[1], 0) / B.length;

  // ---------- KPI cards ----------
  function cards() {
    const card = (slot, name, sub, big, label, kpis) => `
      <article class="card" style="--c: var(--s${slot})">
        <div class="card-head"><span class="card-name">${name}</span></div>
        <p class="card-profile">${sub}</p>
        <div class="hero-num">${big}</div>
        <div class="hero-label">${label}</div>
        <div class="kpis">${kpis.map(([l, v]) => `<div><div class="kpi-label">${l}</div><div class="kpi-val">${v}</div></div>`).join("")}</div>
      </article>`;
    document.getElementById("kpiCards").innerHTML = [
      card(1, "2025", "Last full year", fmt.m(total(2025)), "tourist nights",
        [["vs 2024", "+" + fmt.pct(total(2025) / total(2024) - 1, 1)], ["vs 2019", "+" + fmt.pct(total(2025) / total(2019) - 1, 1)]]),
      card(2, "Peak month", "August, 2022–2025 average", index[7].toFixed(2) + "×", "an average month",
        [["July", index[6].toFixed(2) + "×"], ["January", index[0].toFixed(2) + "×"]]),
      card(3, "Forecast accuracy", "Tested on 2025", fmt.pct(err(3), 1), "volume-weighted error, Method B",
        [["Method A", fmt.pct(err(2), 1)], ["MAPE B / A", fmt.pct(mape(3), 1) + " / " + fmt.pct(mape(2), 1)]]),
      card(4, "2027", "Forecast", fmt.m(fc27), "tourist nights",
        [["2026 estimate", fmt.m(est26)], ["Growth used", "+" + fmt.pct(growth, 1)]]),
    ].join("");
  }

  // ---------- Explorer ----------
  const VIEWS = [
    { key: "hist", label: "Monthly history", desc: "Tourist nights every month, Jan 2017 – Aug 2026, with the average coast temperature (right axis)." },
    { key: "years", label: "Year by year", desc: "Total tourist nights per year. 2026 is an estimate from January–August; 2020–2021 are the COVID years." },
    { key: "index", label: "Seasonal index", desc: "Each month compared with an average month (1.00), 2022–2025." },
    { key: "fc", label: "Forecast", desc: "Monthly forecast Sep 2026 – Dec 2027 (Method B), against the same month in 2025." },
  ];
  let view = VIEWS[0], mode = "chart";
  UI.pills(document.getElementById("metricPicker"), VIEWS, (v) => { view = v; explorer(); });
  UI.segToggle((m) => { mode = m; explorer(); });

  function table(head, rows) {
    document.getElementById("explorerTable").innerHTML = `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  }
  function legend(items) {
    document.getElementById("legend").innerHTML = items.map(([n, c]) => `<span><i style="background:${c}"></i>${n}</span>`).join("");
  }
  function explorer() {
    document.getElementById("metricDesc").textContent = view.desc;
    document.getElementById("explorerChartBox").hidden = mode !== "chart";
    document.getElementById("explorerTable").hidden = mode !== "table";
    document.getElementById("metricNote").textContent = "";
    const c1 = css("--s1"), c2 = css("--s2"), c3 = css("--s3"), c4 = css("--s4"), grey = css("--text-3");
    if (view.key === "hist") {
      legend([["Tourist nights", c1], ["Avg temperature °C", c2]]);
      if (mode === "table") return table(["Month", "Tourist nights", "Temp °C"], M.slice().reverse().map(([p, n, t]) => [p, fmt.n(n), t == null ? "–" : t.toFixed(1)]));
      chart("explorerChart", {
        data: {
          labels: M.map((r) => r[0]),
          datasets: [
            { type: "bar", label: "Tourist nights", data: M.map((r) => r[1]), backgroundColor: M.map((r) => (COVID.includes(+r[0].slice(0, 4)) ? css("--grid") : c1)), yAxisID: "y", barPercentage: 1, categoryPercentage: 0.9 },
            { type: "line", label: "Temperature", data: M.map((r) => r[2]), borderColor: c2, backgroundColor: c2, pointRadius: 0, borderWidth: 1.5, yAxisID: "y2", tension: 0.3 },
          ],
        },
        options: {
          responsive: true, maintainAspectRatio: false, interaction: { mode: "index", intersect: false },
          scales: {
            x: { ...axisX(), ticks: { maxRotation: 0, autoSkip: false, callback: function (v) { const l = this.getLabelForValue(v); return l.endsWith("-01") ? l.slice(0, 4) : null; } } },
            y: axisY((v) => v / 1e6 + "m"),
            y2: { position: "right", grid: { display: false }, border: { display: false }, ticks: { callback: (v) => v + "°", maxTicksLimit: 6 } },
          },
          plugins: { legend: { display: false }, tooltip: tooltip({ callbacks: { label: (c) => c.datasetIndex === 0 ? ` ${fmt.n(c.raw)} nights` : ` ${c.raw}°C` } }) },
        },
      });
      document.getElementById("metricNote").textContent = "Grey bars: 2020–2021 (COVID).";
    } else if (view.key === "years") {
      const ys = fullYears.concat([2026]);
      const vals = ys.map((y) => (y === 2026 ? est26 : total(y)));
      legend([["Actual", c1], ["COVID year", grey], ["2026 estimate", c3]]);
      if (mode === "table") return table(["Year", "Tourist nights", "Change"], ys.map((y, i) => [y + (y === 2026 ? " (est.)" : ""), fmt.n(vals[i]), i ? (vals[i] / vals[i - 1] - 1 >= 0 ? "+" : "") + fmt.pct(vals[i] / vals[i - 1] - 1, 1) : "–"]));
      chart("explorerChart", {
        type: "bar",
        data: { labels: ys.map((y) => (y === 2026 ? "2026e" : String(y))), datasets: [{ data: vals, backgroundColor: ys.map((y) => (y === 2026 ? c3 : COVID.includes(y) ? grey : c1)), borderRadius: 4, maxBarThickness: 48 }] },
        plugins: [barValues],
        options: { responsive: true, maintainAspectRatio: false, layout: { padding: { top: 20 } }, scales: { x: axisX(), y: axisY((v) => v / 1e6 + "m") },
          plugins: { legend: { display: false }, barValues: { format: (v) => (v / 1e6).toFixed(1) }, tooltip: tooltip({ callbacks: { label: (c) => ` ${fmt.n(c.raw)} nights` } }) } },
      });
    } else if (view.key === "index") {
      legend([["Seasonal index", c1]]);
      if (mode === "table") return table(["Month", "Share of year", "Index"], MONTHS.map((m, i) => [m, fmt.pct(share[i], 1), index[i].toFixed(2)]));
      chart("explorerChart", {
        type: "bar",
        data: { labels: MONTHS, datasets: [{ data: index, backgroundColor: index.map((v) => (v >= 1 ? c1 : grey)), borderRadius: 4, maxBarThickness: 44 }] },
        plugins: [barValues],
        options: { responsive: true, maintainAspectRatio: false, layout: { padding: { top: 20 } }, scales: { x: axisX(), y: axisY((v) => v + "×") },
          plugins: { legend: { display: false }, barValues: { format: (v) => v.toFixed(2) }, tooltip: tooltip({ callbacks: { label: (c) => ` ${c.raw.toFixed(2)}× an average month` } }) } },
      });
    } else {
      const F = window.FORECAST;
      legend([["Forecast", c3], ["Same month 2025", grey]]);
      if (mode === "table") return table(["Month", "Forecast", "Same month 2025", "Change"], F.map((r) => [MONTHS[r[1] - 1] + " " + r[0], fmt.n(r[2]), fmt.n(r[3]), (r[2] >= r[3] ? "+" : "") + fmt.pct(r[2] / r[3] - 1, 1)]));
      chart("explorerChart", {
        type: "bar",
        data: { labels: F.map((r) => MONTHS[r[1] - 1] + " " + String(r[0]).slice(2)), datasets: [
          { label: "Forecast", data: F.map((r) => r[2]), backgroundColor: c3, borderRadius: 3, maxBarThickness: 26 },
          { label: "Same month 2025", data: F.map((r) => r[3]), backgroundColor: grey, borderRadius: 3, maxBarThickness: 26 },
        ] },
        options: { responsive: true, maintainAspectRatio: false, scales: { x: { ...axisX(), ticks: { maxRotation: 0, autoSkip: true } }, y: axisY((v) => v / 1e6 + "m") },
          plugins: { legend: { display: false }, tooltip: tooltip({ callbacks: { label: (c) => ` ${c.dataset.label}: ${fmt.n(c.raw)}` } }) } },
      });
    }
  }

  // ---------- Findings ----------
  function findings() {
    const c1 = css("--s1"), c2 = css("--s2"), c3 = css("--s3"), grey = css("--text-3");
    chart("f1Chart", {
      type: "bar",
      data: { labels: MONTHS.map((m) => m[0]), datasets: [{ data: index, backgroundColor: index.map((v) => (v >= 1 ? c1 : grey)), borderRadius: 3 }] },
      options: { responsive: true, maintainAspectRatio: false, scales: { x: axisX(), y: axisY((v) => v + "×") },
        plugins: { legend: { display: false }, tooltip: tooltip({ callbacks: { title: (i) => MONTHS[i[0].dataIndex], label: (c) => ` ${c.raw.toFixed(2)}×` } }) } },
    });
    chart("f2Chart", {
      type: "line",
      data: { labels: B.map((r) => r[0]), datasets: [
        { label: "Actual", data: B.map((r) => r[1]), borderColor: css("--text"), backgroundColor: css("--text"), borderWidth: 2.5, pointRadius: 2.5 },
        { label: "Method B", data: B.map((r) => r[3]), borderColor: c2, backgroundColor: c2, borderWidth: 2, pointRadius: 0, borderDash: [5, 3] },
        { label: "Method A", data: B.map((r) => r[2]), borderColor: grey, backgroundColor: grey, borderWidth: 1.5, pointRadius: 0, borderDash: [2, 3] },
      ] },
      options: { responsive: true, maintainAspectRatio: false, interaction: { mode: "index", intersect: false },
        scales: { x: axisX(), y: axisY((v) => v / 1e6 + "m") },
        plugins: { legend: { display: true, position: "bottom", labels: { boxWidth: 10, boxHeight: 10, usePointStyle: true } },
          tooltip: tooltip({ callbacks: { label: (c) => ` ${c.dataset.label}: ${fmt.n(c.raw)}` } }) } },
    });
    const S = window.SUMMERS;
    chart("f3Chart", {
      type: "scatter",
      data: { datasets: [{ data: S.map((r) => ({ x: r[2], y: r[1], year: r[0] })), backgroundColor: c3, pointRadius: 6, pointHoverRadius: 8 }] },
      plugins: [{ id: "yearLabels", afterDatasetsDraw(ch) {
        const ctx = ch.ctx; ctx.save(); ctx.font = "500 11px Inter, system-ui, sans-serif"; ctx.fillStyle = css("--text-2");
        ch.getDatasetMeta(0).data.forEach((p, i) => { const left = S[i][0] === 2019; ctx.textAlign = left ? "right" : "left"; ctx.fillText(S[i][0], p.x + (left ? -9 : 9), p.y + 4); }); ctx.restore();
      } }],
      options: { responsive: true, maintainAspectRatio: false, layout: { padding: { right: 30 } },
        scales: { x: { grid: { color: css("--grid") }, border: { display: false }, title: { display: true, text: "Average temperature Jun–Sep, °C" }, ticks: { callback: (v) => v + "°" } },
          y: { grid: { color: css("--grid") }, border: { display: false }, ticks: { callback: (v) => (v / 1e6).toFixed(1) + "m", maxTicksLimit: 6 } } },
        plugins: { legend: { display: false }, tooltip: tooltip({ callbacks: { label: (c) => ` ${c.raw.year}: ${c.raw.x.toFixed(1)}°C, ${fmt.m(c.raw.y)} nights` } }) } },
    });
  }

  // ---------- Plan ----------
  function plan() {
    const P = window.PLAN;
    const c1 = css("--s1"), c3 = css("--s3"), c4 = css("--s4");
    document.getElementById("planLegend").innerHTML = [["Demand", css("--text")], ["Level production", c4], ["Chase production", c3]]
      .map(([n, c]) => `<span><i style="background:${c}"></i>${n}</span>`).join("");
    chart("planChart", {
      data: { labels: P.map((r) => r[0]), datasets: [
        { type: "line", label: "Demand", data: P.map((r) => r[2]), borderColor: css("--text"), backgroundColor: css("--text"), borderWidth: 2.5, pointRadius: 2.5, order: 0 },
        { type: "bar", label: "Level production", data: P.map((r) => r[4]), backgroundColor: c4, borderRadius: 3, maxBarThickness: 22, order: 1 },
        { type: "bar", label: "Chase production", data: P.map((r) => r[7]), backgroundColor: c3, borderRadius: 3, maxBarThickness: 22, order: 1 },
      ] },
      options: { responsive: true, maintainAspectRatio: false, interaction: { mode: "index", intersect: false },
        scales: { x: axisX(), y: axisY((v) => (v / 1e6).toFixed(1) + "m L") },
        plugins: { legend: { display: false }, tooltip: tooltip({ callbacks: { label: (c) => ` ${c.dataset.label}: ${fmt.n(c.raw)} L` } }) } },
    });
    const sum = (k) => P.reduce((s, r) => s + r[k], 0);
    const pos = (k) => P.reduce((s, r) => s + Math.max(0, r[k]), 0);
    const level = sum(4) * 0.30 + sum(6) * 0.12 + pos(5) * 0.02;
    const chase = sum(7) * 0.30 + sum(9) * 0.12 + pos(8) * 0.02;
    const box = (l, v) => `<div class="cost"><div class="kpi-label">${l}</div><div class="kpi-val">${v}</div></div>`;
    document.getElementById("costRow").innerHTML = [
      box("Level output per month", fmt.m(P[0][4], 2) + " L"),
      box("Level plan, total cost", "€" + (level / 1e6).toFixed(2) + "m"),
      box("Chase plan, total cost", "€" + (chase / 1e6).toFixed(2) + "m"),
      box("Chase overtime, Jul–Aug", fmt.m(sum(9), 2) + " L"),
      box("Chase saves", "€" + ((level - chase) / 1e6).toFixed(2) + "m"),
    ].join("");
  }

  cards();
  UI.sources(window.SOURCES);
  UI.onRender(explorer);
  UI.onRender(findings);
  UI.onRender(plan);
  UI.start();
})();
