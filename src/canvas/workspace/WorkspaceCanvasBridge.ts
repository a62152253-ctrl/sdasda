import type { BaseElement } from '../core/types';
import { bumpElementVersion } from '../elements/BaseElement';
import { createElement } from '../elements/ElementFactory';
// Keep previews independent of the executable-widget sanitizer; all user text is escaped here.
const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
import type {
  DatabaseDocumentData,
  IdeProjectData,
  KeepDocumentData,
  NoteDocumentData,
  ProjectDocumentData,
  WorkspaceObject,
  WorkspaceObjectKind,
} from '../../core/objects/WorkspaceObjects';
import { formatCellDisplay, resolveEffectiveCellValue } from '../../modules/database/records/databaseEngine';

export interface WorkspaceLinkMetadata {
  objectId: string;
  kind: WorkspaceObjectKind;
  title: string;
  filePath?: string;
  projectId?: string | null;
  lastSyncedVersion?: number;
}

export function buildWorkspaceUri(
  kind: WorkspaceObjectKind,
  objectId: string,
  filePath?: string,
): string {
  const base = `workspace://${kind}/${encodeURIComponent(objectId)}`;
  if (filePath) {
    return `${base}?file=${encodeURIComponent(filePath)}`;
  }
  return base;
}

export function parseWorkspaceUri(
  rawHref: string | null | undefined,
): { kind: WorkspaceObjectKind; objectId: string; filePath?: string } | null {
  if (!rawHref || typeof rawHref !== 'string') return null;
  const trimmed = rawHref.trim();
  if (!trimmed.startsWith('workspace://')) return null;

  const withoutProto = trimmed.slice('workspace://'.length);
  const [pathPart, queryPart] = withoutProto.split('?');
  const parts = pathPart.split('/');
  if (parts.length !== 2) return null;
  const [rawKind, rawId] = parts;
  if (!rawKind || !rawId) return null;

  const allowed: WorkspaceObjectKind[] = ['project', 'note', 'database', 'canvas', 'ide', 'keep'];
  if (!allowed.includes(rawKind as WorkspaceObjectKind)) return null;

  let filePath: string | undefined;
  if (queryPart) {
    const params = new URLSearchParams(queryPart);
    const fp = params.get('file');
    if (fp) filePath = fp;
  }

  try {
    return { kind: rawKind as WorkspaceObjectKind, objectId: decodeURIComponent(rawId), filePath };
  } catch { return null; }
}

export function getElementWorkspaceLink(el: BaseElement | null | undefined): WorkspaceLinkMetadata | null {
  if (!el) return null;
  const custom = (el.customData as { workspaceLink?: WorkspaceLinkMetadata } | undefined)?.workspaceLink;
  if (custom && typeof custom.objectId==='string' && custom.objectId && ['project','note','database','canvas','ide','keep'].includes(custom.kind)) {
    return {...custom,title:typeof custom.title==='string'?custom.title:el.name||el.text||custom.objectId};
  }
  const fromUri = parseWorkspaceUri(el.link);
  if (fromUri) {
    return {
      objectId: fromUri.objectId,
      kind: fromUri.kind,
      title: el.name || el.text || fromUri.objectId,
      filePath: fromUri.filePath,
    };
  }
  return null;
}

function renderObjectPreviewWidget(
  obj: WorkspaceObject,
  filePath?: string,
): { html: string; css: string; width: number; height: number; summaryText: string } {
  const safeTitle = escapeHtml(obj.title);

  if (obj.kind === 'database') {
    const db = obj.data as DatabaseDocumentData;
    const props = (db?.properties ?? []).slice(0, 4);
    const records = (db?.records ?? []).slice(0, 5);
    const headersHtml = props.map((p) => `<th>${escapeHtml(p.name)}</th>`).join('');
    const rowsHtml = records
      .map(
        (rec) =>
          `<tr>${props
            .map(
              (p) =>
                `<td>${escapeHtml(
                  formatCellDisplay(p, resolveEffectiveCellValue(p, rec, db.properties)) || '—',
                )}</td>`,
            )
            .join('')}</tr>`,
      )
      .join('');

    return {
      width: 460,
      height: 250,
      summaryText: `🗄 Database: ${obj.title} (${db?.records?.length ?? 0} rekordów)`,
      html: `<div class="ws-card ws-db">
  <div class="ws-head">
    <span class="ws-badge ws-badge-db">🗄 DATABASE</span>
    <span class="ws-meta">${db?.records?.length ?? 0} rekordów · ${db?.properties?.length ?? 0} pól</span>
  </div>
  <div class="ws-title">${safeTitle}</div>
  <table class="ws-table">
    <thead><tr>${headersHtml}</tr></thead>
    <tbody>${rowsHtml || '<tr><td colspan="4">Brak rekordów</td></tr>'}</tbody>
  </table>
</div>`,
      css: `.ws-card{width:100%;height:100%;box-sizing:border-box;padding:12px;font-family:Inter,system-ui,sans-serif;background:#0f172a;color:#f8fafc;border-radius:12px;border:1.5px solid #10b981;overflow:hidden;display:flex;flex-direction:column;gap:8px;}
.ws-head{display:flex;justify-content:space-between;align-items:center;font-size:10px;}
.ws-badge{padding:2px 7px;border-radius:999px;font-weight:700;letter-spacing:.04em;}
.ws-badge-db{background:rgba(16,185,129,.2);color:#6ee7b7;}
.ws-meta{color:#94a3b8;}
.ws-title{font-size:14px;font-weight:700;color:#fff;}
.ws-table{width:100%;border-collapse:collapse;font-size:11px;}
.ws-table th{text-align:left;color:#6ee7b7;border-bottom:1px solid rgba(255,255,255,.14);padding:4px 6px;font-weight:600;}
.ws-table td{padding:4px 6px;border-bottom:1px solid rgba(255,255,255,.06);color:#cbd5e1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:110px;}`,
    };
  }

  if (obj.kind === 'ide') {
    const ide = obj.data as IdeProjectData;
    const targetPath = filePath || ide?.activeFilePath || Object.keys(ide?.files ?? {})[0] || 'src/App.tsx';
    const file = ide?.files?.[targetPath];
    const snippet = file ? file.content.split('\n').slice(0, 12).map((line, i) => `${String(i + 1).padStart(3)}  ${line}`).join('\n') : 'Plik nie istnieje — otwórz projekt IDE.';
    const lineCount = (file?.content ?? '').split('\n').length;

    return {
      width: 480,
      height: 300,
      summaryText: `💻 ${targetPath} (${obj.title})`,
      html: `<div class="ws-card ws-code">
  <div class="ws-head">
    <span class="ws-badge ws-badge-code">💻 CODE FILE</span>
    <span class="ws-meta">${escapeHtml(targetPath)} · ${lineCount} linii</span>
  </div>
  <div class="ws-title">${safeTitle}</div>
  <pre class="ws-pre">${escapeHtml(snippet)}</pre><div class="ws-meta">${file ? `Podgląd ${Math.min(lineCount, 12)} / ${lineCount} linii · ` : ''}Otwórz IDE ↗</div>
</div>`,
      css: `.ws-card{width:100%;height:100%;box-sizing:border-box;padding:12px;font-family:Inter,system-ui,sans-serif;background:#090b14;color:#f8fafc;border-radius:12px;border:1.5px solid #a855f7;overflow:hidden;display:flex;flex-direction:column;gap:7px;}
.ws-head{display:flex;justify-content:space-between;align-items:center;font-size:10px;}
.ws-badge-code{background:rgba(168,85,247,.22);color:#e9d5ff;padding:2px 7px;border-radius:999px;font-weight:700;}
.ws-meta{color:#c084fc;font-family:monospace;}
.ws-title{font-size:13px;font-weight:700;}
.ws-pre{margin:0;flex:1;background:#03050a;border:1px solid rgba(255,255,255,.1);border-radius:8px;padding:8px;font-family:monospace;font-size:10.5px;line-height:1.45;color:#86efac;overflow:hidden;white-space:pre;}`,
    };
  }

  if (obj.kind === 'note') {
    const note = obj.data as NoteDocumentData;
    const blocks = (note?.blocks ?? []).slice(0, 5);
    const itemsHtml = blocks
      .map((b) => { const items = Array.isArray(b.data?.items) ? b.data.items : []; const checklist = items.slice(0, 3).map((item) => { const entry = item as { text?: string; done?: boolean }; return `<div>${entry.done ? '✓' : '○'} ${escapeHtml(String(entry.text ?? ''))}</div>`; }).join(''); return `<div class="ws-line"><strong>${escapeHtml(b.type.startsWith('heading') ? '' : b.type === 'code' ? 'Kod · ' : '')}${escapeHtml(b.content.slice(0, 160))}</strong>${checklist}</div>`; })
      .join('');

    return {
      width: 390,
      height: 300,
      summaryText: `📝 Notatka: ${obj.title}`,
      html: `<div class="ws-card ws-note">
  <div class="ws-head">
    <span class="ws-badge ws-badge-note">📝 NOTE</span>
    <span class="ws-meta">${note?.blocks?.length ?? 0} bloków · v${obj.version}</span>
  </div>
  <div class="ws-title">${safeTitle}</div>
  <div class="ws-body">${itemsHtml || '<div class="ws-line">Pusta notatka</div>'}</div>
</div>`,
      css: `.ws-card{width:100%;height:100%;box-sizing:border-box;padding:14px;font-family:Inter,system-ui,sans-serif;background:linear-gradient(155deg,rgba(245,158,11,.16) 0%,rgba(20,18,34,.96) 55%);color:#f8fafc;border-radius:14px;border:1.5px solid rgba(245,158,11,.7);overflow:hidden;display:flex;flex-direction:column;gap:8px;}
.ws-head{display:flex;justify-content:space-between;align-items:center;font-size:10px;}
.ws-badge-note{background:rgba(245,158,11,.24);color:#fde68a;padding:2px 8px;border-radius:999px;font-weight:700;letter-spacing:.03em;}
.ws-meta{color:#cbd5e1;font-weight:600;}
.ws-title{font-size:14px;font-weight:800;color:#fff;letter-spacing:-.01em;}
.ws-body{display:flex;flex-direction:column;gap:5px;font-size:11px;color:#e2e8f0;overflow:hidden;}
.ws-line{white-space:pre-wrap;overflow-wrap:anywhere;overflow:hidden;background:rgba(255,255,255,.04);padding:3px 6px;border-radius:6px;}`,
    };
  }

  if (obj.kind === 'keep') {
    const keep = obj.data as KeepDocumentData;
    const items = (keep?.items ?? []).filter((i) => !i.archived).sort((a,b) => Number(b.pinned) - Number(a.pinned)).slice(0, 4);
    return {
      width: 390,
      height: 320,
      summaryText: `📌 Keep: ${obj.title}`,
      html: `<div class="ws-card ws-keep">
  <div class="ws-head">
    <span class="ws-badge ws-badge-keep">📌 KEEP</span>
    <span class="ws-meta">${(keep?.items ?? []).filter(i => !i.archived).length} aktywnych</span>
  </div>
  <div class="ws-title">${safeTitle}</div>
  <div class="ws-body">${items.map((i) => `<div class="ws-line">${i.pinned ? '★ ' : '• '}${escapeHtml([i.title, i.body.slice(0, 100)].filter(Boolean).join(' — '))}${(i.checklist ?? []).slice(0, 3).map(c => `<div>${c.done ? '✓' : '○'} ${escapeHtml(c.text)}</div>`).join('')}${i.url ? `<div>${escapeHtml(i.url.slice(0, 100))}</div>` : ''}</div>`).join('')}</div>
</div>`,
      css: `.ws-card{width:100%;height:100%;box-sizing:border-box;padding:14px;font-family:Inter,system-ui,sans-serif;background:linear-gradient(155deg,rgba(244,63,94,.18) 0%,rgba(22,16,28,.96) 58%);color:#f8fafc;border-radius:14px;border:1.5px solid rgba(244,63,94,.7);overflow:hidden;display:flex;flex-direction:column;gap:8px;}
.ws-head{display:flex;justify-content:space-between;align-items:center;font-size:10px;}
.ws-badge-keep{background:rgba(244,63,94,.24);color:#fda4af;padding:2px 8px;border-radius:999px;font-weight:700;letter-spacing:.03em;}
.ws-meta{color:#cbd5e1;font-weight:600;}
.ws-title{font-size:14px;font-weight:800;color:#fff;}
.ws-body{display:flex;flex-direction:column;gap:5px;font-size:11px;color:#ffe4e6;}
.ws-line{white-space:pre-wrap;overflow-wrap:anywhere;overflow:hidden;background:rgba(255,255,255,.04);padding:3px 6px;border-radius:6px;}`,
    };
  }

  const proj = obj.data as ProjectDocumentData;
  return {
    width: 520,
    height: 360,
    summaryText: proj?.goal
      ? `🗂 Projekt: ${obj.title}\n${proj.goal.slice(0, 80)}`
      : `🗂 Projekt: ${obj.title}`,
    html: `<div class="project-artifact"><small>PROJECT · ${escapeHtml(proj?.status ?? '')} · ${(proj?.checklist ?? []).filter(i => i.done).length}/${(proj?.checklist ?? []).length} zadań · ${proj?.attachedPlanIds?.length ?? 0} załączników</small><h2>${safeTitle}</h2><p>${escapeHtml(proj?.goal ?? '')}</p><div>${(proj?.checklist ?? []).slice(0, 6).map(item => `<div class="milestone">${item.done ? '✓' : '○'} ${escapeHtml(item.text)}</div>`).join('')}</div><small>Otwórz projekt ↗</small></div>`,
    css: '.project-artifact{box-sizing:border-box;width:100%;height:100%;padding:20px;background:#1a1631;color:#e2e8f0;border:1px solid #8b5cf6;border-radius:12px;font:14px/1.5 system-ui;overflow:hidden}.project-artifact h2{color:white;font-size:20px;margin:6px 0}.project-artifact p{white-space:pre-wrap;overflow-wrap:anywhere;max-height:80px;overflow:hidden}.project-artifact small{color:#c4b5fd;font-size:11px}.milestone{padding:4px 0;border-bottom:1px solid #ffffff20;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  };
}

/**
 * Builds a linked Canvas element representing a Workspace Note, Database, Real IDE File, Keep, or Project.
 */
export function buildWorkspaceLinkElement(
  obj: WorkspaceObject,
  options: { x: number; y: number; filePath?: string; frameId?: string | null },
): BaseElement {
  const targetFilePath =
    obj.kind === 'ide'
      ? options.filePath ||
        (obj.data as IdeProjectData)?.activeFilePath ||
        Object.keys((obj.data as IdeProjectData)?.files ?? {})[0] ||
        'src/App.tsx'
      : undefined;

  const linkUri = buildWorkspaceUri(obj.kind, obj.id, targetFilePath);
  const wsMeta: WorkspaceLinkMetadata = {
    objectId: obj.id,
    kind: obj.kind,
    title: obj.title,
    filePath: targetFilePath,
    projectId: obj.projectId,
    lastSyncedVersion: obj.version,
  };

  if (obj.kind === 'project') {
    const proj = obj.data as ProjectDocumentData;
    return createElement({
      type: 'frame',
      x: options.x,
      y: options.y,
      width: 520,
      height: 360,
      name: `🗂 ${obj.title}`,
      text: `🗂 ${obj.title}${proj?.goal ? ` — ${proj.goal.slice(0, 60)}` : ''}`,
      strokeColor: '#8b5cf6',
      backgroundColor: 'rgba(139, 92, 246, 0.05)',
      link: linkUri,
      customData: {
        workspaceLink: wsMeta,
      },
    });
  }

  const rendered = renderObjectPreviewWidget(obj, targetFilePath);
  return createElement({
    type: 'rectangle',
    x: options.x,
    y: options.y,
    width: rendered.width,
    height: rendered.height,
    strokeColor: obj.kind === 'database' ? '#10b981' : obj.kind === 'ide' ? '#a855f7' : '#f59e0b',
    backgroundColor: '#0f172a',
    cornerRadius: 12,
    roundness: true,
    frameId: options.frameId ?? null,
    text: rendered.summaryText,
    link: linkUri,
    customData: {
      workspaceLink: wsMeta,
      frontendCode: {
        enabled: true,
        html: rendered.html,
        css: rendered.css,
      },
    },
  });
}

/**
 * Refreshes an existing Canvas element's live preview and metadata from a fresh WorkspaceObject.
 */
export function refreshWorkspaceElementFromObject(
  el: BaseElement,
  obj: WorkspaceObject,
): BaseElement {
  const existingLink = getElementWorkspaceLink(el);
  const filePath = existingLink?.filePath;
  const linkUri = buildWorkspaceUri(obj.kind, obj.id, filePath);
  const wsMeta: WorkspaceLinkMetadata = {
    objectId: obj.id,
    kind: obj.kind,
    title: obj.title,
    filePath,
    projectId: obj.projectId,
    lastSyncedVersion: obj.version,
  };

  if (obj.kind === 'project') {
    const proj = obj.data as ProjectDocumentData;
    return bumpElementVersion({
      ...el,
      name: `🗂 ${obj.title}`,
      text: `🗂 ${obj.title}${proj?.goal ? ` — ${proj.goal.slice(0, 60)}` : ''}`,
      link: linkUri,
      customData: {
        ...(el.customData ?? {}),
        workspaceLink: wsMeta,
        ...(el.customData?.frontendCode ? { frontendCode: { enabled: true, html: renderObjectPreviewWidget(obj).html, css: renderObjectPreviewWidget(obj).css } } : {}),
      },
    });
  }

  const rendered = renderObjectPreviewWidget(obj, filePath);
  return bumpElementVersion({
    ...el,
    text: rendered.summaryText,
    link: linkUri,
    customData: {
      ...(el.customData ?? {}),
      workspaceLink: wsMeta,
      frontendCode: {
        enabled: true,
        html: rendered.html,
        css: rendered.css,
      },
    },
  });
}

/**
 * Places a new Note (either a linked Workspace Note or a sticky note) cleanly inside/under a Project element,
 * expanding the Project frame if needed.
 */
export function buildProjectChildElements(options: {
  projectElement: BaseElement;
  allElements: BaseElement[];
  kind: 'note' | 'text';
  text: string;
  linkedNoteObj?: WorkspaceObject;
}): { updatedProject?: BaseElement; createdElement: BaseElement } {
  const { projectElement, allElements, kind, text, linkedNoteObj } = options;
  const projectMeta = getElementWorkspaceLink(projectElement);

  const existingChildren = allElements.filter(
    (e) =>
      !e.isDeleted &&
      e.id !== projectElement.id &&
      (e.frameId === projectElement.id ||
        (e.customData as { parentProjectElementId?: string } | undefined)?.parentProjectElementId ===
          projectElement.id),
  );

  const col = existingChildren.length % 2;
  const row = Math.floor(existingChildren.length / 2);
  const childW = kind === 'text' ? 220 : 230;
  const childH = kind === 'text' ? 56 : 140;
  const x = projectElement.x + 20 + col * (childW + 18);
  const y = projectElement.y + 48 + row * (childH + 18);

  const childEl = linkedNoteObj
    ? buildWorkspaceLinkElement(linkedNoteObj, {
        x,
        y,
        frameId: projectElement.type === 'frame' ? projectElement.id : null,
      })
    : createElement({
        type: kind === 'text' ? 'text' : 'note',
        x,
        y,
        width: childW,
        height: childH,
        frameId: projectElement.type === 'frame' ? projectElement.id : null,
        backgroundColor: kind === 'text' ? 'transparent' : '#fef08a',
        strokeColor: kind === 'text' ? '#e2e8f0' : '#ca8a04',
        text: text.trim() || (kind === 'text' ? 'Nowy opis projektu' : '💡 POMYSŁ: Nowa notatka projektu'),
        customData: {
          parentProjectElementId: projectElement.id,
          parentProjectObjectId: projectMeta?.objectId ?? null,
        },
      });

  if (!childEl.customData) childEl.customData = {};
  (childEl.customData as Record<string, unknown>).parentProjectElementId = projectElement.id;
  if (projectMeta?.objectId) {
    (childEl.customData as Record<string, unknown>).parentProjectObjectId = projectMeta.objectId;
  }

  let updatedProject: BaseElement | undefined;
  if (projectElement.type === 'frame') {
    const neededW = Math.max(projectElement.width, x + childEl.width + 24 - projectElement.x);
    const neededH = Math.max(projectElement.height, y + childEl.height + 24 - projectElement.y);
    if (neededW > projectElement.width || neededH > projectElement.height) {
      updatedProject = bumpElementVersion({
        ...projectElement,
        width: neededW,
        height: neededH,
      });
    }
  }

  return { updatedProject, createdElement: childEl };
}

/** Durable artifact + adjacent explanation. The explanation is inert text, never executable code. */
export function describeWorkspaceArtifact(obj: WorkspaceObject, filePath?: string): string {
  switch (obj.kind) {
    case 'ide': {
      const data = obj.data as IdeProjectData;
      const path = filePath || data.activeFilePath;
      const file = data.files?.[path];
      return `${path} — ${file?.language ?? 'kod'}, ${(file?.content ?? '').split('\n').length} linii. Rozwiń kartę po lewej, aby przeczytać pełny plik na Canvasie. Kod nie został automatycznie uruchomiony ani przetestowany.`;
    }
    case 'note': { const b = (obj.data as NoteDocumentData).blocks ?? []; return `Dokument zawiera ${b.length} bloków.\n${b.filter(x => x.type !== 'heading1').slice(0, 3).map(x => x.content.slice(0, 180)).join('\n')}\nRozwiń kartę na Canvasie, aby przeczytać treść i listy zadań.`; }
    case 'keep': { const items = (obj.data as KeepDocumentData).items ?? []; return `Tablica zawiera ${items.length} kart.\n${items.filter(i => !i.archived).slice(0, 4).map(i => `• ${i.title}: ${i.body.slice(0, 110)}`).join('\n')}\nRozwiń kartę, aby zobaczyć wpisy.`; }
    case 'database': { const d = obj.data as DatabaseDocumentData; return `Baza zawiera ${d.properties?.length ?? 0} pól oraz ${d.records?.length ?? 0} rekordów. Rozwiń kartę, aby zobaczyć dane.`; }
    case 'project': { const d = obj.data as ProjectDocumentData; return `Cel: ${d.goal || obj.title}\nKamienie milowe: ${(d.checklist ?? []).map(i => i.text).join(' • ') || 'Brak'}. Rozwiń kartę, aby zobaczyć zadania i załączniki.`; }
    default: return `Otwórz powiązany dokument: ${obj.title}.`;
  }
}
export function buildWorkspaceExplanationElement(anchor: BaseElement, obj: WorkspaceObject, explanation?: string): BaseElement {
  const body = (explanation?.trim() || describeWorkspaceArtifact(obj, getElementWorkspaceLink(anchor)?.filePath)).slice(0, 1800);
  const height = Math.max(anchor.height, 120 + body.split('\n').reduce((n, line) => n + Math.max(1, Math.ceil(line.length / 43)), 0) * 22);
  return createElement({ type: 'rectangle', x: anchor.x + anchor.width + 32, y: anchor.y,
    width: 400, height, strokeColor: '#64748b', backgroundColor: '#172033', cornerRadius: 12, roundness: true,
    text: `Jak to działa\n${body}`, customData: { workspaceExplanationFor: anchor.id, workspaceExplanationVersion: obj.version, workspaceExplanationSource: explanation?.trim() ? 'ai' : 'summary', workspaceExplanationBody: body,
      frontendCode: { enabled: true, html: `<div class="artifact-explain"><small>WORKSPACE / WYJAŚNIENIE</small><h3>Jak to działa</h3><div>${escapeHtml(body)}</div></div>`,
      css: '.artifact-explain{box-sizing:border-box;width:100%;height:100%;padding:20px;background:#172033;color:#e2e8f0;font:14px/1.5 system-ui;border:1px solid #64748b;border-radius:12px;overflow:hidden}.artifact-explain small{font-size:10px;letter-spacing:1px;color:#a5b4fc}.artifact-explain h3{margin:8px 0;font-size:19px;color:white}.artifact-explain div{white-space:pre-wrap;overflow-wrap:anywhere}' } } });
}
export function buildWorkspaceArtifactPair(obj: WorkspaceObject, options: { x: number; y: number; filePath?: string; explanation?: string }): [BaseElement, BaseElement] {
  const anchor = buildWorkspaceLinkElement(obj, options);
  // Initial presentation is a compact reference, full data is fetched on demand.
  anchor.width = 300; anchor.height = 112;
  if (obj.kind === 'project') { const view = renderObjectPreviewWidget(obj); anchor.type='rectangle'; anchor.roundness=true; anchor.cornerRadius=12; anchor.customData = { ...anchor.customData, frontendCode: { enabled: true, html: view.html, css: view.css } }; }
  return [anchor, buildWorkspaceExplanationElement(anchor, obj, options.explanation)];
}

/** Refresh linked cards and their derived descriptions without discarding authored explanations. */
export function refreshWorkspaceArtifacts(elements: BaseElement[], obj: WorkspaceObject, options?: {explanation?: string; filePath?: string}): BaseElement[] {
  const anchors = new Map<string, BaseElement>();
  const next = elements.map(el => {
    if (el.isDeleted || getElementWorkspaceLink(el)?.objectId !== obj.id) return el;
    const link=getElementWorkspaceLink(el);
    const updated = link?.lastSyncedVersion===obj.version&&link.title===obj.title?el:refreshWorkspaceElementFromObject(el, obj);
    anchors.set(el.id, updated);
    return updated;
  });
  return next.map(el => {
    if (el.isDeleted) return el;
    const id = el.customData?.workspaceExplanationFor;
    const anchor = typeof id === 'string' ? anchors.get(id) : undefined;
    if (!anchor) return el;
    if(el.locked)return el;
    const explicit=options?.explanation?.trim();
    if(explicit&&(obj.kind!=='ide'||getElementWorkspaceLink(anchor)?.filePath===(options?.filePath||(obj.data as IdeProjectData).activeFilePath))){
      const replacement=buildWorkspaceExplanationElement(anchor,obj,explicit);
      return bumpElementVersion({...el,text:replacement.text,customData:{...el.customData,...replacement.customData}});
    }
    const source = el.customData?.workspaceExplanationSource;
    const original = el.customData?.workspaceExplanationBody;
    // Legacy explanations may contain authored content; preserve and mark them instead of replacing.
    if (source !== 'summary') {
      if (el.customData?.workspaceExplanationVersion === obj.version) return el;
      const body = typeof original === 'string' ? original : (el.text ?? '').replace(/^Jak to działa\n/, '');
      const replacement = buildWorkspaceExplanationElement(anchor, obj, `Opis może być nieaktualny — dokument zmieniono.\n\n${body}`);
      if(el.text===replacement.text)return el;
      return bumpElementVersion({...el, text: replacement.text, customData: {...el.customData, ...replacement.customData, workspaceExplanationBody: body, workspaceExplanationVersion: el.customData?.workspaceExplanationVersion ?? null}});
    }
    const replacement = buildWorkspaceExplanationElement(anchor, obj);
    if(el.text===replacement.text&&el.customData?.workspaceExplanationVersion===obj.version)return el;
    return bumpElementVersion({...el, text: replacement.text, customData: {...el.customData, ...replacement.customData}});
  });
}

/** Stack document pairs with measured row heights rather than fixed slots that overlap. */
export function layoutWorkspaceArtifacts(objects: WorkspaceObject[], options: {x?: number; y?: number} = {}): BaseElement[] {
  let y = options.y ?? 80;
  return objects.filter(obj => obj.kind !== 'canvas').flatMap(obj => {
    const pair = buildWorkspaceArtifactPair(obj, {x: options.x ?? 80, y});
    y += Math.max(...pair.map(e => e.height)) + 48;
    return pair;
  });
}
