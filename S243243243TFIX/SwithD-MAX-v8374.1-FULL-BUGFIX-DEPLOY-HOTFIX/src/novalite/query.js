import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'novalite/query.js',area:'novalite',role:'query',version:'3200.0.0'});
export class Query {
  constructor(table,executor=null,countExecutor=null){this.table=table;this.executor=executor;this.countExecutor=countExecutor;this.filters=[];this.orFilters=[];this.order=[];this.limit=null;this.offset=0;this.selected=[];this.groups=[];this.havings=[];this.includes=[];this.distinctFields=[];this.searchTerm=null;this.cursor=null}
  where(field,op,value){if(arguments.length===2){value=op;op='=='}this.filters.push({field,op,value});return this}
  orWhere(field,op,value){if(arguments.length===2){value=op;op='=='}this.orFilters.push({field,op,value});return this}
  whereIn(field,values){return this.where(field,'in',values)} whereNotIn(field,values){return this.where(field,'notIn',values)} whereNull(field){return this.where(field,'null',null)} whereNotNull(field){return this.where(field,'notNull',null)} between(field,min,max){return this.where(field,'between',[min,max])}
  search(term,fields=[]){this.searchTerm={term:String(term),fields};return this}
  sort(field,dir='asc'){this.order.push({field,dir:String(dir).toLowerCase()==='desc'?'desc':'asc'});return this} orderBy(field,dir='asc'){return this.sort(field,dir)}
  select(...fields){this.selected=fields.flat();return this} include(...relations){this.includes.push(...relations.flat());return this} groupBy(...fields){this.groups.push(...fields.flat());return this} having(field,op,value){this.havings.push({field,op,value});return this} distinct(...fields){this.distinctFields.push(...fields.flat());return this}
  skip(n){this.offset=Math.max(0,Number(n)||0);return this} take(n){this.limit=Math.max(0,Number(n)||0);return this} limitTo(n){return this.take(n)}
  paginate(page=1,size=50){this.offset=Math.max(0,(Number(page)-1)*Number(size));this.limit=Math.max(1,Number(size));return this}
  cursorAfter(field,value,size=50){this.cursor={field,value,direction:'after'};this.where(field,'>',value);this.take(size);return this} cursorBefore(field,value,size=50){this.cursor={field,value,direction:'before'};this.where(field,'<',value);this.sort(field,'desc');this.take(size);return this}
  clone(){const q=new Query(this.table,this.executor,this.countExecutor);for(const [k,v] of Object.entries(this.toJSON()))q[k]=structuredClone(v);return q}
  toJSON(){return {table:this.table,filters:this.filters,orFilters:this.orFilters,order:this.order,limit:this.limit,offset:this.offset,selected:this.selected,groups:this.groups,havings:this.havings,includes:this.includes,distinctFields:this.distinctFields,searchTerm:this.searchTerm,cursor:this.cursor}}
  execute(){if(!this.executor)throw new Error(`Query '${this.table}' has no executor`);return this.executor(this)}
  all(){return this.execute()}
  async first(){const q=this.clone().take(1),rows=await q.execute();return rows[0]??null}
  async last(){const rows=await this.execute();return rows.at(-1)??null}
  async exists(){return (await this.count())>0}
  count(){return this.countExecutor?this.countExecutor(this):this.execute().then(x=>x.length)}
  then(resolve,reject){return this.execute().then(resolve,reject)} catch(reject){return this.execute().catch(reject)} finally(fn){return this.execute().finally(fn)}
}
