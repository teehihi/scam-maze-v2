const route = '/map-editor/';
const cookie = '__Secure-scammaze_editor';
const lifetime = 4 * 60 * 60;
const encode = (s) => new TextEncoder().encode(s);
const safety = {
  'Cache-Control': 'private, no-store',
  'Referrer-Policy': 'same-origin',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
  'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
};
const reply = (body, status=200, headers={}) => new Response(body,{status,headers:{...safety,...headers}});
const redirect = (target, headers={}) => reply(null,303,{Location:target,...headers});
const page = (message='') => '<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>SCAMMAZE v2 · Admin</title><style>html{color-scheme:dark;background:#111818;color:#e6f0ee;font:17px system-ui}body{min-height:88vh;display:grid;place-items:center;margin:1rem}main{width:min(24rem,100%);box-sizing:border-box;background:#1a2524;border:1px solid #3b504a;padding:1.6rem;border-radius:.8rem}small{color:#8fd3b9}h1{font-size:1.65rem;margin:.6rem 0}p{color:#b9c9c4}label,input,button{display:block;font:inherit;box-sizing:border-box;width:100%;margin-top:.65rem}input,button{padding:.75rem;border-radius:.45rem;border:1px solid #50675f}button{background:#96dabb;color:#10241b;font-weight:700}strong{color:#ffb5a6}</style><main><small>SCAMMAZE v2 · Bản thử riêng</small><h1>Mở bàn chỉnh bản đồ</h1><p>Chỉnh 2D/3D và lưu bản nháp trên máy này.</p><form method="post" action="/map-editor/unlock"><label for="pin">Mã admin</label><input id="pin" name="pin" type="password" inputmode="numeric" autocomplete="current-password" maxlength="32" required><button type="submit">Mở bản đồ</button></form>' + (message ? '<p role="alert"><strong>'+message+'</strong></p>' : '') + '</main></html>';
const html = (message,status) => reply(page(message),status,{'Content-Type':'text/html; charset=utf-8'});
const now = () => Math.floor(Date.now() / 1000);
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
const unb64 = (str) => Uint8Array.from(atob(str.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
const key = (secret) => crypto.subtle.importKey('raw',encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
const backoff = new Map();
export function handler(assets) {
  return async function fetch(req,env) {
    const url = new URL(req.url);
    if ((url.pathname==='/'||url.pathname==='/map-editor')&& req.method==='GET') return redirect(route);
    if (!url.pathname.startsWith(route)) return reply('Not found',404);
    if (!env?.MAP_EDITOR_ADMIN_PIN || (env.MAP_EDITOR_SESSION_KEY?.length??0)<32) return reply('Map editor is not configured.',503);
    const visitor=req.headers.get('oai-authenticated-user-id')??'';
    if(env.MAP_EDITOR_REQUIRE_IDENTITY==='1' && !visitor) return reply('Sign-in required.',403);
    const signing = await key(env.MAP_EDITOR_SESSION_KEY);
    if (url.pathname===route+'unlock' && req.method==='POST') {
      const origin=req.headers.get('origin');
      const fetchSite=req.headers.get('sec-fetch-site');
      // iOS WebKit may send an opaque Origin for a same-origin form navigation.
      // Only trust the browser-controlled same-origin fetch metadata in that case.
      const sameOrigin=fetchSite!=='cross-site' && (origin===url.origin || (origin==='null' && fetchSite==='same-origin' && req.headers.get('sec-fetch-mode')==='navigate'));
      if (!sameOrigin || !(req.headers.get('content-type')??'').startsWith('application/x-www-form-urlencoded')) return reply('Forbidden',403);
      const attemptKey=visitor||'local';
      const prev=backoff.get(attemptKey)??{until:0,count:0};
      if(prev.until>now() && prev.count>=5) return html('Thử lại sau vài phút.',429);
      const reader=req.body?.getReader();
      let body='';
      if(reader) {
        const decoder=new TextDecoder();
        for(;;){const {done,value}=await reader.read();if(done)break;body+=decoder.decode(value,{stream:true});if(body.length>128){await reader.cancel();return reply('Request too large',413);}}
        body+=decoder.decode();
      }
      const pin = new URLSearchParams(body).get('pin')??'';
      const signature=await crypto.subtle.sign('HMAC',signing,encode('pin:'+env.MAP_EDITOR_ADMIN_PIN));
      if (!await crypto.subtle.verify('HMAC',signing,signature,encode('pin:'+pin))) {
        if(backoff.size>1000) for(const [k,v] of backoff)if(v.until<=now())backoff.delete(k);
        backoff.set(attemptKey,{until:now()+180,count:prev.until>now()?prev.count+1:1});
        return html('Mã chưa đúng.',401);
      }
      backoff.delete(attemptKey);
      const expires=String(now()+lifetime);
      const mac=b64(await crypto.subtle.sign('HMAC',signing,encode('session:'+expires+':'+visitor)));
      return redirect(route,{'Set-Cookie':cookie+'='+expires+'.'+mac+'; Path='+route+'; Max-Age='+lifetime+'; Secure; HttpOnly; SameSite=Strict'});
    }
    if (req.method!=='GET' && req.method!=='HEAD') return reply('Method not allowed',405);
    const val=(req.headers.get('cookie')??'').split(';').map(p=>p.trim()).find(s=>s.startsWith(cookie+'='))?.slice(cookie.length+1)??'';
    const match=/^(\d{1,12})\.([A-Za-z0-9_-]{43})$/.exec(val);
    const authorized=match && Number(match[1])>now() && await crypto.subtle.verify('HMAC',signing,unb64(match[2]),encode('session:'+match[1]+':'+visitor));
    if (!authorized) return url.pathname===route ? html('',200) : reply('Unauthorized',401);
    const asset=assets.get(url.pathname.slice(route.length)||'map-editor.html');
    if (!asset) return reply('Not found',404);
    return reply(req.method==='HEAD'?null:asset.binary?Uint8Array.from(atob(asset.body),c=>c.charCodeAt(0)):asset.body,200,{'Content-Type':asset.type});
  };
}
