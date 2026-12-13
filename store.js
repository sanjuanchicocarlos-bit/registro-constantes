/* Almacenamiento: copia local en el móvil + archivo datos.json en OneDrive (carpeta JASF).
   - Cada cambio se guarda al momento en el móvil y se sube en cuanto hay conexión y sesión.
   - Varias personas pueden anotar a la vez: antes de subir se lee el archivo de OneDrive,
     se mezclan los cambios registro a registro (gana el más reciente) y se escribe con
     If-Match (eTag). Si otro móvil escribió entre medias, OneDrive lo rechaza y se repite.
   - Los borrados se guardan como marcas (borrado:true) para que no "resuciten" al mezclar. */
const Store = (() => {
  const CFG = window.APP_CONFIG || {};
  const DEMO = !CFG.clientId || new URLSearchParams(location.search).has('demo');
  const G = 'https://graph.microsoft.com/v1.0';
  const K = { state: 'rc_state', cfg: 'rc_cfg', bk: 'rc_backup', xl: 'rc_xlsx_sig', last: 'rc_last_sync', hint: 'rc_hint' };
  const DATA = (CFG.subcarpeta || 'Registro de constantes') + '/datos.json';
  const XLSX_NAME = (CFG.subcarpeta || 'Registro de constantes') + '/Registro de constantes.xlsx';
  const SUB = CFG.subcarpeta || 'Registro de constantes';
  const empty = () => ({ app: 'registro-constantes', v: 2, registros: {}, eventos: {}, pauta_hist: {}, pauta: null, ajustes: {} });
  const ls = { get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } } };

  let st = Object.assign(empty(), ls.get(K.state, {}));
  let cfg = ls.get(K.cfg, null);
  const subs = [];
  let status = { state: DEMO ? 'demo' : 'inicio', msg: '' };
  const emit = () => subs.forEach(f => { try { f(); } catch (e) { console.error(e); } });
  const setStatus = (state, msg) => { status = { state, msg: msg || '' }; emit(); };

  /* ---------- mezcla ---------- */
  const mt = o => (o && (o.mod ?? o.modificado ?? o.creado ?? o.ts)) || 0;
  function mergeCol(a, b) { const out = Object.assign({}, a || {}); for (const id in (b || {})) { if (!out[id] || mt(b[id]) > mt(out[id])) out[id] = b[id]; } return out; }
  const pick = (a, b) => (!a ? b : !b ? a : mt(b) > mt(a) ? b : a);
  function merge(r, l) {
    r = Object.assign(empty(), r || {}); l = Object.assign(empty(), l || {});
    const aj = Object.assign({}, r.ajustes);
    for (const k in l.ajustes) aj[k] = pick(r.ajustes[k], l.ajustes[k]);
    return { app: 'registro-constantes', v: 2, registros: mergeCol(r.registros, l.registros), eventos: mergeCol(r.eventos, l.eventos),
      pauta_hist: mergeCol(r.pauta_hist, l.pauta_hist), pauta: pick(r.pauta, l.pauta), ajustes: aj };
  }
  function persist() { if (!ls.set(K.state, st)) setStatus('error', 'El móvil no tiene espacio para guardar los datos.'); }

  /* ---------- API de datos ---------- */
  const now = () => Date.now();
  function list(col) { return Object.entries(st[col] || {}).filter(([, v]) => v && !v.borrado).map(([id, v]) => Object.assign({ id }, v)); }
  function put(col, id, obj) { const o = Object.assign({}, obj); delete o.id; o.mod = now(); st[col][id] = o; persist(); emit(); sync(); return Promise.resolve(); }
  function del(col, id) { st[col][id] = { borrado: true, mod: now() }; persist(); emit(); sync(); return Promise.resolve(); }
  function getPauta() { return st.pauta && !st.pauta.borrado ? st.pauta : null; }
  function setPauta(o) { st.pauta = Object.assign({}, o, { mod: now() }); persist(); emit(); sync(); return Promise.resolve(); }
  function getAjuste(k) { return st.ajustes[k] ? st.ajustes[k].v : undefined; }
  function setAjuste(k, v) { st.ajustes[k] = { v, mod: now() }; persist(); emit(); sync(); }

  /* Importa una copia .json de la app anterior (formato 1) o de esta (formato 2). No borra nada:
     solo añade lo que falte o sea más reciente. */
  function importBackup(j) {
    let inc = empty();
    if (j && j.v === 2 && j.registros && !Array.isArray(j.registros)) inc = Object.assign(empty(), j);
    else if (j && Array.isArray(j.registros)) {
      /* admite también el formato de exportación de la base de datos de Claude: {id, data:{...}} */
      const flat = x => (x && x.data && typeof x.data === 'object' ? Object.assign({ id: x.id }, x.data) : x);
      j = Object.assign({}, j, { registros: j.registros.map(flat), eventos: (j.eventos || []).map(flat), pauta_hist: (j.pauta_hist || []).map(flat) });
      if (j.pauta && j.pauta.data) j.pauta = j.pauta.data;
      for (const r of j.registros) { if (!r || !r.id) continue; const o = Object.assign({}, r); delete o.id; inc.registros[r.id] = o; }
      for (const e of j.eventos || []) { if (!e || !e.id) continue; const o = Object.assign({}, e); delete o.id; inc.eventos[e.id] = o; }
      for (const h of j.pauta_hist || []) { if (!h || !h.id) continue; const o = Object.assign({}, h); delete o.id; inc.pauta_hist[h.id] = o; }
      if (j.pauta && Array.isArray(j.pauta.filas)) inc.pauta = { fecha: j.pauta.fecha || '', filas: j.pauta.filas, mod: 1 };
      if (j.nombre) inc.ajustes.nombre = { v: j.nombre, mod: 1 };
    } else throw new Error('formato');
    const before = Object.keys(st.registros).length;
    st = merge(st, inc); persist(); emit(); sync();
    return { registros: Object.keys(st.registros).length - before, total: list('registros').length };
  }

  /* ---------- sesión Microsoft ---------- */
  let pca = null, account = null;
  const scopes = () => (cfg && cfg.mode === 'share' ? ['Files.ReadWrite.All'] : ['Files.ReadWrite']);
  async function initAuth() {
    if (DEMO) return;
    const base = new URL('./', location.href).href;
    pca = new msal.PublicClientApplication({
      auth: { clientId: CFG.clientId, authority: CFG.authority || 'https://login.microsoftonline.com/consumers',
        redirectUri: new URL('redirect.html', base).href, postLogoutRedirectUri: base },
      cache: { cacheLocation: 'localStorage' }
    });
    await pca.initialize();
    try { const r = await pca.handleRedirectPromise(); if (r && r.account) { pca.setActiveAccount(r.account); ls.set(K.hint, r.account.username); } }
    catch (e) { console.warn(e); setStatus('error', 'No se pudo iniciar sesión. Vuelva a intentarlo.'); }
    account = pca.getActiveAccount() || pca.getAllAccounts()[0] || null;
    if (account) pca.setActiveAccount(account);
  }
  const hasAccount = () => !!account || (!DEMO && !!ls.get(K.hint, null));
  const userName = () => (account && (account.name || account.username)) || (DEMO ? 'Modo prueba' : '');
  function login() { const h = ls.get(K.hint, null); return pca.loginRedirect({ scopes: scopes(), loginHint: h || undefined, prompt: h ? undefined : 'select_account' }); }
  async function token(interactive) {
    if (account) {
      try { return (await pca.acquireTokenSilent({ scopes: scopes(), account })).accessToken; } catch (e) { console.warn('silent', e); }
    }
    if (interactive) { await pca.acquireTokenRedirect({ scopes: scopes(), loginHint: ls.get(K.hint, null) || undefined }); }
    const err = new Error('login'); err.code = 'login'; throw err;
  }
  function logout() {
    localStorage.removeItem(K.state); localStorage.removeItem(K.cfg); localStorage.removeItem(K.hint); localStorage.removeItem(K.xl); localStorage.removeItem(K.bk);
    if (pca && account) return pca.logoutRedirect({ account }); location.reload();
  }

  /* ---------- OneDrive (Microsoft Graph) ---------- */
  const enc = p => p.split('/').filter(Boolean).map(encodeURIComponent).join('/');
  const itemPath = rel => cfg.mode === 'share' ? `/drives/${cfg.driveId}/items/${cfg.itemId}:/${enc(rel)}:` : `/me/drive/root:/${enc((cfg.path || 'JASF') + '/' + rel)}:`;
  const folderPath = () => cfg.mode === 'share' ? `/drives/${cfg.driveId}/items/${cfg.itemId}` : `/me/drive/root:/${enc(cfg.path || 'JASF')}:`;
  async function gf(path, opt = {}, interactive) {
    const t = await token(interactive);
    const r = await fetch(path.startsWith('http') ? path : G + path, Object.assign({}, opt, { headers: Object.assign({ Authorization: 'Bearer ' + t }, opt.headers || {}) }));
    return r;
  }
  async function gerr(r) { let m = ''; try { m = (await r.json()).error.code; } catch (e) {} const e = new Error('graph ' + r.status + ' ' + m); e.status = r.status; e.gcode = m; return e; }
  async function ensureFolder(parentPath, name) {
    const r = await gf(parentPath + '/children', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, folder: {}, '@microsoft.graph.conflictBehavior': 'fail' }) });
    if (!r.ok && r.status !== 409) throw await gerr(r);
  }
  async function readRemote() {
    const r = await gf(itemPath(DATA) + '?select=id,eTag,size,@microsoft.graph.downloadUrl');
    if (r.status === 404) return { data: null, etag: null };
    if (!r.ok) throw await gerr(r);
    const m = await r.json();
    const d = await fetch(m['@microsoft.graph.downloadUrl'], { cache: 'no-store' });
    if (!d.ok) throw new Error('descarga ' + d.status);
    return { data: await d.json(), etag: m.eTag };
  }
  async function upload(rel, body, type, { etag, onlyNew } = {}) {
    const h = { 'Content-Type': type };
    if (etag) h['If-Match'] = etag;
    const q = onlyNew ? '?@microsoft.graph.conflictBehavior=fail' : '';
    return gf(itemPath(rel) + '/content' + q, { method: 'PUT', headers: h, body });
  }

  /* Comprueba la carpeta elegida y la guarda. arg: {mode:'own', path} o {mode:'share', link} */
  async function setFolder(arg) {
    const prev = cfg;
    try {
      if (arg.mode === 'share') {
        cfg = { mode: 'share' };
        const b64 = btoa(unescape(encodeURIComponent(arg.link.trim()))).replace(/=+$/, '').replace(/\//g, '_').replace(/\+/g, '-');
        const r = await gf('/shares/u!' + b64 + '/driveItem', { headers: { Prefer: 'redeemSharingLink' } }, true);
        if (!r.ok) throw await gerr(r);
        const it = await r.json();
        if (!it.folder) throw Object.assign(new Error('nofolder'), { status: 400 });
        cfg = { mode: 'share', driveId: it.parentReference.driveId, itemId: it.id, nombre: it.name };
      } else {
        cfg = { mode: 'own', path: (arg.path || 'JASF').replace(/^\/+|\/+$/g, '') };
        const r = await gf(folderPath(), {}, true);
        if (!r.ok) throw await gerr(r);
        cfg.nombre = (await r.json()).name;
      }
      await ensureFolder(folderPath(), SUB);
      ls.set(K.cfg, cfg); emit(); await sync(true); return { ok: true };
    } catch (e) { cfg = prev; console.warn(e); return { ok: false, status: e.status, code: e.code }; }
  }

  /* ---------- sincronización ---------- */
  let busy = false, again = false, xlBuilder = null;
  async function sync(interactive) {
    if (DEMO) { setStatus('demo'); return; }
    if (!cfg) { setStatus(account ? 'carpeta' : 'sin-sesion'); return; }
    if (!navigator.onLine) { setStatus('offline'); return; }
    if (busy) { again = true; return; }
    busy = true; setStatus('sincronizando');
    try {
      for (let i = 0; i < 5; i++) {
        const { data, etag } = await readRemote();
        const merged = merge(data, st);
        const out = JSON.stringify(merged);
        if (data && out === JSON.stringify(merge(data, null))) { st = merged; break; }
        const r = await upload(DATA, out, 'application/json', etag ? { etag } : { onlyNew: true });
        if (r.status === 412 || r.status === 409) continue; /* otro móvil escribió a la vez: repetir */
        if (!r.ok) throw await gerr(r);
        st = merged; break;
      }
      persist(); ls.set(K.last, now());
      setStatus('ok');
      afterSync().catch(e => console.warn('extra', e));
    } catch (e) {
      console.warn(e);
      if (e.code === 'login') setStatus('sin-sesion', 'Pulse «Entrar» para subir los datos a OneDrive.');
      else if (e.status === 404 || e.status === 403) setStatus('error', 'No se encuentra la carpeta en OneDrive o no tiene permiso. Revise «Ajustes».');
      else setStatus('pendiente', 'No se ha podido subir. Se reintentará solo.');
    } finally { busy = false; if (again) { again = false; setTimeout(() => sync(), 300); } }
  }
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  async function afterSync() {
    /* copia diaria automática: Registro de constantes/copias/datos_AAAA-MM-DD.json */
    if (ls.get(K.bk, '') !== today()) {
      await ensureFolder(itemPath(SUB), 'copias').catch(() => {});
      const r = await upload(SUB + '/copias/datos_' + today() + '.json', JSON.stringify(st), 'application/json', { onlyNew: true });
      if (r.ok || r.status === 409) ls.set(K.bk, today());
    }
    /* Excel con todos los datos, para abrirlo o imprimirlo desde el ordenador */
    if (xlBuilder) {
      const sig = String(mt(st.pauta)) + '|' + JSON.stringify(st.ajustes) + '|' + Object.keys(st.registros).length + '|' + Object.keys(st.eventos).length + '|' +
        Math.max(0, ...Object.values(st.registros).map(mt), ...Object.values(st.eventos).map(mt), ...Object.values(st.pauta_hist).map(mt));
      if (ls.get(K.xl, '') !== sig) {
        const r = await upload(XLSX_NAME, xlBuilder(), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        if (r.ok) ls.set(K.xl, sig); else if (r.status === 423) status.xl = 'El Excel está abierto en otro sitio: se actualizará más tarde.';
      }
    }
  }
  async function saveFile(rel, body, type) {
    if (DEMO) throw Object.assign(new Error('demo'), { code: 'demo' });
    await ensureFolder(itemPath(SUB), rel.split('/')[0]).catch(() => {});
    const r = await upload(SUB + '/' + rel, body, type);
    if (!r.ok) throw await gerr(r);
  }

  addEventListener('online', () => sync());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sync(); });
  setInterval(() => { if (document.visibilityState === 'visible') sync(); }, 120000);

  return {
    DEMO, initAuth, hasAccount, isSigned: () => !!account, userName, login, logout, sync, setFolder,
    folder: () => cfg, status: () => status, lastSync: () => ls.get(K.last, 0), lastBackup: () => ls.get(K.bk, ''),
    list, put, del, getPauta, setPauta, getAjuste, setAjuste, importBackup, exportAll: () => JSON.stringify(st, null, 1),
    onChange: f => subs.push(f), setExcelBuilder: f => { xlBuilder = f; }, saveFile, subName: SUB, _merge: merge
  };
})();
