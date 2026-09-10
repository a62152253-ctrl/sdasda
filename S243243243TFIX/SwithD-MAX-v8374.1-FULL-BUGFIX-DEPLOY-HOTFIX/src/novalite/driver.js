import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'novalite/driver.js',area:'novalite',role:'driver',version:'3200.0.0'});
export class DatabaseDriver {
  async connect(){}
  async close(){}
  async health(){return {ok:true}}
  async stats(){return {}}
  async insert(){throw new Error('Not implemented')}
  async insertMany(table,rows){const out=[];for(const row of rows)out.push(await this.insert(table,row));return out}
  async find(){throw new Error('Not implemented')}
  async update(){throw new Error('Not implemented')}
  async updateMany(){throw new Error('Not implemented')}
  async remove(){throw new Error('Not implemented')}
  async removeMany(){throw new Error('Not implemented')}
  async query(){throw new Error('Not implemented')}
  async count(query){return (await this.query(query)).length}
  async exists(query){return (await this.count(query))>0}
  async begin(){}
  async commit(){}
  async rollback(){}
  async transaction(fn){await this.begin();try{const v=await fn(this);await this.commit();return v}catch(e){await this.rollback();throw e}}
}
