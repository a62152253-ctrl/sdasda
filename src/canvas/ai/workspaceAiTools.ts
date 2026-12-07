import type { PuterToolDefinition } from './canvasToolDefinitions';
import {
  findFreeSpace,
  resolveElementId,
  type AgentExecutionContext,
} from './canvasTools';
import { checkAiToolPermission, validateToolCallArgs } from './toolSchemas';
import {
  buildWorkspaceArtifactPair,
  buildWorkspaceExplanationElement,
  getElementWorkspaceLink,
  parseWorkspaceUri,
  refreshWorkspaceArtifacts,
} from '../workspace/WorkspaceCanvasBridge';
import type {
  DatabaseDocumentData,
  IdeProjectData,
  IdeProjectFile,
  KeepDocumentData,
  NoteDocumentData,
  ProjectDocumentData,
  WorkspaceObject,
  WorkspaceObjectKind,
} from '../../core/objects/WorkspaceObjects';
import { makeLocalId } from '../../core/objects/WorkspaceObjects';
import { applyNoteAiEditPlan, type NoteAiEditOperation } from '../../modules/notes/ai/notesAiEngine';
import {
  createDatabaseProperty,
  createDefaultDatabaseData,
} from '../../modules/database/properties/databasePropertyTypes';
import { createDefaultIdeProjectData } from '../../modules/ide/ideEngine';
import { KEEP_COLORS, createKeepItem, createKeepItemsFromAi } from '../../modules/keep/keepEngine';
import { DATABASE_PROPERTY_CATALOG } from '../../modules/database/properties/databasePropertyTypes';
import { buildAiNoteData, buildAiDatabaseData, buildAiIdeData, createAiDatabaseRecord, mapAiDatabaseValues, makeAiDatabaseProperty } from '../workspace/artifactBuilders';
import { NOTE_BLOCK_CATALOG, createDefaultNoteData, createNoteBlock } from '../../modules/notes/blocks/noteBlockTypes';
import { workspaceService } from '../../services/workspaceService';

export const WORKSPACE_AI_TOOLS: PuterToolDefinition[] = [
  {
    type: 'function',
    function: {
      name: 'workspace_list_objects',
      description:
        'Listuje zapisane dokumenty Workspace użytkownika (projekty IDE z plikami, notatki Note, bazy Database, karty Keep, projekty Project) z ich ID.',
      parameters: {
        type: 'object',
        properties: {
          kind: {
            type: 'string',
            enum: ['all', 'ide', 'note', 'database', 'keep', 'project'],
            description: 'Filtruj typ obiektów (domyślnie all).',
          },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'workspace_read_object',
      description:
        'Odczytuje pełną zawartość dokumentu Workspace lub konkretnego realnego pliku IDE (np. src/App.tsx). Używaj przed edycją istniejących plików.',
      parameters: {
        type: 'object',
        properties: {
          objectId: { type: 'string', description: 'ID dokumentu Workspace.' },
          filePath: { type: 'string', description: 'Opcjonalna ścieżka pliku wewnątrz projektu IDE (np. src/App.tsx).' },
        },
        required: ['objectId'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'workspace_create_ide_file',
      description:
        'Tworzy PRAWDZIWY plik (edycja istniejącego wymaga workspace_edit_ide_file) kodu w projekcie Studio IDE (np. src/LoginForm.tsx) i osadza go na tablicy Canvas jako rozwijaną kartę z pełnym kodem i wyjaśnieniem obok. Nigdy nie odsyłaj do osobnego widoku IDE.',
      parameters: {
        type: 'object',
        properties: {
          filePath: { type: 'string', description: 'Ścieżka pliku, np. src/components/LoginForm.tsx lub index.html' },
          content: { type: 'string', description: 'Pełny kod źródłowy pliku.' },
          language: { type: 'string', enum: ['tsx', 'ts', 'css', 'html', 'json', 'md'] },
          objectId: { type: 'string', description: 'Opcjonalne ID istniejącego projektu IDE; bez podania utworzy nowy projekt IDE; kolejne pliki kieruj do zwróconego objectId.' },
          projectTitle: { type: 'string', description: 'Nazwa projektu IDE jeśli tworzony od nowa.' },
          placeOnCanvas: { type: 'boolean', description: 'Czy wrzucić klikalną kartę-link na Canvas (domyślnie true).' },
        },
        required: ['filePath', 'content'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'workspace_edit_ide_file',
      description:
        'Edytuje treść istniejącego realnego pliku IDE i odświeża powiązaną z nim kartę-link na tablicy Canvas.',
      parameters: {
        type: 'object',
        properties: {
          objectId: { type: 'string', description: 'ID projektu IDE.' },
          filePath: { type: 'string', description: 'Ścieżka pliku do zmiany, np. src/App.tsx' },
          content: { type: 'string', description: 'Nowa, kompletna treść pliku.' },
        },
        required: ['objectId', 'filePath', 'content'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'workspace_create_note',
      description:
        'Tworzy nową pełnoprawną Notatkę Workspace (z nagłówkami, zadaniami, kodem lub analizą) i dodaje jej rozwijaną kartę na tablicę Canvas z wyjaśnieniem obok (opcjonalnie pod wskazaną ramką Projektu).',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Tytuł notatki.' },
          paragraphs: {
            type: 'array',
            items: { type: 'string' },
            description: 'Lista akapitów / sekcji notatki.',
          },
          todoItems: {
            type: 'array',
            items: { type: 'string' },
            description: 'Opcjonalna checklista zadań w notatce.',
          },
          projectElementId: {
            type: 'string',
            description: 'Opcjonalne ID ramki Projektu na Canvas, pod którą zagnieździć tę notatkę.',
          },
          placeOnCanvas: { type: 'boolean', description: 'Domyślnie true.' },
        },
        required: ['title'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'workspace_create_database',
      description:
        'Tworzy nową Bazę Danych Workspace z kolumnami i rekordami oraz wrzuca jej rozwijaną kartę tabeli na Canvas z wyjaśnieniem obok.',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Nazwa bazy danych.' },
          columns: {
            type: 'array',
            items: { type: 'string' },
            description: 'Dodatkowe nazwy kolumn tekstowych/liczbowych poza tytułem i statusem.',
          },
          records: {
            type: 'array',
            items: { type: 'string' },
            description: 'Nazwy/tytuły początkowych rekordów.',
          },
          placeOnCanvas: { type: 'boolean', description: 'Domyślnie true.' },
        },
        required: ['title'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'workspace_create_keep',
      description:
        'Tworzy tablicę szybkich notatek Keep i osadza ją jako klikalny link workspace://keep/... na Canvas.',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Nazwa zestawu Keep.' },
          items: {
            type: 'array',
            items: { type: 'string' },
            description: 'Lista szybkich wpisów / pomysłów.',
          },
          placeOnCanvas: { type: 'boolean', description: 'Domyślnie true.' },
        },
        required: ['title'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'workspace_create_project',
      description:
        'Tworzy rzeczywisty Projekt Workspace i dodaje rozwijaną kartę z celem, zadaniami i załącznikami oraz opisem na Canvasie. Nie otwiera osobnego modułu.',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Nazwa projektu.' },
          goal: { type: 'string', description: 'Główny cel projektu.' },
          initialNoteText: { type: 'string', description: 'Opcjonalny tekst pierwszej notatki wewnątrz projektu na Canvas.' },
          initialText: { type: 'string', description: 'Opcjonalny blok tekstu opisowego wewnątrz projektu na Canvas.' },
          placeOnCanvas: { type: 'boolean', description: 'Domyślnie true.' },
        },
        required: ['title'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'workspace_attach_link_to_canvas',
      description:
        'Osadza istniejący obiekt Workspace (Note, Database, plik IDE, Keep lub Project) na tablicy Canvas jako rozwijaną kartę treści, bez opuszczania Canvasu.',
      parameters: {
        type: 'object',
        properties: {
          objectId: { type: 'string', description: 'ID istniejącego obiektu Workspace.' },
          filePath: { type: 'string', description: 'Opcjonalna ścieżka pliku dla projektów IDE.' },
        },
        required: ['objectId'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'workspace_edit_note',
      description:
        'Edytuje istniejącą Notatkę Workspace (aktualizuje tytuł, modyfikuje/usuwa/konwertuje/dopisuje wybrane bloki/elementy) i odświeża jej kartę na Canvas.',
      parameters: {
        type: 'object',
        properties: {
          objectId: { type: 'string', description: 'ID notatki Workspace.' },
          title: { type: 'string', description: 'Opcjonalny nowy tytuł notatki.' },
          mode: { type: 'string', enum: ['patch', 'replace', 'append'] },
          operations: {
            type: 'array',
            items: { type: 'object' },
            description: 'Lista operacji {op:"update|delete|insert_after|convert|append", id?, index?, type?, content?, data?, config?}.',
          },
          blocks: {
            type: 'array',
            items: { type: 'object' },
            description: 'Pełna lista bloków dla mode="replace" lub "append".',
          },
        },
        required: ['objectId'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'workspace_edit_database',
      description:
        'Edytuje istniejącą Bazę Danych Workspace: dodaje/modyfikuje/usuwa rekordy oraz dodaje kolumny i odświeża podgląd tabeli na Canvas.',
      parameters: {
        type: 'object',
        properties: {
          objectId: { type: 'string', description: 'ID bazy danych Workspace.' },
          title: { type: 'string' },
          addColumns: { type: 'array', items: { type: 'string' } },
          addRecords: { type: 'array', items: { type: 'object' } },
          updateRecords: {
            type: 'array',
            items: { type: 'object' },
            description: 'Obiekty {id?:"<record.id|all>", index?, values:{"Nazwa kolumny":"wartość"}}.',
          },
          deleteRecordIds: { type: 'array', items: { type: 'string' } },
        },
        required: ['objectId'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'workspace_edit_keep',
      description:
        'Edytuje istniejące karty Keep (aktualizuje treść/tytuł/kolor/tagi, przypina, dodaje lub usuwa wpisy) i odświeża kartę na Canvas.',
      parameters: {
        type: 'object',
        properties: {
          objectId: { type: 'string', description: 'ID tablicy Keep.' },
          operations: {
            type: 'array',
            items: { type: 'object' },
            description: 'Lista {op:"update|add|delete", id?:"<item.id|all>", index?, title?, body?, kind?, colorId?, tags?, pinned?}.',
          },
        },
        required: ['objectId', 'operations'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'workspace_edit_project',
      description:
        'Edytuje istniejący Projekt Workspace (tytuł, cel, status, właściciela oraz listę kamieni milowych).',
      parameters: {
        type: 'object',
        properties: {
          objectId: { type: 'string', description: 'ID projektu Workspace.' },
          title: { type: 'string' },
          goal: { type: 'string' },
          status: { type: 'string', enum: ['planning', 'active', 'review', 'done'] },
          owner: { type: 'string' },
          addMilestones: { type: 'array', items: { type: 'string' } },
          toggleMilestones: { type: 'array', items: { type: 'object' } },
        },
        required: ['objectId'],
      },
    },
  },
];

for (const tool of WORKSPACE_AI_TOOLS) {
  if (/^workspace_(create|edit|attach)_/.test(tool.function.name)) {
    Object.assign(tool.function.parameters.properties as Record<string, unknown>, { explanation: { type: 'string', description: 'Konkretne wyjaśnienie po polsku: co utworzono, jak działa, jak użyć oraz ograniczenia. Pojawi się po prawej stronie karty Canvas.' } });
  }
  const props = tool.function.parameters.properties as Record<string, unknown>;
  if (/^workspace_create_(ide_file|note|keep|database)$/.test(tool.function.name)) props.projectId = { type: 'string', description: 'ID rzeczywistego projektu Workspace, do którego należy dokument.' };
  if (tool.function.name === 'workspace_create_note') props.blocks = { type: 'array', items: { type: 'object', properties: { type: { type: 'string', enum: NOTE_BLOCK_CATALOG.map(b => b.type) }, content: { type: 'string' }, data: {type:'object',description:'Dane bloku: items dla checklisty, headers/rows dla tabeli, columns dla kanban, milestones dla timeline, value/target/delta dla KPI, strengths/weaknesses/opportunities/threats dla SWOT.'}, config:{type:'object',description:'Konfiguracja języka, typu, autora, statusu lub jednostki.'} }, required: ['type'] }, description: 'Strukturalne bloki notatki. Wypełnij data zgodnie z typem bloku; nie wymyślaj danych przykładowych.' };
  const fieldSchema = {type:'array',items:{type:'object',properties:{name:{type:'string'},type:{type:'string',enum:DATABASE_PROPERTY_CATALOG.map(p=>p.type)},options:{type:'array',items:{type:'string'}},currencyCode:{type:'string'},formulaExpression:{type:'string'},precision:{type:'number'},relationDatabaseId:{type:'string'}},required:['name','type']},description:'Rzeczywiste kolumny bazy wraz z typami; bez przykładowych kolumn.'};
  if (tool.function.name === 'workspace_create_database') { props.schema=fieldSchema;props.rows={type:'array',items:{type:'object',additionalProperties:true},description:'Rekordy: obiekty, gdzie klucze są nazwami kolumn ze schema. Liczby jako number, checkbox jako boolean, listy jako array. Nie twórz przykładowych rekordów bez prośby.'}; }
  if (tool.function.name === 'workspace_edit_database') props.addSchema=fieldSchema;
  if (tool.function.name === 'workspace_create_keep') props.cards = { type: 'array', description: 'Strukturalne karty Keep; używaj zamiast items dla checklist, linków i kodu.', items: { type: 'object', properties: { title: {type:'string'}, body:{type:'string'}, kind:{type:'string',enum:['note','checklist','snippet','link']}, url:{type:'string'}, checklist:{type:'array',items:{type:'object',properties:{text:{type:'string'},done:{type:'boolean'}},required:['text']}},tags:{type:'array',items:{type:'string'}},colorId:{type:'string'},pinned:{type:'boolean'} } } };
  if (tool.function.name === 'workspace_create_project') props.milestones = { type: 'array', items: { type: 'string' }, description: 'Rzeczywiste etapy projektu.' };
}

export function isWorkspaceAiTool(name: string): boolean {
  return name.startsWith('workspace_');
}

function detectFileLanguage(filePath: string, hint?: string): IdeProjectFile['language'] {
  if (hint === 'tsx' || hint === 'ts' || hint === 'css' || hint === 'html' || hint === 'json' || hint === 'md') {
    return hint;
  }
  const ext = filePath.split('.').pop()?.toLowerCase();
  if (ext === 'css') return 'css';
  if (ext === 'html') return 'html';
  if (ext === 'json') return 'json';
  if (ext === 'md') return 'md';
  if (ext === 'ts') return 'ts';
  return 'tsx';
}

function upsertLinkedElementOnCanvas(
  ctx: AgentExecutionContext,
  obj: WorkspaceObject,
  filePath?: string,
  explanation?: string,
): string {
  const existingIdx = ctx.state.elements.findIndex((el) => {
    if (el.isDeleted) return false;
    const link = getElementWorkspaceLink(el);
    return (
      link &&
      link.objectId === obj.id &&
      (obj.kind !== 'ide' || link.filePath === (filePath || (obj.data as IdeProjectData).activeFilePath))
    );
  });

  if (existingIdx >= 0) {
    const old=ctx.state.elements[existingIdx];
    ctx.state.elements=refreshWorkspaceArtifacts(ctx.state.elements,obj,{explanation,filePath});
    const updated=ctx.state.elements.find(el=>el.id===old.id)!;
    let right=ctx.state.elements.find(el=>!el.isDeleted&&el.customData?.workspaceExplanationFor===old.id);
    if(!right){right=buildWorkspaceExplanationElement(updated,obj,explanation);ctx.state.elements.push(right);}
    ctx.changedElements=true;
    ctx.lastCreatedIds.push(updated.id,right.id);
    return updated.id;
  }
  const pair = buildWorkspaceArtifactPair(obj, { x: 0, y: 0, filePath, explanation });
  const [created, right] = pair;
  const slot = findFreeSpace(ctx.state, created.width + 32 + right.width, Math.max(created.height, right.height), { relation: 'viewport', padding: 48 });
  created.x = slot.x; created.y = slot.y; right.x = slot.x + created.width + 32; right.y = slot.y;
  ctx.state.elements.push(...pair);
  ctx.lastCreatedIds.push(...pair.map(e => e.id));
  ctx.changedElements = true;
  return created.id;
}

async function resolveWorkspaceObjectOrNull<T = WorkspaceObject>(
  rawIdOrTitle: string,
  ctx: AgentExecutionContext,
  isGuest: boolean,
  expectedKind?: WorkspaceObjectKind,
): Promise<T | null> {
  const accept = (obj: WorkspaceObject): T | null => !expectedKind || obj.kind === expectedKind ? obj as T : null;
  const token = rawIdOrTitle.trim();
  if (!token) return null;

  // 1. Check workspace:// URI
  const parsedUri = parseWorkspaceUri(token);
  if (parsedUri?.objectId) {
    try {
      return accept(await workspaceService.getObject(parsedUri.objectId, isGuest));
    } catch {
      // fall through
    }
  }

  // 2. Check selected/canvas element ID linked to a Workspace object
  const canvasElId = resolveElementId(token, ctx);
  if (canvasElId) {
    const el = ctx.state.elements.find((e) => e.id === canvasElId && !e.isDeleted);
    const link = el ? getElementWorkspaceLink(el) : null;
    if (link?.objectId) {
      try {
        return accept(await workspaceService.getObject(link.objectId, isGuest));
      } catch {
        // fall through
      }
    }
  }

  // 3. Try direct Workspace object ID lookup
  try {
    return accept(await workspaceService.getObject(token, isGuest));
  } catch {
    // fall through
  }

  // 4. Fuzzy match by title
  const list = await workspaceService.listObjects({ isGuest, kind: expectedKind });
  const lower = token.toLowerCase();
  const exact = list.filter(o => o.title.toLowerCase() === lower);
  const partial = list.filter(o => o.title.toLowerCase().includes(lower));
  const match = exact.length === 1 ? exact[0] : exact.length === 0 && partial.length === 1 ? partial[0] : undefined;
  if (match) {
    try {
      return accept(await workspaceService.getObject(match.id, isGuest));
    } catch {
      return null;
    }
  }
  return null;
}

export async function executeWorkspaceAiToolCall(
  name: string,
  inputArgs: Record<string, unknown>,
  ctx: AgentExecutionContext,
  options?: { isGuest?: boolean },
): Promise<Record<string, unknown>> {
  const isGuest = options?.isGuest ?? false;

  const log = (ok: boolean, summary: string, data?: Record<string, unknown>) => {
    ctx.logs.push({ tool: name, ok, summary });
    return { ok, summary, ...(data ?? {}) };
  };

  const permCheck = checkAiToolPermission(
    name,
    inputArgs ?? {},
    ctx.state.elements,
    ctx.refMap,
    ctx.state.selectedIds,
    ctx.lastCreatedIds,
    { allowLocked: ctx.allowLocked, allowedTools: ctx.allowedTools },
  );
  if (!permCheck.allowed) {
    return log(false, permCheck.reason ?? `Brak uprawnień do narzędzia ${name}.`);
  }

  const schemaCheck = validateToolCallArgs(name, inputArgs);
  if (!schemaCheck.ok) {
    return log(false, schemaCheck.error ?? `Niepoprawne argumenty narzędzia ${name}.`, {
      repairHint: schemaCheck.repairHint,
    });
  }
  const rawArgs = schemaCheck.data;
  const explanation = typeof rawArgs.explanation === 'string' ? rawArgs.explanation : undefined;

  try {
    let projectId: string | null = null;
    if (/^workspace_create_(ide_file|note|keep|database)$/.test(name) && typeof rawArgs.projectId === 'string') {
      const project = await resolveWorkspaceObjectOrNull(rawArgs.projectId, ctx, isGuest, 'project');
      if (!project) return log(false, 'Nie znaleziono projektu nadrzędnego.');
      projectId = project.id;
    }
    if (name === 'workspace_list_objects') {
      const kindArg = typeof rawArgs.kind === 'string' ? rawArgs.kind : 'all';
      const all = await workspaceService.listObjects({ isGuest });
      const filtered =
        kindArg === 'all' ? all : all.filter((o) => o.kind === (kindArg as WorkspaceObjectKind));
      return log(true, `Znaleziono ${filtered.length} obiektów Workspace.`, {
        objects: filtered.slice(0, 30).map((o) => ({
          id: o.id,
          kind: o.kind,
          title: o.title,
          stats: o.stats,
        })),
      });
    }

    if (name === 'workspace_read_object') {
      const objectId = String(rawArgs.objectId ?? '').trim();
      const obj = await resolveWorkspaceObjectOrNull(objectId, ctx, isGuest);
      if (!obj) return log(false, `Nie znaleziono dokumentu Workspace "${objectId}".`);
      const filePath = typeof rawArgs.filePath === 'string' ? rawArgs.filePath.trim() : undefined;
      if (obj.kind === 'ide' && filePath) {
        const ide = obj.data as IdeProjectData;
        const file = Object.hasOwn(ide.files ?? {}, filePath) ? ide.files[filePath] : undefined;
        if (!file) return log(false, `Plik ${filePath} nie istnieje.`);
        return log(true, `Odczytano plik ${filePath}`, {
          objectId: obj.id,
          filePath,
          content: file?.content ?? null,
          availableFiles: Object.keys(ide.files ?? {}),
        });
      }
      return log(true, `Odczytano ${obj.kind} "${obj.title}"`, {
        object: {
          id: obj.id,
          kind: obj.kind,
          title: obj.title,
          data: obj.data,
        },
      });
    }

    if (name === 'workspace_create_ide_file') {
      const filePath = String(rawArgs.filePath ?? 'src/Component.tsx').trim() || 'src/Component.tsx';
      const content = String(rawArgs.content ?? '');
      const language = detectFileLanguage(filePath, typeof rawArgs.language === 'string' ? rawArgs.language : undefined);
      const placeOnCanvas = rawArgs.placeOnCanvas !== false;
      const requestedObjId = typeof rawArgs.objectId === 'string' ? rawArgs.objectId.trim() : '';

      if (!/^[\w./@ -]+$/.test(filePath) || filePath.startsWith('/') || filePath.split('/').some(p => !p || p === '..' || p === '.')) return log(false, 'Nieprawidłowa względna ścieżka pliku.');
      let targetObj: WorkspaceObject<IdeProjectData> | null = null;
      if (requestedObjId) {
        targetObj = await resolveWorkspaceObjectOrNull<WorkspaceObject<IdeProjectData>>(requestedObjId, ctx, isGuest, 'ide');
        if (!targetObj) return log(false, 'Nie znaleziono wskazanego projektu IDE.');
        if (Object.hasOwn(targetObj.data.files, filePath)) return log(false, 'Plik istnieje; odczytaj go i użyj workspace_edit_ide_file.');
      }
      const nowFile: IdeProjectFile = {
        path: filePath,
        language,
        content,
        updatedAt: Date.now(),
      };

      let savedObj: WorkspaceObject<IdeProjectData>;
      if (targetObj) {
        const nextData: IdeProjectData = {
          ...(targetObj.data ?? createDefaultIdeProjectData(targetObj.title)),
          files: {
            ...(targetObj.data?.files ?? {}),
            [filePath]: nowFile,
          },
          activeFilePath: filePath,
        };
        savedObj = (await workspaceService.updateObject(
          targetObj.id,
          { data: nextData, saveVersion: true, versionSummary: `AI utworzyło ${filePath}` },
          isGuest,
        )) as WorkspaceObject<IdeProjectData>;
      } else {
        const title = String(rawArgs.projectTitle ?? `IDE: ${filePath}`).trim();
        const base = buildAiIdeData(nowFile);
        savedObj = (await workspaceService.createObject(
          { kind: 'ide', title, data: base, projectId },
          isGuest,
        )) as WorkspaceObject<IdeProjectData>;
      }

      let canvasElementId: string | undefined;
      if (placeOnCanvas) {
        canvasElementId = upsertLinkedElementOnCanvas(ctx, savedObj, filePath, explanation);
      }
      return log(true, `Utworzono prawdziwy plik ${filePath} w IDE${canvasElementId ? " i przygotowano kartę Canvas" : ""}.`, {
        objectId: savedObj.id,
        filePath,
        link: `workspace://ide/${encodeURIComponent(savedObj.id)}?file=${encodeURIComponent(filePath)}`,
        canvasElementId,
      });
    }

    if (name === 'workspace_edit_ide_file') {
      const objectId = String(rawArgs.objectId ?? '').trim();
      const filePath = String(rawArgs.filePath ?? '').trim();
      const content = String(rawArgs.content ?? '');
      const obj = await resolveWorkspaceObjectOrNull<WorkspaceObject<IdeProjectData>>(
        objectId,
        ctx,
        isGuest,
        'ide',
      );
      if (!obj) return log(false, `Nie znaleziono projektu IDE "${objectId}".`);
      const prevFile = Object.hasOwn(obj.data?.files ?? {}, filePath) ? obj.data.files[filePath] : undefined;
      if (!prevFile) return log(false, `Plik ${filePath} nie istnieje.`);
      const nextFile: IdeProjectFile = {
        path: filePath,
        language: prevFile?.language ?? detectFileLanguage(filePath),
        content,
        updatedAt: Date.now(),
      };
      const nextData: IdeProjectData = {
        ...obj.data,
        files: {
          ...(obj.data?.files ?? {}),
          [filePath]: nextFile,
        },
        activeFilePath: filePath,
      };
      const updated = (await workspaceService.updateObject(
        obj.id,
        { data: nextData, saveVersion: true, versionSummary: `AI edytowało ${filePath}` },
        isGuest,
      )) as WorkspaceObject<IdeProjectData>;
      const canvasElementId = upsertLinkedElementOnCanvas(ctx, updated, filePath, explanation);
      return log(true, `Zapisano zmiany w realnym pliku ${filePath} i odświeżono kartę Canvas.`, {
        objectId: updated.id,
        filePath,
        canvasElementId,
      });
    }

    if (name === 'workspace_create_note') {
      const title = String(rawArgs.title ?? 'Nowa notatka AI').trim() || 'Nowa notatka AI';
      const noteData = buildAiNoteData(title, rawArgs);

      const projectElement = typeof rawArgs.projectElementId === 'string' ? ctx.state.elements.find(e => e.id === resolveElementId(rawArgs.projectElementId as string, ctx) && !e.isDeleted) : undefined;
      const projectLink = getElementWorkspaceLink(projectElement);
      const saved = await workspaceService.createObject(
        { kind: 'note', title, data: noteData, projectId: projectId ?? (projectLink?.kind === 'project' ? projectLink.objectId : null) },
        isGuest,
      );

      let canvasElementId: string | undefined;
      if (rawArgs.placeOnCanvas !== false) {
        canvasElementId = upsertLinkedElementOnCanvas(ctx, saved, undefined, explanation);
      }

      return log(true, `Utworzono notatkę "${title}"${canvasElementId ? " i przygotowano kartę Canvas" : ""}.`, {
        objectId: saved.id,
        link: `workspace://note/${encodeURIComponent(saved.id)}`,
        canvasElementId,
      });
    }

    if (name === 'workspace_create_database') {
      const title = String(rawArgs.title ?? 'Nowa baza danych').trim() || 'Nowa baza danych';
      const dbData = buildAiDatabaseData(rawArgs);

      const saved = await workspaceService.createObject(
        { kind: 'database', title, data: dbData, projectId },
        isGuest,
      );
      const canvasElementId =
        rawArgs.placeOnCanvas !== false ? upsertLinkedElementOnCanvas(ctx, saved, undefined, explanation) : undefined;
      return log(true, `Utworzono bazę "${title}" (${dbData.records.length} rek.)${canvasElementId ? " i przygotowano kartę Canvas" : ""}.`, {
        objectId: saved.id,
        link: `workspace://database/${encodeURIComponent(saved.id)}`,
        canvasElementId,
      });
    }

    if (name === 'workspace_create_keep') {
      const title = String(rawArgs.title ?? 'Szybkie notatki Keep').trim() || 'Szybkie notatki Keep';
      const items = createKeepItemsFromAi(Array.isArray(rawArgs.cards) ? rawArgs.cards : rawArgs.items);
      if (!items.length) return log(false, 'Podaj przynajmniej jedną kartę Keep z rzeczywistą treścią.');
      const keepData: KeepDocumentData = {items};
      const saved = await workspaceService.createObject(
        { kind: 'keep', title, data: keepData, projectId },
        isGuest,
      );
      const canvasElementId =
        rawArgs.placeOnCanvas !== false ? upsertLinkedElementOnCanvas(ctx, saved, undefined, explanation) : undefined;
      return log(true, `Utworzono Keep "${title}"${canvasElementId ? " i przygotowano kartę Canvas" : ""}.`, {
        objectId: saved.id,
        link: `workspace://keep/${encodeURIComponent(saved.id)}`,
        canvasElementId,
      });
    }

    if (name === 'workspace_create_project') {
      const title = String(rawArgs.title ?? 'Nowy projekt').trim() || 'Nowy projekt';
      const goal = String(rawArgs.goal ?? title).trim();
      const projData: ProjectDocumentData = {
        status: 'active',
        goal,
        attachedPlanIds: [],
        checklist: (Array.isArray(rawArgs.milestones) ? rawArgs.milestones.map(String) : []).filter(t => t.trim()).map(text => ({ id: makeLocalId('pchk'), text, done: false })),
      };
      const saved = await workspaceService.createObject(
        { kind: 'project', title, data: projData },
        isGuest,
      );
      let canvasElementId: string | undefined;
      if (rawArgs.placeOnCanvas !== false) {
        canvasElementId = upsertLinkedElementOnCanvas(ctx, saved, undefined, explanation || (typeof rawArgs.initialText === 'string' ? rawArgs.initialText : undefined));
        if (typeof rawArgs.initialNoteText === 'string' && rawArgs.initialNoteText.trim()) {
          const note = createDefaultNoteData(`Notatka — ${title}`);
          note.blocks = [note.blocks[0], createNoteBlock('paragraph', rawArgs.initialNoteText.trim())];
          const savedNote = await workspaceService.createObject({ kind: 'note', title: `Notatka — ${title}`, projectId: saved.id, data: note }, isGuest);
          upsertLinkedElementOnCanvas(ctx, savedNote);
        }

      }
      return log(true, `Utworzono projekt "${title}"${canvasElementId ? " i przygotowano kartę Canvas" : ""}.`, {
        objectId: saved.id,
        link: `workspace://project/${encodeURIComponent(saved.id)}`,
        canvasElementId,
      });
    }

    if (name === 'workspace_attach_link_to_canvas') {
      const objectId = String(rawArgs.objectId ?? '').trim();
      const obj = await resolveWorkspaceObjectOrNull(objectId, ctx, isGuest);
      if (!obj) return log(false, `Nie znaleziono obiektu Workspace "${objectId}".`);
      const filePath = typeof rawArgs.filePath === 'string' ? rawArgs.filePath.trim() : undefined;
      if (obj.kind === 'ide' && filePath && !Object.hasOwn((obj.data as IdeProjectData).files, filePath)) return log(false, 'Nie znaleziono wskazanego pliku IDE.');
      const canvasElementId = upsertLinkedElementOnCanvas(ctx, obj, filePath, explanation);
      return log(true, `Dodano link "${obj.title}" na Canvas.`, {
        objectId: obj.id,
        canvasElementId,
      });
    }

    if (name === 'workspace_edit_note') {
      const objectId = String(rawArgs.objectId ?? '').trim();
      const obj = await resolveWorkspaceObjectOrNull<WorkspaceObject<NoteDocumentData>>(
        objectId,
        ctx,
        isGuest,
        'note',
      );
      if (!obj) return log(false, `Nie znaleziono notatki "${objectId}".`);
      const curData = obj.data ?? createDefaultNoteData(obj.title);
      const edited = applyNoteAiEditPlan(obj.title, curData.blocks ?? [], {
        mode: (rawArgs.mode as 'patch' | 'replace' | 'append') ?? 'patch',
        title: typeof rawArgs.title === 'string' ? rawArgs.title : undefined,
        operations: Array.isArray(rawArgs.operations)
          ? (rawArgs.operations as NoteAiEditOperation[])
          : undefined,
        blocks: Array.isArray(rawArgs.blocks)
          ? (rawArgs.blocks as Array<{ type?: string; content?: string; data?: Record<string, unknown> }>)
          : undefined,
      });
      const updated = await workspaceService.updateObject(
        obj.id,
        {
          title: edited.title,
          data: { ...curData, blocks: edited.blocks },
          saveVersion: true,
          versionSummary: `AI: ${edited.summary}`,
        },
        isGuest,
      );
      const canvasElementId = upsertLinkedElementOnCanvas(ctx, updated, undefined, explanation);
      return log(true, `Edytowano notatkę "${updated.title}" (${edited.summary}).`, {
        objectId: updated.id,
        link: `workspace://note/${encodeURIComponent(updated.id)}`,
        canvasElementId,
      });
    }

    if (name === 'workspace_edit_database') {
      const objectId = String(rawArgs.objectId ?? '').trim();
      const obj = await resolveWorkspaceObjectOrNull<WorkspaceObject<DatabaseDocumentData>>(
        objectId,
        ctx,
        isGuest,
        'database',
      );
      if (!obj) return log(false, `Nie znaleziono bazy danych "${objectId}".`);
      const dbData: DatabaseDocumentData = { ...(obj.data ?? createDefaultDatabaseData()) };
      const nextProps = [...(dbData.properties ?? [])];
      for (const colName of Array.isArray(rawArgs.addColumns) ? rawArgs.addColumns.map(String) : []) {
        if (colName.trim() && !nextProps.some((p) => p.name.toLowerCase() === colName.trim().toLowerCase())) {
          nextProps.push(createDatabaseProperty('text', colName.trim()));
        }
      }
      for (const entry of Array.isArray(rawArgs.addSchema) ? rawArgs.addSchema : []) {
        const field=makeAiDatabaseProperty(entry);
        if(nextProps.some(p=>p.name.toLowerCase()===field.name.toLowerCase()))return log(false,`Kolumna ${field.name} już istnieje.`);
        nextProps.push(field);
      }

      const delSet = new Set(Array.isArray(rawArgs.deleteRecordIds) ? rawArgs.deleteRecordIds.map(String) : []);
      const nextRecords = [...(dbData.records ?? [])].filter((r) => !delSet.has(r.id));

      for (const upd of Array.isArray(rawArgs.updateRecords)
        ? (rawArgs.updateRecords as Array<{ id?: string; index?: number; values?: Record<string, unknown> }>)
        : []) {
        if (!upd?.values || typeof upd.values !== 'object') continue;
        const patchVals = mapAiDatabaseValues(nextProps, upd.values);
        const idxs =
          typeof upd.id === 'string' && upd.id.toLowerCase() === 'all'
            ? nextRecords.map((_, i) => i)
            : typeof upd.id === 'string'
              ? [nextRecords.findIndex((r) => r.id === upd.id)].filter((i) => i >= 0)
              : typeof upd.index === 'number' && Number.isInteger(upd.index) && upd.index >= 0 && upd.index < nextRecords.length
                ? [upd.index]
                : [];
        if (!idxs.length && !(typeof upd.id === 'string' && upd.id.toLowerCase() === 'all')) throw new Error('Nie znaleziono rekordu do aktualizacji.');
        for (const i of idxs) {
          nextRecords[i] = {
            ...nextRecords[i],
            values: { ...nextRecords[i].values, ...patchVals },
            updatedAt: new Date().toISOString(),
          };
        }
      }

      for (const rawRow of Array.isArray(rawArgs.addRecords)
        ? (rawArgs.addRecords as Array<Record<string, unknown>>)
        : []) {
        if (!rawRow || typeof rawRow !== 'object') continue;
        nextRecords.push(createAiDatabaseRecord(nextProps,rawRow));
      }

      const nextTitle = typeof rawArgs.title === 'string' && rawArgs.title.trim() ? rawArgs.title.trim() : obj.title;
      const updated = await workspaceService.updateObject(
        obj.id,
        {
          title: nextTitle,
          data: { ...dbData, properties: nextProps, records: nextRecords },
          saveVersion: true,
          versionSummary: 'AI edytowało rekordy/kolumny bazy',
        },
        isGuest,
      );
      const canvasElementId = upsertLinkedElementOnCanvas(ctx, updated, undefined, explanation);
      return log(true, `Edytowano bazę "${updated.title}" (${nextRecords.length} rekordów).`, {
        objectId: updated.id,
        link: `workspace://database/${encodeURIComponent(updated.id)}`,
        canvasElementId,
      });
    }

    if (name === 'workspace_edit_keep') {
      const objectId = String(rawArgs.objectId ?? '').trim();
      const obj = await resolveWorkspaceObjectOrNull<WorkspaceObject<KeepDocumentData>>(
        objectId,
        ctx,
        isGuest,
        'keep',
      );
      if (!obj) return log(false, `Nie znaleziono tablicy Keep "${objectId}".`);
      let items = [...(obj.data?.items ?? [])];
      const ops = Array.isArray(rawArgs.operations)
        ? (rawArgs.operations as Array<Record<string, unknown>>)
        : [];
      for (const op of ops) {
        const opName = String(op.op ?? 'update');
        if (opName === 'add') {
          const hex = KEEP_COLORS.find((c) => c.id === op.colorId)?.hex ?? KEEP_COLORS[0].hex;
          items.unshift(
            createKeepItem({
              title: typeof op.title === 'string' ? op.title : 'Karta Keep AI',
              body: typeof op.body === 'string' ? op.body : '',
              kind: (op.kind as 'note' | 'checklist' | 'snippet' | 'link') ?? 'note',
              color: hex,
              tags: Array.isArray(op.tags) ? op.tags.map(String) : [],
              pinned: Boolean(op.pinned),
            }),
          );
          continue;
        }
        const rawId = typeof op.id === 'string' ? op.id : '';
        const targetIdxs =
          rawId.toLowerCase() === 'all'
            ? items.map((_, i) => i)
            : rawId
              ? [items.findIndex((it) => it.id === rawId)].filter((i) => i >= 0)
              : typeof op.index === 'number' && op.index >= 0 && op.index < items.length
                ? [op.index]
                : [];
        if (opName === 'delete') {
          const delSet = new Set(targetIdxs);
          items = items.filter((_, i) => !delSet.has(i));
        } else {
          const hex = typeof op.colorId === 'string' ? KEEP_COLORS.find((c) => c.id === op.colorId)?.hex : undefined;
          for (const i of targetIdxs) {
            items[i] = {
              ...items[i],
              ...(typeof op.title === 'string' ? { title: op.title } : {}),
              ...(typeof op.body === 'string' ? { body: op.body } : {}),
              ...(hex ? { color: hex } : {}),
              ...(Array.isArray(op.tags) ? { tags: op.tags.map(String) } : {}),
              ...(typeof op.pinned === 'boolean' ? { pinned: op.pinned } : {}),
              updatedAt: new Date().toISOString(),
            };
          }
        }
      }
      const updated = await workspaceService.updateObject(
        obj.id,
        { data: { items }, saveVersion: true, versionSummary: 'AI edytowało karty Keep' },
        isGuest,
      );
      const canvasElementId = upsertLinkedElementOnCanvas(ctx, updated, undefined, explanation);
      return log(true, `Zaktualizowano Keep "${updated.title}" (${items.length} kart).`, {
        objectId: updated.id,
        link: `workspace://keep/${encodeURIComponent(updated.id)}`,
        canvasElementId,
      });
    }

    if (name === 'workspace_edit_project') {
      const objectId = String(rawArgs.objectId ?? '').trim();
      const obj = await resolveWorkspaceObjectOrNull<WorkspaceObject<ProjectDocumentData>>(
        objectId,
        ctx,
        isGuest,
        'project',
      );
      if (!obj) return log(false, `Nie znaleziono projektu "${objectId}".`);
      const prev = obj.data ?? { status: 'active' as const, goal: '', attachedPlanIds: [], checklist: [] };
      const checklist = [...(prev.checklist ?? [])];
      for (const m of Array.isArray(rawArgs.addMilestones) ? rawArgs.addMilestones.map(String) : []) {
        if (m.trim()) checklist.push({ id: makeLocalId('pchk'), text: m.trim(), done: false });
      }
      for (const t of Array.isArray(rawArgs.toggleMilestones)
        ? (rawArgs.toggleMilestones as Array<{ index?: number; done?: boolean }>)
        : []) {
        if (typeof t.index === 'number' && checklist[t.index]) {
          checklist[t.index] = { ...checklist[t.index], done: Boolean(t.done) };
        }
      }
      const nextTitle = typeof rawArgs.title === 'string' && rawArgs.title.trim() ? rawArgs.title.trim() : obj.title;
      const nextData: ProjectDocumentData = {
        ...prev,
        goal: typeof rawArgs.goal === 'string' ? rawArgs.goal : prev.goal,
        status: (rawArgs.status as ProjectDocumentData['status']) ?? prev.status,
        owner: typeof rawArgs.owner === 'string' ? rawArgs.owner : prev.owner,
        checklist,
      };
      const updated = await workspaceService.updateObject(
        obj.id,
        { title: nextTitle, data: nextData, saveVersion: true, versionSummary: 'AI edytowało projekt' },
        isGuest,
      );
      const canvasElementId = upsertLinkedElementOnCanvas(ctx, updated, undefined, explanation);
      return log(true, `Zaktualizowano projekt "${updated.title}".`, {
        objectId: updated.id,
        link: `workspace://project/${encodeURIComponent(updated.id)}`,
        canvasElementId,
      });
    }

    return log(false, `Nieznane narzędzie Workspace: ${name}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Błąd wykonania narzędzia Workspace';
    return log(false, msg);
  }
}
