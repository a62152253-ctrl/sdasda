import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'novalite/repository.js',area:'novalite',role:'repository',version:'3200.0.0'});
import {Query} from './query.js';
export class Repository {
  constructor(driver,table,{idField='id',defaultPageSize=50,maxPageSize=500}={}){this.driver=driver;this.table=table;this.idField=idField;this.defaultPageSize=defaultPageSize;this.maxPageSize=maxPageSize}
  query(){return new Query(this.table,q=>this.driver.query(q),q=>this.driver.count(q))}
  where(...args){return this.query().where(...args)} orWhere(...args){return this.query().orWhere(...args)} whereIn(...args){return this.query().whereIn(...args)} whereNotIn(...args){return this.query().whereNotIn(...args)}
  sort(...args){return this.query().sort(...args)} select(...args){return this.query().select(...args)} include(...args){return this.query().include(...args)} searchQuery(...args){return this.query().search(...args)}
  all(){return this.query().execute()} first(){return this.query().first()} last(){return this.query().last()}
  create(data){return this.driver.insert(this.table,data)} add(data){return this.create(data)} createMany(rows){return this.driver.insertMany(this.table,rows)} addMany(rows){return this.createMany(rows)}
  findById(id){return this.driver.find(this.table,id)}
  async findOne(where={}){return (await this.findMany({where,limit:1}))[0]||null}
  async findMany({where={},sort=[],limit=100,offset=0,search=null,select=[]}={}){const q=this.query();for(const [k,v] of Object.entries(where||{}))q.where(k,v);for(const s of sort||[])q.sort(s.field||s[0],s.dir||s[1]);if(search)q.search(search.term||search,search.fields||[]);if(select.length)q.select(...select);q.skip(offset).take(Math.min(Number(limit)||100,this.maxPageSize));return q.execute()}
  async page({where={},page=1,size=this.defaultPageSize,sort=[]}={}){size=Math.min(Math.max(1,Number(size)||this.defaultPageSize),this.maxPageSize);const q=this.query();for(const [k,v] of Object.entries(where))q.where(k,v);for(const s of sort)q.sort(s.field||s[0],s.dir||s[1]);const total=await q.clone().count();q.paginate(page,size);const items=await q.execute();return {items,page:Number(page),size,total,pages:Math.ceil(total/size)}}
  async cursorPage({where={},field='id',after=null,size=this.defaultPageSize,dir='asc'}={}){const q=this.query();for(const [k,v] of Object.entries(where))q.where(k,v);q.sort(field,dir);if(after!=null)q.where(field,dir==='desc'?'<':'>',after);q.take(Math.min(size,this.maxPageSize));const items=await q.execute();return {items,nextCursor:items.length?items.at(-1)?.[field]:null}}
  count(where={}){const q=this.query();for(const [k,v] of Object.entries(where))q.where(k,v);return q.count()} async exists(where={}){return (await this.count(where))>0}
  async sum(field,where={}){return (await this.findMany({where,limit:this.maxPageSize})).reduce((n,x)=>n+Number(x?.[field]||0),0)} async avg(field,where={}){const rows=await this.findMany({where,limit:this.maxPageSize});return rows.length?rows.reduce((n,x)=>n+Number(x?.[field]||0),0)/rows.length:0} async min(field,where={}){const rows=await this.findMany({where,limit:this.maxPageSize}),v=rows.map(x=>x?.[field]).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a<b?a:b):null} async max(field,where={}){const rows=await this.findMany({where,limit:this.maxPageSize}),v=rows.map(x=>x?.[field]).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a>b?a:b):null}
  update(id,patch){return this.driver.update(this.table,id,patch)} updateMany(where,patch){return this.driver.updateMany(this.table,where,patch)}
  async upsert(where,data){const found=await this.findOne(where);return found?this.update(found[this.idField],data):this.create({...where,...data})}
  remove(id){return this.driver.remove(this.table,id)} delete(id){return this.remove(id)} removeMany(where){return this.driver.removeMany(this.table,where)} deleteMany(where){return this.removeMany(where)}
  stream(options={}){const batch=Math.min(options.batch||100,this.maxPageSize),self=this;async function* gen(){let page=1;while(true){const r=await self.page({...options,page,size:batch});for(const item of r.items)yield item;if(page>=r.pages)break;page++}}return gen()}
  health(){return this.driver.health()} stats(){return this.driver.stats()}
}
