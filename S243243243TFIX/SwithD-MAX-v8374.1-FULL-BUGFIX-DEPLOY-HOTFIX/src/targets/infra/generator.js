import {registerModule} from '../../core/module-registry.js';
registerModule(import.meta.url,{id:'targets/infra/generator.js',area:'targets',role:'generator',version:'3200.0.0'});
import {Target} from '../target.js';
import {planArchitecture} from '../../architecture/planner.js';
export class InfraTarget extends Target {
  constructor(registry=null){super('infra');this.registry=registry}
  generate(ir){const s=JSON.stringify(ir),architecture=planArchitecture(ir);return {
    'infra.manifest.json':JSON.stringify({architecture,observability:{logs:s.includes('log.'),metrics:s.includes('metric'),tracing:s.includes('trace')},queues:s.includes('queue'),schedules:s.includes('schedule'),cache:s.includes('cache'),realtime:s.includes('watch')||s.includes('socket'),extensionCapabilities:this.registry?[...this.registry.runtimeCapabilities.keys()]:[]},null,2),
    'capacity-plan.json':JSON.stringify(architecture,null,2),
    'Dockerfile':`FROM node:22-alpine\nWORKDIR /app\nCOPY server ./server\nCOPY web ./web\nCOPY database ./database\nENV NODE_ENV=production PORT=8787 SWITH_DB_FILE=/data/app.sqlite\nVOLUME [\"/data\"]\nEXPOSE 8787\nHEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD wget -qO- http://127.0.0.1:8787/health || exit 1\nCMD [\"node\",\"server/server.mjs\"]\n`,
    'compose.yml':`services:\n  app:\n    build:\n      context: ..\n      dockerfile: infra/Dockerfile\n    ports:\n      - \"8787:8787\"\n    environment:\n      PORT: 8787\n      SWITH_DB_FILE: /data/app.sqlite\n    volumes:\n      - swith_data:/data\n    restart: unless-stopped\nvolumes:\n  swith_data:\n`,
    'README.md':'# Swith Infra target\n\nFrom the `dist` directory run: `docker compose -f infra/compose.yml up --build`.\nFor multi-million-user production, replace embedded SQLite with a provider adapter and follow `capacity-plan.json`.\n'
  }}
}
