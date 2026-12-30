// わすれな花瀬 サイト版：読みこんだ素材を手元（Cache Storage）から出す係。
// 入口のページが全部の素材を Cache に入れ、この係は game/ の中の読みこみを Cache から返す。
// 動画や音は「途中から読む」（Range）に答えないと Safari で流れないので、切り分けて返す。
const ED = 'demo2', PUB = '../demo/game/';
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const GAME = new URL('game/', self.registration.scope).href;
const MARK = new URL('__done__', self.registration.scope).href;
let memo = null, memoAt = 0;
// 読みこみが終わった（目印 __done__ のある）いちばん新しい Cache を使う
async function cur(){
  if(memo && Date.now() - memoAt < 3000) return memo;
  const ks = (await caches.keys()).filter(k => k.startsWith('hanase-' + ED + '-')).sort().reverse();
  for(const k of ks){ if(await (await caches.open(k)).match(MARK)){ memo = k; memoAt = Date.now(); return k; } }
  return null;
}
self.addEventListener('message', e => { if(e.data === 'reset') memo = null; });
async function hit(req){
  const name = await cur();
  if(!name) return null;
  const c = await caches.open(name);
  let u = req.url.split('#')[0].split('?')[0];
  if(u.endsWith('/')) u += 'index.html';
  return c.match(u);
}
function ranged(res, range){
  return res.arrayBuffer().then(buf => {
    const m = /bytes=(\d*)-(\d*)/.exec(range || '');
    const n = buf.byteLength;
    let a = m && m[1] !== '' ? +m[1] : 0, b = m && m[2] !== '' ? +m[2] : n - 1;
    if(m && m[1] === '' && m[2] !== ''){ a = Math.max(0, n - +m[2]); b = n - 1; }
    b = Math.min(b, n - 1);
    if(a >= n || a > b) return new Response(null, {status:416, headers:{'Content-Range':'bytes */' + n}});
    const h = new Headers(res.headers);
    h.set('Content-Range', 'bytes ' + a + '-' + b + '/' + n);
    h.set('Content-Length', String(b - a + 1));
    h.set('Accept-Ranges', 'bytes');
    return new Response(buf.slice(a, b + 1), {status:206, statusText:'Partial Content', headers:h});
  });
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if(req.method !== 'GET' || !req.url.startsWith(GAME)) return;
  e.respondWith((async () => {
    let r = null;
    try{ r = await hit(req); }catch(err){ console.error(err); }   // 保存した分が読めないときは、ネットから
    if(r){
      const range = req.headers.get('range');
      return range ? ranged(r, range) : r;
    }
    // 手元にない素材（小さい画面用の絵など）は、公開の置き場から
    return fetch(PUB && req.mode !== 'navigate' ? new Request(new URL(PUB, self.registration.scope).href + req.url.slice(GAME.length), {headers: req.headers}) : req);
  })());
});
