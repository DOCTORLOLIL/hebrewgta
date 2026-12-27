// שלחו צילום: גולשים שולחים צילום לכרטיס, ואחרי אישור במסך הניהול הוא מופיע בכרטיס.
(()=>{
const SB='https://tmkerfftptzxnbejvbvp.supabase.co';
const KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRta2VyZmZ0cHR6eG5iZWp2YnZwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY4ODAyODAsImV4cCI6MjExMjQ1NjI4MH0.K33FrEkfcMTmgk7FlnnjPUrgtAIvJhmAqxU3bgDlRas';
const H={apikey:KEY,Authorization:'Bearer '+KEY};
const PAGE=(location.pathname.match(/(weapons|safes|secrets|packages)/)||[])[1];
if(!PAGE)return;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function keyOf(a){const h=a.querySelector('h3');if(!h)return null;const c=a.querySelector('.code');
  return (h.textContent.trim()+(c?' · '+c.textContent.trim():'')).slice(0,120)}
const rpc=(fn,body)=>fetch(SB+'/rest/v1/rpc/'+fn,{method:'POST',headers:{...H,'Content-Type':'application/json'},body:JSON.stringify(body)});

function addButtons(){document.querySelectorAll('article.safe').forEach(a=>{
  if(a.querySelector('.gbimg')||a.querySelector('.phbtn'))return;const k=keyOf(a);if(!k)return;
  const b=document.createElement('button');b.type='button';b.className='phbtn';b.textContent='📷 שלחו צילום';b.dataset.k=k;
  (a.querySelector('.si')||a).appendChild(b)})}

async function showApproved(){try{const r=await rpc('gta_photos_approved',{p_page:PAGE});if(!r.ok)return;const rows=await r.json();
  const by={};rows.forEach(x=>(by[x.card]=by[x.card]||[]).push(x));
  document.querySelectorAll('article.safe').forEach(a=>{const k=keyOf(a);const list=by[k];if(!list||a.querySelector('.gbimg'))return;
    const x=list[0];const src=SB+'/storage/v1/object/public/gta-photos/'+x.path;
    const f=document.createElement('figure');f.className='gbimg';
    f.innerHTML=`<a href="${src}" target="_blank" rel="noopener"><img src="${src}" alt="" loading="lazy"></a><figcaption>📷 צולם ע"י: ${esc(x.name||'גולש/ת')}</figcaption>`;
    a.classList.add('hasimg');a.insertBefore(f,a.firstChild);a.querySelector('.phbtn')?.remove()})}catch(e){}}

function resize(file){return new Promise((res,rej)=>{const img=new Image();img.onload=()=>{const m=1280,s=Math.min(1,m/Math.max(img.width,img.height));
  const c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  c.toBlob(b=>b?res(b):rej(),'image/jpeg',.85);URL.revokeObjectURL(img.src)};img.onerror=rej;img.src=URL.createObjectURL(file)})}

let dlg;
function open(k){if(!dlg){dlg=document.createElement('div');dlg.className='phdlg';document.body.appendChild(dlg);
  dlg.addEventListener('click',e=>{if(e.target===dlg||e.target.closest('.phx'))dlg.hidden=true})}
  dlg.hidden=false;
  dlg.innerHTML=`<form class="phbox"><button type="button" class="phx" aria-label="סגירה">✕</button>
  <h3>📷 שלחו צילום</h3><p class="phk">${esc(k)}</p>
  <label class="phfile">בחרו תמונה מהמשחק<input type="file" accept="image/*" required></label>
  <label>השם שיופיע בקרדיט (לא חובה)<input type="text" maxlength="40" placeholder="למשל: אבי_גיימר"></label>
  <label class="phok"><input type="checkbox" required> צילמתי את זה בעצמי ומסכים/ה שיפורסם באתר</label>
  <button class="phsend">שליחה</button><p class="phmsg" role="status"></p>
  <p class="phnote">התמונה תופיע באתר רק אחרי אישור.</p></form>`;
  const f=dlg.querySelector('form'),msg=dlg.querySelector('.phmsg'),send=dlg.querySelector('.phsend');
  f.onsubmit=async e=>{e.preventDefault();const file=f.querySelector('input[type=file]').files[0];if(!file)return;
    send.disabled=true;msg.textContent='שולח...';
    try{const blob=await resize(file);const path='p/'+crypto.randomUUID()+'.jpg';
      const up=await fetch(SB+'/storage/v1/object/gta-photos/'+path,{method:'POST',headers:{...H,'Content-Type':'image/jpeg'},body:blob});
      if(!up.ok)throw 0;
      const r=await rpc('gta_photo_submit',{p_page:PAGE,p_card:k,p_path:path,p_name:f.querySelector('input[type=text]').value});
      const st=await r.json();
      if(st===200){msg.textContent='✅ תודה! הצילום נשלח ויופיע אחרי אישור.';setTimeout(()=>dlg.hidden=true,2500)}
      else if(st===429){msg.textContent='שלחתם הרבה צילומים בשעה האחרונה. נסו שוב מאוחר יותר.';send.disabled=false}
      else throw 0}
    catch(e){msg.textContent='משהו השתבש. נסו שוב.';send.disabled=false}}}

document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.phbtn');if(b){e.preventDefault();open(b.dataset.k)}});
showApproved().then(addButtons);addButtons();
})();
