(()=>{'use strict';
const root=document.querySelector('[data-mavrion-app]');if(!root)return;
const status=root.querySelector('[data-status]'),label=status?.querySelector('span'),dot=status?.querySelector('.dot'),btn=root.querySelector('[data-check]'),stamp=root.querySelector('[data-time]');
const set=(msg,ok=false)=>{if(label)label.textContent=msg;if(dot)dot.classList.toggle('ok',ok);if(status)status.setAttribute('aria-live','polite');};
async function check(){if(btn){btn.disabled=true;btn.textContent=document.documentElement.lang==='tr'?'Bağlantı sınanıyor…':'Testing connection…';}
set(document.documentElement.lang==='tr'?'Ana siteye bağlantı sınanıyor…':'Testing connection to the main site…');
const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
try{const response=await fetch('/?mavrion-connectivity='+Date.now(),{method:'HEAD',cache:'no-store',credentials:'same-origin',signal:controller.signal});if(!response.ok)throw new Error('HTTP '+response.status);
set(document.documentElement.lang==='tr'?'Bağlantı başarılı. Ana site bu ağ üzerinden erişilebilir.':'Connection successful. The main site is reachable over this network.',true);
if(stamp)stamp.textContent=new Date().toLocaleString(document.documentElement.lang==='tr'?'tr-TR':'en-US');
}catch(error){set(document.documentElement.lang==='tr'?'Bağlantı başarısız. Wi-Fi veya internet erişimini kontrol edin.':'Connection failed. Check Wi-Fi or internet access.',false);}
finally{clearTimeout(timer);if(btn){btn.disabled=false;btn.textContent=document.documentElement.lang==='tr'?'Bağlantıyı yeniden dene':'Test connection again';}}}
const translations=new Map([
['Application runtime','Uygulama bağlantısı'],['Runtime loaded. Static application shell is responding.','Uygulama arayüzü yüklendi.'],['Standalone page','Bağımsız sayfa'],['This route is served as a direct HTML document.','Bu adres doğrudan HTML sayfası olarak sunulur.'],['Safe by default','Varsayılan güvenlik'],['No private keys, recovery phrases, signatures or transactions are requested.','Özel anahtar, kurtarma kelimesi, imza veya işlem istenmez.'],['Provider-independent UI','Ağ sağlayıcısından bağımsız arayüz'],['The interface remains available when third-party RPC services are offline.','Üçüncü taraf RPC servisleri kapalı olsa da arayüz açılır.'],['Run local runtime check','Bağlantıyı sınayın'],['Last check:','Son kontrol:'],['← Back to MAVRION home','← MAVRION ana sayfasına dön'],['BEYOND EVERY NETWORK','HER AĞIN ÖTESİNDE'],['MAVRION NETWORK · BEYOND EVERY NETWORK','MAVRION NETWORK · HER AĞIN ÖTESİNDE']]);
const reverse=new Map([...translations].map(([a,b])=>[b,a]));
function apply(lang){document.documentElement.lang=lang;const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=walker.nextNode()){const s=n.nodeValue.trim();if(!s)continue;const v=(lang==='tr'?translations:reverse).get(s);if(v!==undefined)n.nodeValue=n.nodeValue.replace(s,v);}
const sw=document.getElementById('mavrion-app-language');if(sw)sw.querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.lang===lang));
try{localStorage.setItem('mavrion-language',lang)}catch{}}
const sw=document.createElement('div');sw.id='mavrion-app-language';sw.className='language-switch';sw.innerHTML='<button type="button" data-lang="en" aria-label="English">EN</button><button type="button" data-lang="tr" aria-label="Türkçe">TR</button>';sw.addEventListener('click',e=>{const b=e.target.closest('button[data-lang]');if(b)apply(b.dataset.lang)});document.body.appendChild(sw);
let lang='en';try{lang=localStorage.getItem('mavrion-language')==='tr'?'tr':'en'}catch{}apply(lang);
btn?.addEventListener('click',check);window.addEventListener('online',()=>set(lang==='tr'?'İnternet bağlantısı geri geldi.':'Internet connection restored.',true));window.addEventListener('offline',()=>set(lang==='tr'?'İnternet bağlantısı kesildi.':'Internet connection lost.',false));
check();
})();