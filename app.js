const $=s=>document.querySelector(s)
const modal=$('dialog'), form=$('form')
const date=new Intl.DateTimeFormat('fa-IR-u-nu-latn',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'})
const now=date.format(new Date())
const fa=s=>String(s).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d])
const digits=s=>s.replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15)
const num=x=>BigInt(x).toLocaleString('fa-IR')
const toman=x=> (x<0n?'−':'')+num((x<0n?-x:x)/10n)+(x%10n?'٫'+fa(String(x%10n).replace('-','')):'')+' تومان'
const money=x=>num(x)+' ریال<small>'+toman(x)+'</small>'
const safe=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
$('#today').textContent=new Intl.DateTimeFormat('fa-IR',{dateStyle:'full',timeZone:'Asia/Tehran'}).format(new Date())
const db=JSON.parse(localStorage.erfino||'null')||{
accounts:'بلو|سامان کوتاه مدت|سامان جاری|ویپاد|پارسیان|بانک ملی|سپه|باجت|رسالت|کیوبانک|وجه نقد'.split('|'),
income:'حقوق|اضافه‌کاری|بونس|سنوات|هدیه روز مرد|عیدی|اجاره|سود سپرده|درآمد کسب‌وکار|سود تحقق‌یافته سرمایه‌گذاری|مستمری|هدیه دریافتی|درآمد پروژه‌ای|سایر'.split('|'),
expense:'غذا و رستوران|کافه|رفت‌وآمد و بنزین|مهمان کردن|بیمه|مصرفی خودرو|تعمیرات خودرو|مصرفی موتور|تعمیرات موتور|سیگار و دخانیات|پوشاک|آرایشگاه|سوپرمارکت|ورزش و مکمل|درمان و سلامت|دانشگاه|هدیه و مناسبت|هزینه‌های مینا|خانواده|اینترنت و موبایل|اشتراک و نرم‌افزار|خانه|سفر|تفریح|کارمزد بانکی|اقساط|سایر'.split('|'),opening:[],rows:[]}
const types={expense:'هزینه',income:'درآمد',transfer:'انتقال'}
let page=0,period=2,kind='expense',editing=-1
function save(){
 try{localStorage.erfino=JSON.stringify(db)}catch{alert('ذخیره انجام نشد. فضای مرورگر را بررسی کن.');location.reload();return}
 render()
}
function balances(){
 const values=db.accounts.map((_,i)=>BigInt(db.opening[i]||0))
 for(const r of db.rows){
 values[r.bank]+=(r.kind==='income'?1n:-1n)*BigInt(r.amount)-BigInt(r.fee)
 if(r.kind==='transfer') values[r.to]+=BigInt(r.amount)
 }
 return values
}
function render(){
 $('nav').innerHTML=['خانه','گزارش‌ها','حساب‌ها','دسته‌ها'].map((s,i)=>'<button class="'+(page===i?'selected':'')+'" onclick="page='+i+';render()">'+s+'</button>').join('')
 const start=new Date()
 start.setDate(start.getDate()-(new Date(start.toLocaleString('en-US',{timeZone:'Asia/Tehran'})).getDay()+1)%7)
 const rows=db.rows.filter(r=>page!==1||[r.date===now,r.date>=date.format(start)&&r.date<=now,r.date.slice(0,7)===now.slice(0,7),true][period])
 let income=0n,expense=0n,groups=new Map()
 function add(key,value){groups.set(key,(groups.get(key)||0n)+value)}
 for(const r of rows){
 const value=BigInt(r.amount)
 if(r.kind==='income')income+=value
 if(r.kind==='expense'){expense+=value;add(db.expense[r.cat],value)}
 expense+=BigInt(r.fee)
 if(BigInt(r.fee))add('کارمزد بانکی',BigInt(r.fee))
 }
 const values=balances()
 let html=page===1?'<div class="row tabs">'+['امروز','این هفته','این ماه','همه'].map((s,i)=>'<button class="'+(period===i?'active':'')+'" onclick="period='+i+';render()">'+s+'</button>').join('')+'</div>':''
 html+='<section class="hero">'+(page===1?'خالص جریان نقدی':'موجودی کل حساب‌ها')+'<h2>'+money(page===1?income-expense:values.reduce((a,b)=>a+b))+'</h2><div class="row"><div>↙ درآمد '+(page?'':'کل')+'<br>'+money(income)+'</div><div>↗ هزینه '+(page?'':'کل')+'<br>'+money(expense)+'</div></div></section><button class="primary" onclick="openEntry()">＋ ثبت تراکنش</button>'
 if(page===1)html+='<section><h3>تفکیک هزینه‌ها</h3>'+Array.from(groups).map(([k,v])=>safe(k)+' · '+money(v)+'<progress max="100" value="'+Number(v*100n/expense)+'"></progress>').join('')+'</section>'
 if(page<2)html+='<section><h3>تراکنش‌ها</h3>'+(rows.slice().reverse().sort((a,b)=>b.date.localeCompare(a.date)).map(r=>'<div class="line row"><div><b>'+safe(r.kind==='transfer'?'انتقال به '+db.accounts[r.to]:db[r.kind][r.cat])+'</b><small>'+safe(db.accounts[r.bank])+' · '+fa(r.date)+'</small>'+safe(r.note)+'</div><div class="'+(r.kind==='income'?'plus':'')+'">'+money(BigInt(r.amount))+(+r.fee?'<small>کارمزد '+num(r.fee)+' ریال</small>':'')+'</div><button onclick="openEntry('+db.rows.indexOf(r)+')">ویرایش</button></div>').join('')||'<p>هنوز تراکنشی در این بازه ثبت نشده.</p><button onclick="page=2;render()">تنظیم موجودی اولیه حساب‌ها</button>')+'</section>'
 for(const key of page===2?['accounts']:page===3?['income','expense']:[]){
 html+='<section><div class="row"><h3>'+(types[key]||'حساب‌ها')+'</h3><button data-key="'+key+'" onclick="change(this.dataset.key)">＋ افزودن</button></div>'+db[key].map((s,i)=>'<div class="line row">'+safe(s)+(key==='accounts'?'<div>'+money(values[i])+'</div>':'')+'<button data-key="'+key+'" onclick="change(this.dataset.key,'+i+')">ویرایش</button></div>').join('')+'</section>'
 }
 $('main').innerHTML=html+'<small>اطلاعات فقط در همین مرورگر ذخیره می‌شود.</small>'
}
function change(key,i){
 const name=prompt('نام',db[key][i]||'')?.trim()
 if(!name)return
 if(db[key].some((s,j)=>s===name&&i!==j))return alert('این نام وجود دارد')
 const index=i??db[key].length
 if(key==='accounts'){
 const val=prompt('موجودی اولیه به ریال، پیش از تراکنش‌ها',db.opening[index]||'0')
 if(val===null)return
 if(!/^-?\d+$/.test(digits(val)))return alert('عدد صحیح وارد کن')
 db.opening[index]=digits(val)
 }
 db[key][index]=name
 save()
 return index
}
function options(key,index){return db[key].map((s,i)=>'<option value="'+i+'" '+(index==i?'selected':'')+'>'+safe(s)+'</option>').join('')}
function category(index){
 const key=kind==='transfer'?'accounts':kind
 $('#category').innerHTML=(kind==='transfer'?'حساب مقصد':'دسته‌بندی')+'<div class="row"><select id="cat">'+options(key,index)+'</select><button type="button" onclick="appendItem(this)">＋</button></div>'
}
function appendItem(btn){
 const sel=btn.previousElementSibling
 const key=sel.id==='bank'||kind==='transfer'?'accounts':kind
 const i=change(key)
 if(i!==undefined){$('#bank').innerHTML=options('accounts',$('#bank').value);category($('#cat').value);$('#'+sel.id).value=i}
}
function openEntry(i=-1){
 editing=i
 const r=db.rows[i]||{}
 kind=r.kind||'expense'
 form.innerHTML='<div class="row"><h3>ثبت تراکنش</h3><button type="button" onclick="modal.close()">×</button></div><select id="kind" onchange="kind=this.value;category()">'+Object.entries(types).map(([k,v])=>'<option value="'+k+'" '+(kind===k?'selected':'')+'>'+v+'</option>').join('')+'</select>مبلغ به ریال<input required id="amount" inputmode="numeric" value="'+(r.amount||'')+'"><div id="equiv"></div><div id="category"></div>حساب بانکی<div class="row"><select id="bank">'+options('accounts',r.bank)+'</select><button type="button" onclick="appendItem(this)">＋</button></div>کارمزد به ریال<input id="fee" inputmode="numeric" value="'+(r.fee||'0')+'">تاریخ شمسی<input id="day" dir="ltr" value="'+(r.date||now)+'">توضیحات<input id="note" value="'+safe(r.note||'')+'"><button class="primary">ذخیره</button>'+(i>=0?'<button class="minus" type="button" onclick="removeEntry()">حذف تراکنش</button>':'')
 category(r.to??r.cat)
 const field=$('#amount')
 field.oninput=()=>{
 const v=digits(field.value).replace(/[٬,]/g,'')
 if(/^\d+$/.test(v))field.value=num(v)
 $('#equiv').textContent=/^\d+$/.test(v)?toman(BigInt(v)):''
 }
 field.oninput()
 modal.showModal()
 field.focus()
}
function removeEntry(){if(confirm('تراکنش حذف شود؟')){db.rows.splice(editing,1);save();modal.close()}}
form.onsubmit=e=>{
 e.preventDefault()
 const read=id=>digits($(id).value).replace(/[٬,]/g,'')
 const amount=read('#amount'),fee=read('#fee')||'0',bank=+$('#bank').value,cat=+$('#cat').value
 const day=digits($('#day').value)
 if(!/^\d+$/.test(amount)||!BigInt(amount)||!/^\d+$/.test(fee))return alert('مبلغ یا کارمزد را بررسی کن')
 if(kind==='transfer'&&bank===cat)return alert('حساب مقصد را تغییر بده')
 const [y,m,d]=day.split('/').map(Number)
 const guess=Date.UTC(y+621,2,20+31*(m-1)-Math.max(m-7,0)+d-1)
 if(![-1,0,1,2].some(offset=>date.format(new Date(guess+offset*86400000))===day)||day>now)return alert('تاریخ معتبر تا امروز با قالب ۱۴۰۵/۰۱/۰۱ وارد کن')
 db.rows[editing<0?db.rows.length:editing]={kind,bank,amount,fee,date:day,note:$('#note').value,...(kind==='transfer'?{to:cat}:{cat})}
 save();modal.close()
}
render()
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js')
