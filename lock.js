/* Экран «Введите код»: доступ по личному коду. Список кодов (в виде хэшей) — в codes.json */
(function(){
  const KEY='instr_code';
  const norm=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  const hash=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
  const get=()=>{try{return localStorage.getItem(KEY)}catch(e){return null}};
  const set=v=>{try{v?localStorage.setItem(KEY,v):localStorage.removeItem(KEY)}catch(e){}};

  const css=document.createElement('style');
  css.textContent=`#lk{position:fixed;inset:0;z-index:100;background:#f2f1ee;display:flex;flex-direction:column;font:17px/1.45 Roboto,system-ui,sans-serif;color:#1b1b1b}
#lk header{background:#36745a;color:#fff;padding:14px 18px 16px}#lk h1{margin:0;font-size:22px}
#lk .bx{max-width:460px;width:100%;margin:28px auto 0;padding:0 16px}
#lk .cd{background:#fff;border-radius:22px;padding:22px 18px}
#lk h2{font-size:24px;margin:0 0 6px;line-height:1.15}#lk p{margin:0 0 14px;color:#555}
#lk input{width:100%;box-sizing:border-box;border:1px solid #c9c4ba;border-radius:12px;padding:14px;font-size:20px;letter-spacing:2px;text-transform:uppercase;text-align:center;background:#fff}
#lk input:focus-visible,#lk button:focus-visible{outline:3px solid #94592c;outline-offset:2px}
#lk button{width:100%;margin-top:12px;min-height:52px;border:0;border-radius:16px;background:#36745a;color:#fff;font:700 19px Roboto,system-ui,sans-serif;cursor:pointer}
#lk button:disabled{opacity:.6}#lk .er{color:#a33;min-height:1.4em;margin:10px 0 0;font-size:15px}#lk .ct{font-size:15px;margin-top:16px}`;
  document.head.append(css);

  let box=null;
  function show(msg){
    if(!box){
      box=document.createElement('div');box.id='lk';
      box.innerHTML=`<header><h1>Инструкции гостям</h1></header><div class="bx"><div class="cd"><h2>Введите код доступа</h2><p>Код выдаёт владелец сервиса. Его нужно ввести один раз.</p><form id="lkF"><input id="lkI" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Код" inputmode="text" aria-label="Код доступа"><button id="lkB" type="submit">Войти</button></form><p class="er" id="lkE" role="alert"></p><p class="ct" id="lkC"></p></div></div>`;
      document.body.append(box);
      box.querySelector('#lkF').addEventListener('submit',async e=>{
        e.preventDefault();
        const b=box.querySelector('#lkB'),c=norm(box.querySelector('#lkI').value);
        if(c.length<4){err('Введите код полностью');return}
        b.disabled=true;b.textContent='Проверяю…';
        const r=await check(c,true);
        b.disabled=false;b.textContent='Войти';
        if(r==='ok'){set(c);hide()}
        else err(r==='offline'?'Нет интернета. Подключитесь и попробуйте ещё раз.':'Код не подошёл. Проверьте буквы и цифры.');
      });
    }
    err(msg||'');
    if(list&&list.contact)box.querySelector('#lkC').textContent='Нет кода? '+list.contact;
    box.style.display='flex';
  }
  const err=t=>{if(box)box.querySelector('#lkE').textContent=t};
  const hide=()=>{if(box)box.style.display='none'};

  let list=null;
  async function load(){
    try{const r=await fetch('codes.json',{cache:'no-store'});if(!r.ok)throw 0;list=await r.json();if(box&&list.contact)box.querySelector('#lkC').textContent='Нет кода? '+list.contact;return true}
    catch(e){return false}
  }
  async function check(c,fresh){
    if(fresh||!list){if(!await load())return 'offline'}
    const h=await hash(list.salt+c);
    return list.codes.some(x=>x.h===h)?'ok':'bad';
  }

  (async()=>{
    const saved=get();
    if(!saved){show();load();return}
    if(!await load())return; // нет интернета — пускаем того, кто уже входил
    const r=await check(saved);
    if(r==='bad'){set(null);show('Доступ по этому коду отключён. Обратитесь к владельцу сервиса.')}
  })();
})();
