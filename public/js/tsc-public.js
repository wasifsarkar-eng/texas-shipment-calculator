(()=>{const $=(s,e=document)=>e.querySelector(s), $$=(s,e=document)=>[...e.querySelectorAll(s)];
 const weightClass=w=>{w=+w;return w<=25?'Envelope':w<=1500?'Light-Duty Cargo Van':'Max Sprinter Load'};
 const etaRange=(urgency,minutes)=>{minutes=+minutes||0;if(urgency==='hot'){let lo=12+Math.round(minutes*0.25),hi=Math.max(50,25+Math.round(minutes*0.4));return lo+' - '+hi+' Mins'}if(urgency==='same')return 'Within 4 Hours';return '8:00 AM Next Business Day'};
 const findItem=(list,id)=>(list||[]).find(x=>String(x.id)===String(id))||null;
 const isWeekend=date=>{const ts=Date.parse(date+'T00:00:00Z');if(isNaN(ts))return false;const day=new Date(ts).getUTCDay();return day===0||day===6};
 const isHoliday=(date,holidays)=>(holidays||[]).some(h=>h.date===date);
 const isNightTime=(time,s)=>{const toMin=t=>{const m=/^(\d{2}):(\d{2})/.exec(t||'');return m?(+m[1]*60+ +m[2]):null};const t=toMin(time),start=toMin(s.night_start),end=toMin(s.night_end);if(t===null||start===null||end===null)return false;return start<=end?(t>=start&&t<end):(t>=start||t<end)};
 const pickVehicle=(weight,cargo,serviceIds,vehicles,servicesList)=>{let required=cargo.vehicle||'';serviceIds.forEach(id=>{const svc=findItem(servicesList,id);if(svc&&svc.vehicle)required=svc.vehicle});return (vehicles||[]).find(v=>weight<=+v.max&&(!required||v.id===required))||null};
 function computeQuote(d,serviceIds){
  const s=tscData.settings;
  const origin=d.origin,destination=d.destination;
  const weight=Math.max(0,parseInt(d.weight,10)||0);
  const cargo=findItem(tscData.cargo,d.cargo);
  const urgency=findItem(tscData.urgencies,d.urgency);
  const cargoMax=cargo&&cargo.max!=null&&cargo.max!==''?+cargo.max:Infinity;
  if(!origin||!destination||!cargo||!urgency||weight<+s.weight_min||weight>+s.weight_max||weight>cargoMax)
   throw new Error('Please complete the calculator with valid shipment details.');
  const route=tscData.routes[origin+'-'+destination];
  if(!route)throw new Error('No route distance is configured. Add a flat-rate route distance or configure Google Maps.');
  if(route.miles>+urgency.max_distance)throw new Error('That delivery urgency is unavailable for this route.');
  const vehicle=pickVehicle(weight,cargo,serviceIds,tscData.vehicles,tscData.services);
  if(!vehicle)throw new Error('No eligible vehicle is available for this shipment.');
  const cargoBillableMiles=Math.max(0,route.miles-(+cargo.included_miles||0));
  const b={};
  b['Base dispatch fee']=+s.dispatch_fee;
  b['Distance charge']=route.miles*(+s.global_per_mile+ +vehicle.mile);
  b['Cargo classification fee']=+cargo.fixed;
  b['Cargo mileage charge']=cargoBillableMiles*+cargo.mile;
  b['Vehicle base fee']=+vehicle.base;
  b['Delivery urgency']=+urgency.flat;
  serviceIds.forEach(id=>{const x=findItem(tscData.services,id);if(x)b[x.name]=+x.flat+route.miles*+x.mile+weight*+x.pound});
  const waitBillable=Math.max(0,(parseInt(d.wait_minutes,10)||0)-+s.wait_grace_minutes);
  if(waitBillable>0)b['Wait time fee']=waitBillable*+s.wait_rate_per_minute;
  if(d.pickup_date){
   const offHours=isWeekend(d.pickup_date)||isHoliday(d.pickup_date,tscData.holidays)||(d.pickup_time&&isNightTime(d.pickup_time,s));
   if(offHours)b['Off-hours / weekend / holiday surcharge']=Math.max(1,Math.ceil(route.minutes/60))*+s.off_hours_rate;
  }
  const subtotal=Object.values(b).reduce((a,c)=>a+c,0);
  if(+urgency.percent)b['Urgency percentage']=subtotal*+urgency.percent/100;
  let total=Math.max(+s.global_minimum,Object.values(b).reduce((a,c)=>a+c,0));
  total*=1+ +s.tax/100;
  let breakdown=b;
  if(route.flat_price!=null){total=+route.flat_price;breakdown={'Configured flat-rate route':total}}
  total=Math.round(total/+s.rounding)*+s.rounding;
  return {total,breakdown,route,vehicle:vehicle.name,services:serviceIds,cargo:cargo.name,urgency:urgency.name,weight};
 }
 $$('.tsc-wrap').forEach(w=>{const f=$('.tsc-form',w),q=$('.tsc-quote',w),modal=$('.tsc-modal',w),sf=$('.tsc-schedule-form',w),range=$('[type=range]',f),number=$('.tsc-number',f);
 const payload=()=>Object.fromEntries(new FormData(f).entries());
 const update=()=>{let d=payload();if(!d.origin||!d.destination)return;const serviceIds=$$('[name="services[]"]:checked',f).map(x=>x.value);try{const data=computeQuote(d,serviceIds);q.querySelector('.tsc-price').textContent=tscData.settings.symbol+Number(data.total).toLocaleString();q.querySelector('.tsc-flat').textContent=d.origin===d.destination?'Local same-hub estimate — final rate confirmed at dispatch.':'Estimated quote — final rate confirmed at dispatch.';$('[data-field=vehicle]',q).textContent=data.vehicle;$('[data-field=eta]',q).textContent=etaRange(d.urgency,data.route.minutes);let b=$('.tsc-breakdown',q);b.innerHTML=tscData.settings.breakdown==='total'?'':Object.entries(data.breakdown).map(([n,v])=>'<div><span>'+n+'</span><b>'+tscData.settings.symbol+Number(v).toFixed(2)+'</b></div>').join('');$('.tsc-schedule',q).disabled=false;}catch(e){q.querySelector('.tsc-flat').textContent=e.message;q.querySelector('.tsc-price').textContent='—';}};
 $('output',f).textContent=range.value+' lbs ('+weightClass(range.value)+')';
 range.addEventListener('input',()=>{number.value=range.value;$('output',f).textContent=range.value+' lbs ('+weightClass(range.value)+')'});number.addEventListener('change',()=>{range.value=Math.max(+range.min,Math.min(+range.max,+number.value||+range.min));number.value=range.value;$('output',f).textContent=range.value+' lbs ('+weightClass(range.value)+')';update()});f.addEventListener('change',update);$$('.tsc-options button',f).forEach(b=>b.addEventListener('click',()=>{let box=b.parentElement;$$('button',box).forEach(x=>x.classList.remove('is-active'));b.classList.add('is-active');$('[name='+(box.classList.contains('tsc-cargo')?'cargo':'urgency')+']',f).value=b.dataset.value;update()}));$('.tsc-schedule',q).addEventListener('click',()=>modal.showModal());modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});sf.addEventListener('submit',async e=>{e.preventDefault();let body=new URLSearchParams(new FormData(sf));Object.entries(payload()).forEach(([k,v])=>body.append(k,v));$$('[name="services[]"]:checked',f).forEach(x=>body.append('services[]',x.value));body.append('action','tsc_schedule');body.append('nonce',tscData.nonce);let btn=$('.tsc-submit',sf);btn.disabled=true;try{let r=await fetch(tscData.ajax,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body}),j=await r.json();if(!j.success)throw Error(j.data.message);sf.innerHTML='<h3>Request received</h3><p>Your reference number is <strong>'+j.data.reference+'</strong>.</p><button value="close">Close</button>'}catch(x){$('.tsc-modal-message',sf).textContent=x.message;btn.disabled=false}});update()})})();
