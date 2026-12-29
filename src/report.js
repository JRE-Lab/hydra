const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const MARK = { confirmed: "✕", "not confirmed": "–", "could not test": "?" };
const NAMES = { reentrancy: "Reentrancy", "missing-access-check": "Missing access check", "tx-origin": "Wrong identity check" };

export function page(results) {
  const all = results.flatMap((r) => r.findings.map((f) => ({ ...f, contract: r.contract })));
  const order = Object.keys(MARK);
  const count = (s) => all.filter((f) => f.status === s).length;
  const rows = [...all].sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status)).map((f) =>
    `<tr><td><span class="s ${f.status.replace(/ /g, "-")}">${MARK[f.status]} ${f.status}</span></td><td><b>${esc(f.contract)}</b><br><code>${esc(f.function)}</code>, line ${f.line}</td><td><b>${NAMES[f.rule]}</b><br>${esc(f.why)}</td><td>${esc(f.proof)}</td></tr>`).join("");
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>HYDRA report</title><style>
:root{color-scheme:light dark;--bg:light-dark(#fff,#15181d);--ink:light-dark(#1b1f24,#eceff3);--soft:light-dark(#5d6670,#9da7b3);--line:light-dark(#dfe3e8,#30363f);--bad:light-dark(#b3261e,#ff8a80);--hm:light-dark(#8a5300,#f0b95b)}
body{font:16px/1.5 system-ui,sans-serif;background:var(--bg);color:var(--ink);max-width:1080px;margin:0 auto;padding:32px}h1{margin:0;font-size:26px}p{color:var(--soft);margin:4px 0 22px}
.n{display:flex;gap:44px;margin:0 0 22px}.n div{color:var(--soft)}.n b{display:block;font-size:34px;line-height:1.1;color:var(--ink)}
table{border-collapse:collapse;width:100%}th,td{text-align:left;vertical-align:top;padding:12px 16px 12px 0;border-top:1px solid var(--line)}th{color:var(--soft);font-weight:500;border:0}
code{white-space:nowrap}.s{font-weight:600;white-space:nowrap}.confirmed{color:var(--bad)}.not-confirmed{color:var(--soft)}.could-not-test{color:var(--hm)}</style>
<h1>HYDRA report</h1><p>Each suspected bug was tried on a private, in-memory blockchain. "Not confirmed" does not mean safe.</p>
<div class="n"><div><b>${all.length}</b>suspected</div><div><b>${count("confirmed")}</b>confirmed</div><div><b>${count("not confirmed")}</b>not confirmed</div><div><b>${count("could not test")}</b>could not test</div></div>
<table><tr><th>Result</th><th>Where</th><th>Suspected bug</th><th>What happened when it was tried</th></tr>${rows}</table></html>
`;
}
