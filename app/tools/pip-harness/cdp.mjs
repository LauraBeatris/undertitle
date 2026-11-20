// Minimal CDP driver: node cdp.mjs <port> <step...>
const port = process.argv[2];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toISOString().slice(11,23), ...a);
const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
const page = targets.find(t => t.type === 'page' && t.url.includes('video.html'));
if (!page) { console.log('no page', targets.map(t=>t.url)); process.exit(1); }
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0; const pending = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params={}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({id:i, method, params})); });
const js = async (expr) => { const r = await send('Runtime.evaluate', {expression: expr, userGesture: true, awaitPromise: true, returnByValue: true}); return r.result?.exceptionDetails?.exception?.description ?? r.result?.result?.value; };
const mouse = async (type, x, y, extra={}) => send('Input.dispatchMouseEvent', {type, x, y, button: 'left', clickCount: 1, ...extra});
const rect = async sel => js(`(()=>{const r=document.querySelector('${sel}').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);

for (const step of process.argv.slice(3)) {
  const [name, arg] = step.split('=');
  log('step', step);
  if (name === 'sleep') await sleep(+arg);
  else if (name === 'pip') log(await js(`document.getElementById('v').requestPictureInPicture().then(w=>w.width+'x'+w.height)`));
  else if (name === 'aspect') { const [w,h] = arg.split('x'); log(await js(`setAspect(${w},${h})`)); }
  else if (name === 'exitpip') log(await js(`document.exitPictureInPicture().then(()=>'exited')`));
  else if (name === 'docpip') log(await js(`documentPictureInPicture.requestWindow({width:480,height:270}).then(w=>{window.dp=w;w.document.body.style.background='#036';return w.innerWidth+'x'+w.innerHeight})`));
  else if (name === 'docresize') log(await js(`(()=>{dp.resizeBy(${arg});return 'resizeBy ok'})()`));
  else if (name === 'docmove') log(await js(`(()=>{dp.moveBy(${arg});return 'moveBy called'})()`));
  else if (name === 'docclose') log(await js(`(()=>{dp.close();return 'closed'})()`));
  else if (name === 'popup') log(await js(`(()=>{window.pw=window.open('about:blank','pw','popup,width=480,height=270,left=300,top=300');return !!pw})()`));
  else if (name === 'popupclose') log(await js(`(()=>{pw.close();return 'closed'})()`));
  else if (name === 'select') { const p = await rect('#s'); await mouse('mousePressed', p.x, p.y); await mouse('mouseReleased', p.x, p.y); log('select clicked'); }
  else if (name === 'esc') { await send('Input.dispatchKeyEvent', {type:'keyDown', key:'Escape', code:'Escape', windowsVirtualKeyCode:27}); await send('Input.dispatchKeyEvent', {type:'keyUp', key:'Escape', code:'Escape', windowsVirtualKeyCode:27}); }
  else if (name === 'tooltip') { const p = await rect('#b'); await mouse('mouseMoved', p.x, p.y, {button:'none'}); log('hovering'); }
  else if (name === 'notify') log(await js(`Notification.requestPermission()`));
  else if (name === 'alert') { js(`alert('heuristic test')`); log('alert opened'); }
  else if (name === 'dismiss') log((await send('Page.handleJavaScriptDialog', {accept:true})).error?.message ?? 'dismissed');
}
ws.close();
