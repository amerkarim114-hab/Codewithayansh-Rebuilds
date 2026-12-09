const $=i=>document.getElementById(i);
$('n').oninput=e=>{let v=e.target.value.replace(/\D/g,'').slice(0,16).replace(/(.{4})/g,'$1 ').trim();e.target.value=v;$('cn').textContent=v||'1234 5678 9012 3456'};
$('h').oninput=e=>$('ch').textContent=e.target.value||'FULL NAME';
function ex(){$('ex').textContent=($('m').value||'MM')+'/'+($('y').value||'YY')}$('m').oninput=ex;$('y').oninput=ex;
$('v').onfocus=()=>$('card').classList.add('flip');$('v').onblur=()=>$('card').classList.remove('flip');$('v').oninput=e=>$('cvv').textContent='\u2022'.repeat(e.target.value.length);
$('pay').onclick=()=>{$('pay').textContent='Paid (demo)';setTimeout(()=>$('pay').textContent='Pay Now',1800)};
(async()=>{const s=(el,t,cb)=>new Promise(r=>{let i=0;const iv=setInterval(()=>{if(document.activeElement===el&&0)return;el.value=t.slice(0,++i);el.dispatchEvent(new Event('input'));if(i>=t.length){clearInterval(iv);r()}},90)});await s($('n'),'1234567890123456');await s($('h'),'Codewithayansh');await s($('m'),'01');await s($('y'),'26');$('card').classList.add('flip');$('cvv').textContent='\u2022\u2022\u2022';setTimeout(()=>$('card').classList.remove('flip'),1800)})();