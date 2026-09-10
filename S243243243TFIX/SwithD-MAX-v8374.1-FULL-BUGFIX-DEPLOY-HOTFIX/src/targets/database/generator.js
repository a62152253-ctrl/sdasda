import {registerModule} from '../../core/module-registry.js';
registerModule(import.meta.url,{id:'targets/database/generator.js',area:'targets',role:'generator',version:'3200.0.0'});
import {Target} from '../target.js';
import {extractSchema} from '../../novalite/schema.js';
import {schemaToSQLite} from '../../novalite/sqlite-sql.js';
import {planArchitecture} from '../../architecture/planner.js';
export class DatabaseTarget extends Target {
  constructor(registry=null){super('database');this.registry=registry}
  generate(ir){const schema=extractSchema(ir),architecture=planArchitecture(ir);const scale=databasePlan(architecture);return {
    'schema.novalite.json':JSON.stringify({schema,extensionDrivers:this.registry?[...this.registry.novaliteDrivers.keys()]:[],language:'Swith/NovaLite v3200'},null,2),
    'schema.sqlite.sql':schemaToSQLite(schema),
    'database-plan.json':JSON.stringify(scale,null,2)
  }}
}
function databasePlan(a){const massive=['massive','planet'].includes(a.tier),large=['large','massive','planet'].includes(a.tier);return {expectedUsers:a.expectedUsers,tier:a.tier,logicalApi:'NovaLite',embeddedAdapter:'sqlite',productionAdapter:massive?'distributed-sql-or-postgres-compatible':large?'postgres-compatible':'sqlite-or-postgres-compatible',pool:{max:a.dbPool},readReplicas:a.readReplicas,sharding:{recommended:massive,preferredKey:'tenantId',strategy:'adapter-defined'},transactions:'ACID via selected driver',tenantIsolation:a.features.multiTenant?'required-by-policy':'application-defined',backups:{required:true,pointInTimeRecovery:large},migrations:{onlineStrategy:large?'expand-contract':'standard'},note:'NovaLite is the stable language API. Storage/database driver is selected per environment and must be load-tested.'}}
