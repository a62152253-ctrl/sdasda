/** Display-only operations. Never modify or execute the underlying workspace object. */
export const normalizeArtifactSearch = (value: string): string => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/ł/g, 'l').trim();
export function matchesArtifactSearch(value: string, query: string): boolean {
  const text = normalizeArtifactSearch(value);
  return normalizeArtifactSearch(query).split(/\s+/).every(word => text.includes(word));
}
export function artifactPage<T>(items: readonly T[], requested: number, pageSize = 25) {
  const size = Number.isFinite(pageSize) ? Math.max(1, Math.floor(pageSize)) : 25;
  const pages = Math.max(1, Math.ceil(items.length / size));
  const page = Math.max(0, Math.min(pages - 1, Number.isFinite(requested) ? Math.floor(requested) : 0));
  return { page, pages, total: items.length, items: items.slice(page * size, (page + 1) * size) };
}
export function makeArtifactAiDraft(kind: string, title: string, objectId: string, filePath?: string) {
  return `Zaktualizuj istniejący dokument na Canvasie (nie twórz duplikatu). Typ: ${kind}; ID: ${objectId}; nazwa: ${JSON.stringify(title)}${filePath ? `; plik: ${JSON.stringify(filePath)}` : ''}. Po zmianie odśwież jego kartę i wyjaśnienie.\n\nCo zmienić: `;
}

/** Viewport culling uses the rotated screen AABB and generous overscan to avoid flicker. */
export function artifactInViewport(box: {x:number;y:number;width:number;height:number}, camera: {zoom:number;scrollX:number;scrollY:number}, viewport: {width:number;height:number}, margin=180): boolean {
  if(![box.x,box.y,box.width,box.height,camera.zoom,camera.scrollX,camera.scrollY,viewport.width,viewport.height].every(Number.isFinite)||camera.zoom<=0)return false;
  const x=box.x*camera.zoom+camera.scrollX,y=box.y*camera.zoom+camera.scrollY;
  return x+box.width*camera.zoom>=-margin&&y+box.height*camera.zoom>=-margin&&x<=viewport.width+margin&&y<=viewport.height+margin;
}
export function artifactCsv(headers: readonly string[], rows: readonly (readonly string[])[]): string {
  // Spreadsheet formula injection is avoided even when cells come from model or imported data.
  const cell=(value:string)=>{const safe=/^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(value)?"'"+value:value;return `"${safe.replace(/"/g,'""')}"`;};
  return [headers,...rows].map(row=>row.map(cell).join(',')).join('\r\n');
}
