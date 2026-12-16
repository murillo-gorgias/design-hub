/* Salary calculator design mock: page behaviour. Sample numbers only (see data.js). */

const $ = (sel, root = document) => root.querySelector(sel);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (v, cur) => new Intl.NumberFormat('en-US', { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(v);
const num = v => new Intl.NumberFormat('en-US').format(Math.round(v));

/* ---------- Tabs ---------- */
document.querySelectorAll('.tab').forEach(btn => btn.addEventListener('click', () => {
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b === btn));
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + btn.dataset.view));
}));

/* ---------- Shared select helpers ---------- */
function fill(select, placeholder, values, current) {
  const opts = values.map(v => `<option value="${esc(v)}"${v === current ? ' selected' : ''}>${esc(v)}</option>`).join('');
  select.innerHTML = `<option value="" disabled${current ? '' : ' selected'}>${esc(placeholder)}</option>${opts}`;
  select.disabled = values.length === 0;
}
const levelLabel = l => `${l.code} · ${l.name}`;
const findLevel = (track, label) => (LEVELS[track] || []).find(l => levelLabel(l) === label);

/* Cascading role + location selects. Returns a reader for the current state. */
function roleForm(ids, initial = {}) {
  const el = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, document.getElementById(id)]));
  const state = { ...initial };
  function render() {
    fill(el.fn, 'Select function…', Object.keys(FUNCTIONS), state.fn);
    fill(el.family, state.fn ? 'Select job family…' : 'Select function first…', state.fn ? FUNCTIONS[state.fn] : [], state.family);
    fill(el.track, state.family ? 'Select track…' : 'Select job family first…', state.family ? Object.keys(LEVELS) : [], state.track);
    fill(el.level, state.track ? 'Select level…' : 'Select track first…', state.track ? LEVELS[state.track].map(levelLabel) : [], state.level);
    fill(el.country, 'Select country…', Object.keys(LOCATIONS), state.country);
    fill(el.location, state.country ? 'Select location…' : 'Select country first…', state.country ? Object.keys(LOCATIONS[state.country].places) : [], state.location);
    if (el.start) fill(el.start, 'Select start date…', START_DATES, state.start);
  }
  const resets = { fn: ['family', 'track', 'level'], family: ['track', 'level'], track: ['level'], country: ['location'] };
  Object.entries(el).forEach(([k, s]) => s && s.addEventListener('change', () => {
    state[k] = s.value;
    (resets[k] || []).forEach(r => delete state[r]);
    render();
    form.onChange && form.onChange();
  }));
  const form = {
    state,
    clear() { Object.keys(state).forEach(k => delete state[k]); render(); form.onChange && form.onChange(); },
    fields: Object.keys(el),
  };
  render();
  return form;
}

/* ---------- Numbers ---------- */
function compute(s) {
  const loc = LOCATIONS[s.country];
  const factor = loc.places[s.location];
  const level = findLevel(s.track, s.level);
  const cur = loc.currency;
  const marketBase = BASE_SF[level.code] * factor * loc.fx;
  const benefitsLocal = BENEFITS.reduce((t, b) => t + (b.value || 0), 0) / 0.92 * loc.fx;
  const options = OPTIONS.map(o => {
    const base = Math.round(marketBase * o.cash / 10) * 10;
    const variable = Math.round(base * VARIABLE_PCT / 10) * 10;
    const ote = base + variable;
    const shares = Math.round(BASE_SF[level.code] * EQUITY_PCT[level.code] * o.equity / SAMPLE_SHARE_PRICE);
    const equity4 = shares * SAMPLE_SHARE_PRICE * 1.3;
    const annEquity = equity4 / 4 * loc.fx;
    return {
      ...o, base, variable, ote, net: ote * TAX_KEEP,
      flBase: base / loc.fx * FULLY_LOADED, flVar: variable / loc.fx * FULLY_LOADED,
      shares, equity4, annEquity, benefits: benefitsLocal,
      total: ote + annEquity + benefitsLocal,
    };
  });
  return { cur, loc, level, factor, options, benefitsLocal };
}

/* ---------- Calculator ---------- */
const calc = roleForm(
  { fn: 'f-function', family: 'f-family', track: 'f-track', level: 'f-level', country: 'f-country', location: 'f-location', start: 'f-start' },
  { fn: 'Marketing', family: 'Account Based Marketing', track: 'Individual contributor (IC)', level: 'L4 · Senior', country: 'France', location: 'Paris · Hub', start: 'Jan 2027' },
);
let selected = 1; // index into OPTIONS
let showTax = false;
const out = $('#calc-out');
$('#reset').addEventListener('click', () => calc.clear());

const FIELD_NAMES = { fn: 'Function', family: 'Job family', track: 'Track', level: 'Level', country: 'Country', location: 'Location', start: 'Start date' };

function renderCalc() {
  const filled = calc.fields.filter(f => calc.state[f]);
  $('#progress').textContent = `${filled.length} of ${calc.fields.length} done`;
  if (filled.length < calc.fields.length) return renderEmpty(filled);
  const r = compute(calc.state);
  out.innerHTML = summary(r) + picker() + sections(r) + footnotes();
  bindResults();
}

function renderEmpty(filled) {
  out.innerHTML = `
    <div class="panel empty">
      <img src="assets/flower-ink.svg" alt="">
      <div class="kicker"><span class="ast" aria-hidden="true"></span>Start here</div>
      <h3>Pick a role and a location to see the offer</h3>
      <p>You'll get three pay options, each with cash, equity and benefits, plus a 4-year view and pay steps.</p>
      <ul class="checklist">
        ${calc.fields.map(f => `<li class="${filled.includes(f) ? 'done' : ''}"><span class="dot"></span>${FIELD_NAMES[f]}</li>`).join('')}
      </ul>
    </div>`;
}

function summary(r) {
  const s = calc.state; const o = r.options[selected];
  const [city, kind] = s.location.split(' · ');
  return `
    <section class="panel summary">
      <div class="summary-head">
        <div>
          <div class="kicker"><span class="ast" aria-hidden="true"></span>Offer summary · Option ${o.n}</div>
          <h2>${esc(r.level.name)} ${esc(s.family)}</h2>
          <ul class="meta">
            <li>${esc(s.fn)}</li><li>${esc(s.track)}</li><li>${esc(r.level.code)}</li>
            <li>${esc(city)}, ${esc(s.country)} (${esc(kind)})</li><li>Starts ${esc(s.start)}</li>
          </ul>
        </div>
        <div class="actions">
          <button class="btn" onclick="window.print()">Export PDF</button>
          <label class="switch" title="Hides fully loaded cost and pay steps"><input type="checkbox" id="candidate"${document.body.classList.contains('candidate') ? ' checked' : ''}> Candidate version</label>
        </div>
      </div>
      <p class="desc"><b>${esc(r.level.name)}:</b> ${esc(r.level.desc)}</p>
      <div class="headline">
        <div><div class="kicker">Total target cash</div><div class="v">${money(o.ote, r.cur)}</div><div class="s">Base plus variable, per year</div></div>
        <div><div class="kicker">Equity, 4-year value</div><div class="v">${money(o.equity4, 'USD')}</div><div class="s">${num(o.shares)} shares, estimated</div></div>
        <div><div class="kicker">Total yearly value</div><div class="v">${money(o.total, r.cur)}</div><div class="s">Cash, equity and benefits<sup>2</sup></div></div>
      </div>
    </section>`;
}

function picker() {
  return `
    <div class="picker" role="tablist" aria-label="Pay option">
      ${OPTIONS.map((o, i) => `<button role="tab" aria-selected="${i === selected}" class="${i === selected ? 'active' : ''}" data-opt="${i}">
        <span class="kicker"><span>Option ${o.n}</span>${i === 1 ? '<span>Default</span>' : ''}</span><span class="name">${o.name}</span></button>`).join('')}
    </div>
    <p class="picker-note">Every section below updates to the option you pick. You can also click any column.</p>`;
}

/* rows: [{ label, sub, values: [..3], total }] */
function otable(rows, { taxRow } = {}) {
  const head = OPTIONS.map((o, i) => `<th class="${i === selected ? 'sel' : ''}" data-opt="${i}"><span class="kicker">${i === selected ? '<span class="sel-mark"></span>' : ''}Option ${o.n}</span><span class="nm">${o.name}</span></th>`).join('');
  const body = rows.map(r => `<tr class="${r.total ? 'total' : ''}${r.tax ? ' tax' + (showTax ? '' : ' hidden') : ''}">
      <td>${r.label}${r.sub ? `<span class="sub">${r.sub}</span>` : ''}</td>
      ${r.values.map((v, i) => `<td class="${i === selected ? 'sel' : ''}" data-opt="${i}">${v}</td>`).join('')}</tr>`).join('');
  return `<table class="otable"><thead><tr><th></th>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

function sectionHead(kicker, title, text, right = '') {
  return `<div class="section-head"><div><div class="kicker">${kicker}</div><h3>${title}</h3><p>${text}</p></div>${right}</div>`;
}

function sections(r) {
  const c = r.cur; const O = r.options;
  const cash = `<section class="section">
    ${sectionHead('01 · Cash', 'Cash compensation', `Base salary and variable target per year, in ${c}.`,
      `<label class="switch"><input type="checkbox" id="taxToggle"${showTax ? ' checked' : ''}> After-tax estimate<sup>1</sup></label>`)}
    ${otable([
      { label: 'Base salary', values: O.map(o => money(o.base, c)) },
      { label: 'Variable target', sub: `${Math.round(VARIABLE_PCT * 100)}% of base`, values: O.map(o => money(o.variable, c)) },
      { label: 'Total target cash', sub: 'On-target earnings (OTE)', values: O.map(o => money(o.ote, c)), total: true },
      { label: 'Estimated take-home', sub: 'Single filer, standard rates', values: O.map(o => money(o.net, c)), tax: true },
    ])}
    <details class="how"><summary>How it's calculated</summary><div class="how-body">
      Base salary = market rate for the role at the San Francisco reference × location factor for ${esc(calc.state.location)} (<code>${r.factor}</code>) × FX rate (<code>${r.loc.fx}</code>) × option cash multiplier.
    </div></details>
  </section>`;

  const fl = `<section class="section leaders-only">
    <details class="collapse">
      <summary><div><h3>Fully loaded cost <span class="chip">For leaders and finance</span></h3>
        <p>What this role costs Gorgias per year, with employer taxes and benefits, in USD. Used for headcount planning.</p></div>
        <span class="open-lbl"><span class="closed">Show</span><span class="opened">Hide</span></span></summary>
      <div class="collapse-body">
        ${otable([
          { label: 'Base pay, fully loaded', values: O.map(o => money(o.flBase, 'USD')) },
          { label: 'Variable pay, fully loaded', values: O.map(o => money(o.flVar, 'USD')) },
          { label: 'Total cost per year', values: O.map(o => money(o.flBase + o.flVar, 'USD')), total: true },
        ])}
        <details class="how"><summary>How it's calculated</summary><div class="how-body">
          Pay × <code>${FULLY_LOADED}</code> (2026 budget factor for this location), converted at <code>${r.loc.fx}</code> ${c} per USD, from the weekly rate in the Gorgias warehouse.
        </div></details>
      </div>
    </details>
  </section>`;

  const eq = `<section class="section">
    ${sectionHead('02 · Equity', 'Equity', 'Estimated value of the grant 4 years after your start date, always in USD.')}
    ${otable([
      { label: 'Shares granted', values: O.map(o => num(o.shares)) },
      { label: 'Value after 4 years', sub: 'Projected, before dilution changes', values: O.map(o => money(o.equity4, 'USD')), total: true },
    ])}
    <details class="how"><summary>How it's calculated</summary><div class="how-body">
      Grant size uses the estimated share price at your start date. The 4-year value uses the projected company valuation 4 years later, with the standard yearly dilution.<sup>4</sup>
    </div></details>
  </section>`;

  const fx = r.loc.fx / 0.92;
  const ben = `<section class="section">
    ${sectionHead('03 · Benefits', 'Benefits and perks', `Based on your location and job family, in ${c}. Click a benefit to open its Notion page.`)}
    <div class="benefits">
      ${BENEFITS.map(b => `<a class="benefit" href="#" title="Opens the Notion page">
        <div><div class="b-name">${esc(b.name)}</div><div class="b-note">${esc(b.note)}</div></div>
        <div class="b-foot">${b.value ? `<span class="b-val">${money(b.value * fx, c)}</span>` : '<span class="b-inc">Included</span>'}<span class="b-link">Notion ↗</span></div></a>`).join('')}
    </div>
    <div class="benefit-total"><span>Estimated value of benefits per year</span><b>${money(r.benefitsLocal, c)}</b></div>
  </section>`;

  const total = `<section class="section">
    ${sectionHead('04 · Total', 'Total yearly compensation', `Cash, plus a quarter of the 4-year equity value, plus benefits. All in ${c}.<sup>2</sup>`)}
    ${otable([
      { label: 'Cash', sub: 'Total target cash', values: O.map(o => money(o.ote, c)) },
      { label: 'Equity per year', sub: '4-year value ÷ 4', values: O.map(o => money(o.annEquity, c)) },
      { label: 'Benefits per year', values: O.map(o => money(o.benefits, c)) },
      { label: 'Total per year', values: O.map(o => money(o.total, c)), total: true },
    ])}
  </section>`;

  const chartSec = `<section class="section">
    ${sectionHead('05 · Over time', 'Total compensation over 4 years', `Option ${O[selected].n}, in ${c}. Assumes a 4% raise each year and the standard 1-year equity cliff.<sup>3</sup>`)}
    <div class="panel chart">
      <div class="chart-top"><span class="kicker">Option ${O[selected].n} · ${O[selected].name}</span>
        <div class="legend"><span><i style="background:var(--coral)"></i>Cash</span><span><i style="background:var(--peri-deep)"></i>Equity</span><span><i style="background:var(--amber-deep)"></i>Benefits</span></div></div>
      ${chart(O[selected], c, r.loc.fx)}
    </div>
  </section>`;

  const steps = `<section class="section leaders-only">
    ${sectionHead('06 · Growth', 'Pay steps', 'Each pay step raises total target cash by 3%, compounding. Location stipends stay the same.', '<a class="text-btn" href="#">Pay steps guide ↗</a>')}
    ${otable([
      { label: 'Hire step', values: O.map(o => money(o.ote, c)) },
      { label: 'Pay step 1', sub: '+3%', values: O.map(o => money(o.ote * 1.03, c)) },
      { label: 'Pay step 2', sub: '+3% more', values: O.map(o => money(o.ote * 1.03 * 1.03, c)) },
    ])}
  </section>`;

  return cash + fl + eq + ben + total + chartSec + steps;
}

function chart(o, cur, fx) {
  const W = 880, H = 300, L = 70, B = 36, T = 28;
  const years = [0, 1, 2, 3].map(i => ({
    cash: o.ote * Math.pow(1.04, i),
    equity: o.equity4 * fx * [0, 0.5, 0.25, 0.25][i],
    benefits: o.benefits,
  }));
  const max = Math.ceil(Math.max(...years.map(y => y.cash + y.equity + y.benefits)) / 50000) * 50000;
  const y = v => H - B - (v / max) * (H - B - T);
  const bw = 96, gap = (W - L - 20) / 4;
  const grid = [0, 0.25, 0.5, 0.75, 1].map(f => `<line x1="${L}" x2="${W - 10}" y1="${y(max * f)}" y2="${y(max * f)}" stroke="#F0EBE5"/>
    <text x="${L - 12}" y="${y(max * f) + 4}" text-anchor="end" font-size="12" fill="#8E8985">${money(max * f, cur)}</text>`).join('');
  const bars = years.map((yr, i) => {
    const x = L + gap * i + (gap - bw) / 2;
    const parts = [['cash', '#FB6B4B'], ['equity', '#9FA7F8'], ['benefits', '#F8C97B']];
    let acc = 0;
    const rects = parts.map(([k, col]) => {
      const h = (yr[k] / max) * (H - B - T); const top = y(acc + yr[k]); acc += yr[k];
      return h > 0.5 ? `<rect x="${x}" y="${top}" width="${bw}" height="${h}" fill="${col}"><title>${k}: ${money(yr[k], cur)}</title></rect>` : '';
    }).join('');
    return `${rects}<text x="${x + bw / 2}" y="${y(acc) - 8}" text-anchor="middle" font-size="13" fill="#1B1A19">${money(acc, cur)}</text>
      <text x="${x + bw / 2}" y="${H - 12}" text-anchor="middle" font-size="13" fill="#5F5C59">Year ${i + 1}</text>`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Stacked bars of cash, equity and benefits for years 1 to 4">${grid}${bars}</svg>`;
}

function footnotes() {
  return `<section class="footnotes">
    <div class="kicker">Notes</div>
    <ol>
      <li>After-tax figures are estimates. They use standard single-filer assumptions and published tax rates, not your deductions, credits or dependents. Ask a tax advisor for your own situation. Source: <a href="#">salaryaftertax.com</a>.</li>
      <li>Total compensation is an illustration, not a promise. It relies on assumptions about the company's future valuation, equity dilution and FX rates.</li>
      <li>The 4% yearly raise is for illustration only. Your performance, your role's market and company results all affect real pay.</li>
      <li>Equity figures are estimates, not guarantees. They assume 12.4% dilution per year.</li>
    </ol>
  </section>`;
}

function bindResults() {
  out.querySelectorAll('[data-opt]').forEach(el => el.addEventListener('click', () => { selected = +el.dataset.opt; renderCalc(); }));
  const tax = $('#taxToggle'); tax && tax.addEventListener('change', () => { showTax = tax.checked; renderCalc(); });
  const cand = $('#candidate'); cand && cand.addEventListener('change', () => { document.body.classList.toggle('candidate', cand.checked); });
}

calc.onChange = renderCalc;
renderCalc();

/* ---------- Role comparison ---------- */
function roleCard(prefix, title, badgeColor, chip = '') {
  const f = k => `${prefix}-${k}`;
  return `<div class="panel role-card">
    <div class="role-card-head"><span class="badge" style="background:${badgeColor}">${title.slice(-1)}</span><h3>${title}</h3>${chip}</div>
    <div class="grid2">
      <div class="field"><label for="${f('fn')}">Function</label><select class="select" id="${f('fn')}"></select></div>
      <div class="field"><label for="${f('family')}">Job family</label><select class="select" id="${f('family')}"></select></div>
      <div class="field"><label for="${f('track')}">Track</label><select class="select" id="${f('track')}"></select></div>
      <div class="field"><label for="${f('level')}">Level</label><select class="select" id="${f('level')}"></select></div>
      <div class="field"><label for="${f('country')}">Country</label><select class="select" id="${f('country')}"></select></div>
      <div class="field"><label for="${f('location')}">Location</label><select class="select" id="${f('location')}"></select></div>
      <div class="field full"><label for="${f('opt')}">Pay option</label><select class="select" id="${f('opt')}">${OPTIONS.map((o, i) => `<option value="${i}"${i === 1 ? ' selected' : ''}>Option ${o.n} · ${o.name}</option>`).join('')}</select></div>
    </div></div>`;
}
$('#compare-cards').innerHTML = roleCard('a', 'Role A', 'var(--sel-head)') + roleCard('b', 'Role B', 'var(--peri)');
const ids = p => ({ fn: `${p}-fn`, family: `${p}-family`, track: `${p}-track`, level: `${p}-level`, country: `${p}-country`, location: `${p}-location` });
const roleA = roleForm(ids('a'), { fn: 'Marketing', family: 'Brand Design', track: 'Individual contributor (IC)', level: 'L4 · Senior', country: 'France', location: 'Paris · Hub' });
const roleB = roleForm(ids('b'), { fn: 'Marketing', family: 'Brand Design', track: 'Individual contributor (IC)', level: 'L4 · Senior', country: 'USA', location: 'New York · Hub' });
['a-opt', 'b-opt'].forEach(id => document.getElementById(id).addEventListener('change', renderCompare));

function renderCompare() {
  const done = f => f.fields.every(k => f.state[k]);
  const box = $('#compare-out');
  if (!done(roleA) || !done(roleB)) { box.innerHTML = '<div class="empty-inline">Pick a function, job family, track, level and location for both roles to compare them.</div>'; return; }
  const a = compute(roleA.state), b = compute(roleB.state);
  const oa = a.options[+$('#a-opt').value], ob = b.options[+$('#b-opt').value];
  const usd = (o, r, k) => o[k] / r.loc.fx;
  const row = (label, va, vb) => { const d = vb - va; return `<tr><td>${label}</td><td>${money(va, 'USD')}</td><td>${money(vb, 'USD')}</td><td class="${d >= 0 ? 'pos' : 'neg'}">${d >= 0 ? '+' : '−'}${money(Math.abs(d), 'USD')}</td></tr>`; };
  const name = (f, r) => `${esc(r.level.name)} ${esc(f.state.family)}<small>${esc(f.state.location)}, ${esc(f.state.country)}</small>`;
  box.innerHTML = `<table class="ctable">
    <thead><tr><th>In USD</th><th>Role A · ${name(roleA, a)}</th><th>Role B · ${name(roleB, b)}</th><th>B minus A</th></tr></thead>
    <tbody>
      <tr class="grp"><td colspan="4">Market pay</td></tr>
      ${row('Base salary', usd(oa, a, 'base'), usd(ob, b, 'base'))}
      ${row('Variable target', usd(oa, a, 'variable'), usd(ob, b, 'variable'))}
      ${row('Total target cash', usd(oa, a, 'ote'), usd(ob, b, 'ote'))}
      <tr class="grp"><td colspan="4">Cost to Gorgias</td></tr>
      ${row('Fully loaded cost per year', oa.flBase + oa.flVar, ob.flBase + ob.flVar)}
      ${row('Equity, 4-year value', oa.equity4, ob.equity4)}
    </tbody></table>`;
}
roleA.onChange = roleB.onChange = renderCompare;
renderCompare();

/* ---------- Pay scenarios (layout only) ---------- */
const scenarioCurrent = `<div class="panel role-card">
  <div class="role-card-head"><span class="badge" style="background:var(--sage)">·</span><h3>Current state</h3><span class="chip sage">Actual pay</span></div>
  <div class="grid2">
    <div class="field full"><label for="s-name">Scenario name</label><input class="input" id="s-name" placeholder="Current state"></div>
    <div class="field full"><label for="s-cur">Currency of actual pay</label><select class="select" id="s-cur"><option>Same as location</option><option>USD</option><option>EUR</option></select></div>
    <div class="field"><label for="s-base">Base pay</label><input class="input" id="s-base" placeholder="e.g. 120,000"></div>
    <div class="field"><label for="s-var">Variable target</label><input class="input" id="s-var" placeholder="0"></div>
    <div class="field full"><label>Total target cash</label><div class="ote-auto">Fills in from base and variable</div></div>
  </div>
  <div class="fieldset"><div class="kicker">Their role</div>
    <div class="grid2">
      <div class="field"><label>Function</label><select class="select"><option>Select function…</option></select></div>
      <div class="field"><label>Job family</label><select class="select" disabled><option>Select function first…</option></select></div>
      <div class="field"><label>Level</label><select class="select" disabled><option>Select track first…</option></select></div>
      <div class="field"><label>Location</label><select class="select" disabled><option>Select country first…</option></select></div>
      <div class="field"><label>Pay option</label><select class="select"><option>Option 2</option></select></div>
      <div class="field"><label>Pay step</label><select class="select"><option>Hire step</option></select></div>
    </div></div>
</div>`;
const scenarioRole = (letter, color, optional) => `<div class="panel role-card">
  <div class="role-card-head"><span class="badge" style="background:${color}">${letter}</span><h3>Scenario ${letter}</h3>${optional ? '<span class="chip peri">Optional</span>' : ''}</div>
  <div class="grid2">
    <div class="field"><label>Function</label><select class="select"><option>Select function…</option></select></div>
    <div class="field"><label>Job family</label><select class="select" disabled><option>Select function first…</option></select></div>
    <div class="field"><label>Track</label><select class="select" disabled><option>Select job family first…</option></select></div>
    <div class="field"><label>Level</label><select class="select" disabled><option>Select track first…</option></select></div>
    <div class="field"><label>Country</label><select class="select"><option>Select country…</option></select></div>
    <div class="field"><label>Location</label><select class="select" disabled><option>Select country first…</option></select></div>
    <div class="field"><label>Pay option</label><select class="select"><option>Option 2</option></select></div>
    <div class="field"><label>Pay step</label><select class="select"><option>Hire step</option></select></div>
  </div></div>`;
$('#scenario-cards').innerHTML = scenarioCurrent + scenarioRole('A', 'var(--sel-head)', false) + scenarioRole('B', 'var(--peri)', true);

/* ---------- Reference ---------- */
function refShell(id, title, text, inner) {
  document.getElementById(id).innerHTML = `<div class="tool-intro"><div><div class="kicker"><span class="ast" aria-hidden="true"></span>Reference</div><h2>${title}</h2><p>${text}</p></div></div>${inner}`;
}
const table = (heads, rows, numCols = []) => `<div class="rtable-wrap"><table class="rtable"><thead><tr>${heads.map((h, i) => `<th class="${numCols.includes(i) ? 'num' : ''}">${h}</th>`).join('')}</tr></thead>
  <tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td class="${numCols.includes(i) ? 'num' : ''}${c === '—' ? ' dim' : ''}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

const marketRows = [];
Object.entries(FUNCTIONS).forEach(([fn, fams]) => fams.forEach(fam => Object.values(LEVELS).flat().forEach(l => {
  const gap = (fam.length + l.code.charCodeAt(1)) % 7 === 0;
  marketRows.push([fn, fam, l.code, gap ? '—' : money(BASE_SF[l.code] * (TECH_FAMILIES.includes(fam) ? 1.08 : 1), 'USD')]);
})));
refShell('view-ref-market', 'Market data', 'Market benchmarks by team, job family and level, at the San Francisco reference. Click a row to see every source for that role.',
  `<div class="ref-tools"><input class="input" id="mk-search" placeholder="Search job family or level"><select class="select" id="mk-team"><option value="">All functions</option>${Object.keys(FUNCTIONS).map(f => `<option>${f}</option>`).join('')}</select></div>
   <p class="ref-count" id="mk-count"></p><div id="mk-table"></div>`);
function renderMarket() {
  const q = $('#mk-search').value.toLowerCase(), t = $('#mk-team').value;
  const rows = marketRows.filter(r => (!t || r[0] === t) && (!q || (r[1] + ' ' + r[2]).toLowerCase().includes(q)));
  $('#mk-count').textContent = `${rows.length} of ${marketRows.length} roles`;
  $('#mk-table').innerHTML = table(['Function', 'Job family', 'Level', 'Market composite (USD)'], rows, [3]);
}
$('#mk-search').addEventListener('input', renderMarket); $('#mk-team').addEventListener('change', renderMarket); renderMarket();

const curList = [...new Set(Object.values(LOCATIONS).map(l => l.currency))];
refShell('view-ref-fx', 'FX rates', 'Local currency per 1 USD. The budgeting rate is fixed for the year; the weekly rate comes from the Gorgias warehouse.',
  table(['Currency', 'Budgeting rate', 'Weekly rate', 'As of'], curList.map(c => { const r = Object.values(LOCATIONS).find(l => l.currency === c).fx; return [c, r.toFixed(2), (r * 1.01).toFixed(4), '14 Dec 2026']; }), [1, 2]));

const factorRows = [];
Object.entries(LOCATIONS).forEach(([country, l]) => Object.entries(l.places).forEach(([p, f]) => factorRows.push([country, p, l.currency, f.toFixed(2), (f * 0.95).toFixed(2), country === 'Serbia' ? money(3600, 'EUR') : '—'])));
refShell('view-ref-factors', 'Factors and premiums', 'Location factors applied to the San Francisco reference, by role type, with local stipends.',
  table(['Country', 'Location', 'Currency', 'Tech factor', 'Non-tech factor', 'Lunch stipend'], factorRows, [3, 4, 5]));

refShell('view-ref-levels', 'Levels', 'What each level means at Gorgias.',
  table(['Track', 'Level', 'Title', 'What it means'], Object.entries(LEVELS).flatMap(([t, ls]) => ls.map(l => [t, l.code, l.name, l.desc]))));

refShell('view-ref-equity', 'Equity multipliers', 'Equity grant as a share of base pay, by function and level.',
  table(['Function', ...Object.keys(EQUITY_PCT)], Object.keys(FUNCTIONS).map((f, i) => [f, ...Object.values(EQUITY_PCT).map(v => (v * (0.8 + i * 0.05)).toFixed(2))]), [1, 2, 3, 4, 5, 6, 7]));

refShell('view-ref-resources', 'Resources', 'Guides and policies behind the numbers.',
  `<div class="resources">${[
    ['Pay steps program guide', 'How and when pay steps happen'], ['Equity explained', 'Options, vesting and the 1-year cliff'],
    ['Benefits by country', 'Every benefit, with its Notion page'], ['Levels framework', 'Expectations for each level'],
    ['Compensation philosophy', 'How we benchmark and review pay'], ['Ask Total Rewards', 'Questions about your own pay'],
  ].map(([t, d]) => `<a href="#"><b>${t} ↗</b><span>${d}</span></a>`).join('')}</div>`);
