export const testMeta=Object.freeze({id:'frontend-creation-engine-v6800',area:'studio',version:'6800.0.0'});
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
export async function testFrontendCreationEngineV6800(){
 const creation=read('studio/saas/project-engine-ui.js'),client=read('studio/js/swith2-client.js'),surfaces=read('studio/js/studio-surfaces.js'),templates=read('studio/js/surfaces/template-surface.js'),controller=read('studio/saas/app-controller.js'),api=read('src/platform/swith2-api.js');
 assert.match(creation,/project-engine\/resolve-features/,'Feature Builder must use backend dependency resolution');
 assert.doesNotMatch(creation,/const byId=new Map\(items\.map/,'Frontend must not own the dependency graph');
 assert.match(creation,/create-lifecycle/,'Creation UI must use the transactional backend lifecycle');
 assert.match(client,/favoriteProjectTemplate/);assert.match(client,/projectCreationRuns/);assert.match(client,/resolveProjectFeatures/);
 assert.match(surfaces,/TemplateSurface/);assert.match(surfaces,/surface-template-entry/,'Beginner Studio must expose the real template surface without replacing the Code / Workflow / Visual triad');
 assert.match(templates,/projectEngineCatalog/);assert.match(templates,/projectTemplate/);assert.match(templates,/favoriteProjectTemplate/);assert.match(templates,/projectCreationRuns/);assert.match(templates,/createTemplate/);
 assert.match(controller,/handleCreationDeepLink/);assert.match(controller,/initialTemplateId/);
 assert.match(api,/project-engine\/resolve-features/);assert.match(api,/setTemplateFavorite/);
}
