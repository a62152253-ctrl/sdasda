# Analiza SonarQube / SonarJS — ExcaliCanvas Studio

## Konfiguracja w repozytorium
- [sonar-project.properties](sonar-project.properties) — klucz projektu `excalicanvas-studio`, źródła `src,api,searchapi/api,router.php`, testy `tests`, wykluczenia `node_modules/**`, `dist/**`, `storage/**`, `searchapi/storage/**`.
- [docker-compose.sonar.yml](docker-compose.sonar.yml) — lokalna instancja `sonarqube:community` na porcie `9000`.
- [eslint.config.mjs](eslint.config.mjs) — reguły `eslint-plugin-sonarjs` (`recommended`), `typescript-eslint`, `@eslint/js` oraz `eslint-plugin-react-hooks`.
- Skrypty w [package.json](package.json): `npm run lint`, `npm run sonar:local`, `npm run sonar:up`, `npm run sonar:scan`.

## Podsumowanie skanu statycznego (`eslint src`, SonarJS + React Hooks)
Stan po skanie pełnego katalogu `src/`:
- **Łącznie błędów reguł (errors):** 961
- **Łącznie ostrzeżeń (warnings):** 130

### Rozkład według reguł
| Reguła | Liczba | Kategoria |
| --- | ---: | --- |
| `sonarjs/no-nested-conditional` | 479 | Code smell / czytelność |
| `sonarjs/cognitive-complexity` (warn > 35) | 102 | Złożoność poznawcza |
| `sonarjs/super-linear-regex` | 100 | ReDoS / wydajność RegExp |
| `react-hooks/refs` | 57 | Błędy użycia `ref.current` w renderze |
| `no-useless-assignment` | 43 | Martwe przypisania |
| `sonarjs/no-nested-template-literals` | 41 | Zagnieżdżone template stringi |
| `sonarjs/regex-complexity` | 36 | Złożoność wyrażeń regularnych |
| `react-hooks/set-state-in-effect` | 30 | Synchroniczne `setState` w `useEffect` |
| `react-hooks/exhaustive-deps` (warn) | 28 | Niekompletne zależności hooków |
| `sonarjs/pseudo-random` | 27 | `Math.random()` w kontekście wrażliwym |
| `sonarjs/no-unenclosed-multiline-block` | 19 | Brak klamer przy wieloliniowych blokach |
| `sonarjs/concise-regex` | 17 | Upraszczalne RegExp |
| `sonarjs/duplicates-in-character-class` | 16 | Zduplikowane znaki w `[...]` |
| `preserve-caught-error` | 12 | Utrata oryginalnego wyjątku w `catch` |
| `react-hooks/purity` | 11 | Nieczyste wywołania w renderze |
| `no-useless-escape` | 10 | Zbędne ucieczki znaków |
| `prefer-const` | 6 | Zmienne `let` bez ponownego przypisania |
| `no-control-regex` | 6 | Znaki sterujące w RegExp |
| `sonarjs/no-all-duplicated-branches` | 5 | Identyczne gałęzie `if/else` lub `?:` |
| `sonarjs/void-use` | 5 | Operator `void` |
| `sonarjs/max-switch-cases` | 4 | Zbyt duże `switch` (>30 gałęzi) |
| `sonarjs/no-nested-functions` | 4 | Głębokie zagnieżdżenie funkcji |
| `sonarjs/no-dead-store` | 3 | Zapis do zmiennej nigdy nieodczytanej |
| `sonarjs/anchor-precedence` | 3 | Niejednoznaczna kolejność `^`/`$` i `\|` |
| `sonarjs/no-duplicated-branches` | 3 | Zduplikowane gałęzie warunkowe |
| `no-misleading-character-class` / `sonarjs/no-misleading-character-class` | 3 | Pół-surogaty UTF-16 w `[...]` bez flagi `u` |
| `sonarjs/no-invariant-returns` | 2 | Funkcja zawsze zwraca tę samą wartość |
| `sonarjs/no-inverted-boolean-check` | 2 | Odwrócona negacja porównania |
| `react-hooks/immutability` | 2 | Bezpośrednia mutacja obiektu ze stanu React |
| `sonarjs/no-gratuitous-expressions` | 1 | Warunek zawsze prawdziwy |

## Naprawione błędy krytyczne w tym branchu
1. **Rysowanie z nowego toolbara + crash `SelectionTool` (`CanvasWorkspace.tsx`, `SelectionTool.ts`):**
   - Usunięto wyścig między `useEffect([appState.activeTool])` a `engine.initialize(...)`, który po kliknięciu narzędzia (np. Ołówek) cofał aktywne narzędzie w `ToolRegistry` do `select` i w środku `SelectionTool.onPointerDown` zerował `this.ctx` (`TypeError: Cannot read properties of null (reading 'setMarqueeBox')`).
   - Naprawiono `target?.closest is not a function` przy zdarzeniach klawiatury na `window`/`document` w `CanvasWorkspace.tsx`.
2. **Kolizja i integracja paska narzędzi (`FloatingToolbar.tsx`, `CanvasWorkspace.tsx`, `ToolOptionsHud.tsx`, `ToolRegistry.ts`, `CanvasSurface.tsx`):**
   - Naprawiono nakładanie się `FloatingToolbar` na `StudioModeSwitcher` na `sm..2xl` oraz usunięto duplikujący się dolny badge narzędzia.
   - Dodano obsługę narzędzi nawigacji (`hand`, `zoom`) w trybie `Podgląd` (`view`).
   - Ujednolicono cykl życia narzędzi w `ToolRegistry` (`idle` / `active` / `operating`, automatyczne `cancel()` przy zmianie narzędzia) i podpięto `onLostPointerCapture` w `CanvasSurface.tsx`.
3. **Narzędzia i silnik Canvas (`ExtendedTools.ts`, `CanvasRenderer.ts`, `HitTest.ts`):**
   - `KnifeTool` pomija teraz ukryte warstwy (`layerHidden`) i karty dokumentów workspace (`isInlineArtifact`), oraz poprawnie podbija wersję elementu po cięciu.
   - `CanvasRenderer` używa `spatialIndex.syncIncremental(elements)` zamiast pełnego `rebuild(elements)`.
   - `HitTest` odrzuca ukryte warstwy i robi szybki test AABB w przestrzeni lokalnej przed geometrią wielokątów.
4. **Dostęp AI agentów do sieci (`router.php`, `vite.config.ts`, `api/index.php`, `webSearchClient.ts`, `canvasTools.ts`, `AutonomousAgent.ts`, `AiNotesDrawer.tsx`):**
   - Zintegrowano `searchapi` pod `/api/search`, `/searchapi/api/` oraz bezpieczny fetcher `/api/search/fetch` (ochrona przed SSRF, blokada IP prywatnych/lokalnych, sanitacja HTML/prompt-injection).
   - Dodano narzędzia AI `web_search` i `create_search_artifacts` (wraz ze schematami Zod i automatycznym doborem w `dynamicToolSelector.ts`) oraz wpięto je w czat agenta (`AiNotesDrawer.tsx`) i pipeline 16-etapowy (`AutonomousAgent.ts`).
   - Naprawiono ostrzeżenie deprecacji PHP 8.5 (`$http_response_header` -> `http_get_last_response_headers()`) w `router.php`.

## Najważniejsze pozostałe błędy z analizy SonarJS do naprawy w kolejnych krokach
- `src/canvas/ai/canvasTools.ts:2287` — brak flagi `u` przy klasie znaków z emoji (`/^[💡✅⚠📌❓]\s*/u`) oraz wielkie `switch` (`max-switch-cases`: 38).
- `src/canvas/ai/canvasTools.ts:2724-2727`, `src/canvas/ai/aiProviderMeta.ts:82,100`, `src/canvas/ai/svgIllustrationCompiler.ts:83,119,123,148,188,195,235,430,585,617,842`, `src/code/TsxAstParser.ts:180-183` — martwe przypisania (`no-useless-assignment` / `no-dead-store`).
- `src/canvas/rendering/RoughRenderer.ts:64` — `rough >= 1.5 ? 2 : 2` (`no-all-duplicated-branches`).
- `src/canvas/ai/pipeline/agentKnowledgeBase.ts:447` oraz `stageDomainSynthesizers.ts:126-128` — zduplikowane gałęzie warunkowe (`no-all-duplicated-branches`).
- `src/canvas/collaboration/HistoryAndCommentEngine.ts:93-95`, `src/intelligence/diff/AiDiffPreview.ts:168-171`, `src/canvas/ui/AiNotesDrawer.tsx:492-494` — identyczne gałęzie `else if` (`no-duplicated-branches`).
- `src/canvas/ui/AiNotesDrawer.tsx:2094,2123` — bezpośrednia mutacja `pendingDiffModal.delivery` ze stanu React (`react-hooks/immutability`).
- `src/canvas/ui/CanvasWorkspace.tsx`, `CanvasSurface.tsx`, `InlineWorkspaceArtifacts.tsx`, `AiAgentProgressPill.tsx` — odczyt/zapis `.current` na `useRef` podczas renderu (`react-hooks/refs`).
- `src/canvas/ai/openAiCompatByokClient.ts:1105` — zbędny warunek `popup &&` (`no-gratuitous-expressions`).
- `src/canvas/ai/pipeline/AutonomousAgent.ts:621` i `src/canvas/ui/toolbarPins.ts:32` — `no-invariant-returns`.

## Jak uruchomić pełne SonarQube lokalnie
```sh
npm run sonar:up     # start kontenera SonarQube na http://localhost:9000 (wymaga uruchomionego Docker Desktop)
npm run sonar:scan   # wysyłka analizy do SonarQube
npm run sonar:local  # szybka lokalna analiza SonarJS + React Hooks bez Dockera
```
