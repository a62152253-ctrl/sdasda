import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'novalite/tenant.js',area:'novalite',role:'tenant',version:'3200.0.0'});
const headerValue=(headers,name)=>{if(!headers)return null;if(typeof headers.get==='function')return headers.get(name);const wanted=name.toLowerCase();for(const [k,v] of Object.entries(headers))if(k.toLowerCase()===wanted)return Array.isArray(v)?v[0]:v;return null};
export class TenantResolver {
  constructor({header='x-swith-tenant',resolve=null,required=true,normalize=id=>String(id).trim()}={}){this.header=header;this.resolveFn=resolve;this.required=required;this.normalize=normalize}
  async resolve(context){let id=context?.tenantId||headerValue(context?.headers,this.header)||headerValue(context?.request?.headers,this.header);if(this.resolveFn)id=await this.resolveFn(context,id);if(id!=null)id=this.normalize(id);if(this.required&&!id){const e=new Error('Tenant context missing');e.code='SWITH_TENANT_MISSING';e.status=400;throw e}return id||null}
  scope(query,tenantId,field='tenantId'){if(!tenantId)return query;return query.where(field,'==',tenantId)}
  async withTenant(context,fn){const tenantId=await this.resolve(context);return fn(tenantId)}
}
