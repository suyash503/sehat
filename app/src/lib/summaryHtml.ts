// Builds the doctor summary page as plain HTML. No React Native imports here,
// so it can be unit-tested with plain Node.
import { niceDate } from './format';
import { FOOD_TEXT, timesText } from './labels';
import type { Summary } from './summary';

// Anything the user typed is escaped before it goes into HTML, so a name like
// "<b>" shows as text instead of breaking the page.
export function esc(s: string | number | null | undefined) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

function list<T>(items: T[], render: (x: T) => string, empty: string) {
  return items.length ? `<ul>${items.map((x) => `<li>${render(x)}</li>`).join('')}</ul>` : `<p class="none">${empty}</p>`;
}

export function summaryHtml(s: Summary) {
  const p = s.profile;
  const age = p?.birth_year ? `${new Date().getFullYear() - p.birth_year} years` : '';
  const medRows = s.medicines
    .map(
      (m) => `<tr><td><b>${esc(m.name)}</b></td><td class="mono">${esc(m.dose)}</td><td>${esc(timesText(m))}, ${esc(FOOD_TEXT[m.food])}</td><td class="mono">${esc(niceDate(m.start_date))}</td></tr>`,
    )
    .join('');

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Health summary${p?.name ? ' - ' + esc(p.name) : ''}</title>
<style>
  body { font-family: -apple-system, 'Segoe UI', Roboto, Arial, sans-serif; color: #0c1c16; margin: 28px; font-size: 13px; line-height: 1.45; }
  h1 { font-size: 22px; margin: 0 0 2px; } h2 { font-size: 15px; margin: 20px 0 6px; border-bottom: 1.5px solid #007948; padding-bottom: 3px; }
  .meta { color: #54655d; margin: 0 0 4px; } .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 24px; }
  table { width: 100%; border-collapse: collapse; } td, th { text-align: left; padding: 5px 6px; border-bottom: 1px solid #cbd6c9; vertical-align: top; }
  th { font-weight: 600; color: #26342f; } .mono { font-family: 'Courier New', monospace; } ul { margin: 0; padding-left: 18px; }
  .none { color: #54655d; margin: 0; } .alert { background: #ffdeda; padding: 6px 8px; border-radius: 6px; }
  footer { margin-top: 24px; color: #54655d; font-size: 11px; }
</style></head><body>
<h1>${esc(p?.name || 'Health summary')}</h1>
<p class="meta">Prepared ${esc(niceDate(s.today))}${age ? ` · ${age}` : ''}${p?.blood_group ? ` · Blood group ${esc(p.blood_group)}` : ''}</p>
<div class="grid">
  <p class="${p?.allergies ? 'alert' : ''}"><b>Allergies:</b> ${esc(p?.allergies || 'Not recorded')}</p>
  <p><b>Emergency contact:</b> ${esc(p?.emergency_contact || 'Not recorded')}</p>
</div>
<p><b>Long-term conditions:</b> ${esc(p?.conditions || 'Not recorded')}</p>

<h2>Current medicines</h2>
${s.medicines.length ? `<table><tr><th>Medicine</th><th>Dose</th><th>When</th><th>Since</th></tr>${medRows}</table>` : '<p class="none">None recorded.</p>'}

<h2>Diagnoses</h2>
${list(s.diagnoses, (r) => `${esc(r.title)} <span class="meta">(${esc(niceDate(r.date))})</span>${r.details ? ` – ${esc(r.details)}` : ''}`, 'None recorded.')}

<h2>Recent readings</h2>
${list(s.readings, (r) => `${esc(r.title)}: <b class="mono">${esc(r.value)}</b> <span class="meta">(${esc(niceDate(r.date))})</span>`, 'None recorded.')}

<h2>Recent tests</h2>
${list(s.tests, (r) => `${esc(r.title)}${r.value ? `: <b class="mono">${esc(r.value)}</b>` : ''} <span class="meta">(${esc(niceDate(r.date))})</span>`, 'None recorded.')}

<h2>Recent doctor visits</h2>
${list(s.visits, (r) => `${esc(niceDate(r.date))}: ${esc(r.title)}${r.details ? ` – ${esc(r.details)}` : ''}`, 'None recorded.')}

<footer>Written by the family in the Sehat app. Please confirm doses with the prescribing doctor.</footer>
</body></html>`;
}

