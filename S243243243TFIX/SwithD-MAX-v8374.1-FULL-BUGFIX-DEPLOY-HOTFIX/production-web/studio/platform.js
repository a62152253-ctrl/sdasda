import {registerStudioModule} from './js/studio-registry.js';
registerStudioModule('platform.js',{area:'shell',capabilities:['diagnostics','v3200-contract']});
import {startApp} from './saas/app-controller.js';
import {initTheme} from './saas/theme.js';
initTheme();
startApp().catch(error=>{console.error(error);document.body.innerHTML=`<main style="padding:40px;font-family:system-ui;color:#fff;background:#080b10;min-height:100vh"><h1>Swith failed to start</h1><pre>${String(error?.stack||error)}</pre><a href="/login" style="color:#9c8cff">Return to sign in</a></main>`});
