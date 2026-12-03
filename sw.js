// No offline caching of private profiles, passwords or survey answers.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{let d={};try{d=e.data?.json()||{}}catch{}e.waitUntil(self.registration.showNotification(d.kind==='reminder'?'COMEZ · Je vragenlijst staat nog klaar':'COMEZ · Geniet van je maaltijd!',{body:d.kind==='reminder'?'Hoe was je eetmoment? Tik om je vragenlijst in te vullen.':'Je vragenlijst staat klaar. Vul ze in na het eten.',icon:new URL('icon-192.png',self.registration.scope).href,tag:d.redemption_id||'comez-meal',data:{meal:d.redemption_id}}));});
self.addEventListener('notificationclick',e=>{e.notification.close();const u=new URL('index.html',self.registration.scope);if(e.notification.data?.meal)u.searchParams.set('meal',e.notification.data.meal);e.waitUntil(self.clients.openWindow(u.href));});
