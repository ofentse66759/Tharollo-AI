/* File: lib/csv.ts | Exports tabular data to CSV. */
export function parseCsv(source: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = '', quoted = false;
  const end = () => { row.push(cell); if (row.some(Boolean)) rows.push(row); row = []; cell = ''; };
  const text = source.replace(/^\uFEFF/, '');
  for (let i=0;i<text.length;i++) {
    const ch=text[i];
    if (ch === '"' && quoted && text[i+1] === '"') { cell += '"'; i++; }
    else if (ch === '"') quoted=!quoted;
    else if (ch === ',' && !quoted) { row.push(cell); cell=''; }
    else if ((ch === '\n' || ch === '\r') && !quoted) { if(ch==='\r'&&text[i+1]==='\n')i++; end(); }
    else cell+=ch;
  }
  if (quoted) throw Error('A quoted field was not closed.');
  if (cell || row.length) end();
  return rows;
}
export function exportCsv(name: string, rows: string[][]) {
  const contents = rows.map(row => row.map(cell => '"' + (/^[=+\-@\t\r]/.test(cell) ? "'" : '') + cell.replaceAll('"','""') + '"').join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([contents], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url; link.download = name + '.csv'; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
