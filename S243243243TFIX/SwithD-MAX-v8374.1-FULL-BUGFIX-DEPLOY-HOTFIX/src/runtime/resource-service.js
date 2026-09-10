import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'runtime/resource-service.js',area:'runtime',role:'resource-service',version:'3200.0.0'});
export class ResourceService {
  constructor(name,repository,{authorize=null,audit=null,cache=null}={}){this.name=name;this.repository=repository;this.authorize=authorize;this.audit=audit;this.cache=cache}
  async _auth(action,ctx,input=null){if(this.authorize)await this.authorize({resource:this.name,action,ctx,input})}
  async _audit(action,ctx,data={}){await this.audit?.({resource:this.name,action,ctx,...data})}
  async create(input,ctx){await this._auth('create',ctx,input);const v=await this.repository.create(input,ctx);await this._audit('create',ctx,{id:v?.id});return v}
  createMany(items,ctx){return this.repository.createMany(items,ctx)}
  get(id,ctx){return this.getById(id,ctx)}
  async getById(id,ctx){await this._auth('read',ctx,{id});return this.repository.findById(id,ctx)}
  find(where,ctx){return this.repository.findMany({where,limit:100},ctx)}
  findOne(where,ctx){return this.repository.findOne(where,ctx)}
  findMany(options={},ctx){return this.repository.findMany(options,ctx)}
  list(options={},ctx){return this.repository.findMany({...options,limit:options.limit??100},ctx)}
  page(options={},ctx){return this.repository.page(options,ctx)}
  cursor(options={},ctx){return this.repository.cursorPage?.(options,ctx)??this.repository.page(options,ctx)}
  search(query,ctx){return this.repository.search?.(query,ctx)??this.repository.findMany({search:query,limit:50},ctx)}
  count(where={},ctx){return this.repository.count(where,ctx)}
  exists(where={},ctx){return this.repository.exists(where,ctx)}
  async update(id,patch,ctx){await this._auth('update',ctx,{id,patch});const v=await this.repository.update(id,patch,ctx);await this._audit('update',ctx,{id});return v}
  patch(id,patch,ctx){return this.update(id,patch,ctx)}
  updateMany(where,patch,ctx){return this.repository.updateMany(where,patch,ctx)}
  upsert(where,data,ctx){return this.repository.upsert(where,data,ctx)}
  async delete(id,ctx){await this._auth('delete',ctx,{id});const v=await this.repository.remove(id,ctx);await this._audit('delete',ctx,{id});return v}
  deleteMany(where,ctx){return this.repository.removeMany(where,ctx)}
  archive(id,ctx){return this.update(id,{archived:true,archivedAt:new Date().toISOString()},ctx)}
  restore(id,ctx){return this.update(id,{archived:false,archivedAt:null},ctx)}
  enable(id,ctx){return this.update(id,{enabled:true},ctx)}
  disable(id,ctx){return this.update(id,{enabled:false},ctx)}
  activate(id,ctx){return this.update(id,{active:true},ctx)}
  deactivate(id,ctx){return this.update(id,{active:false},ctx)}
  validate(input){return this.repository.validate?.(input)??{ok:true,value:input}}
  stats(ctx){return this.repository.stats?.(ctx)??{resource:this.name}}
  health(){return this.repository.health?.()??{ok:true}}
  stream(options={},ctx){return this.repository.stream?.(options,ctx)}
  watch(options={},ctx){return this.repository.watch?.(options,ctx)}
  export(options={},ctx){return this.repository.export?.(options,ctx)}
  import(data,ctx){return this.repository.import?.(data,ctx)}
  invalidate(key='*'){return this.cache?.invalidate?.(`${this.name}:${key}`)??false}
}
export class ResourceServiceRegistry {constructor({repositoryFactory,defaults={}}={}){this.repositoryFactory=repositoryFactory;this.defaults=defaults;this.services=new Map()}register(name,service){this.services.set(name,service);return service}get(name){if(!this.services.has(name)){if(!this.repositoryFactory)throw new Error(`Resource service '${name}' is not registered`);this.register(name,new ResourceService(name,this.repositoryFactory(name),this.defaults))}return this.services.get(name)}has(name){return this.services.has(name)}}
