export const uuid=s=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s||'');
export function parseTag(value){let s=String(value||'').trim();try{s=new URL(s).searchParams.get('tag')||''}catch{}if(!uuid(s))throw new Error('Gebruik een geldige COMEZ-tagcode of de volledige NFC-link.');return s;}
export function usablePass(p,now=Date.now()){return !!p&&Date.parse(p.expires_at)>now&&Number(p.remaining)>0;}
export const fmtDate=s=>new Date(s).toLocaleDateString('nl-BE',{day:'numeric',month:'long',year:'numeric'});
export const qtyGroup=n=>({3:'A',4:'B',6:'C',12:'D'}[n]);
