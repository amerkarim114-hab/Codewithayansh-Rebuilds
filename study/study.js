(function(){
'use strict';
function num(x){return Number(x)}
function fmt(x){
  if(!isFinite(x))return 'غير معرّف';
  if(x===0)return '0';
  var a=Math.abs(x);
  if(a>=1e5||a<1e-3){
    var e=Math.floor(Math.log10(a)),m=x/Math.pow(10,e);
    return (Math.round(m*1000)/1000)+' × 10^'+e;
  }
  return String(Math.round(x*10000)/10000);
}
function deg(t){return t*Math.PI/180}
function show(form,html){
  var r=form.parentElement.querySelector('.res');
  r.hidden=false;r.innerHTML=html;
}
function steps(sub,out){
  return '<div class="steps">'+sub+'</div><div class="out">'+out+'</div>';
}
function err(form,msg){show(form,'<div class="err">'+msg+'</div>')}

var T={
wire:function(v){
  var s=Math.sin(deg(v.th)),F=v.B*v.I*v.L*s;
  return steps('F = '+fmt(v.B)+' × '+fmt(v.I)+' × '+fmt(v.L)+' × sin('+fmt(v.th)+'°) = '+fmt(v.B)+' × '+fmt(v.I)+' × '+fmt(v.L)+' × '+fmt(s),
    'F = '+fmt(F)+' N (نيوتن)');
},
charge:function(v){
  var s=Math.sin(deg(v.th)),F=v.B*v.q*v.v*s;
  return steps('F = '+fmt(v.B)+' × '+fmt(v.q)+' × '+fmt(v.v)+' × sin('+fmt(v.th)+'°)',
    'F = '+fmt(F)+' N (نيوتن)');
},
torque:function(v){
  var s=Math.sin(deg(v.th)),t=v.B*v.I*v.A*v.N*s;
  return steps('τ = '+fmt(v.B)+' × '+fmt(v.I)+' × '+fmt(v.A)+' × '+fmt(v.N)+' × sin('+fmt(v.th)+'°)',
    'τ = '+fmt(t)+' N·m (نيوتن·متر)');
},
radius:function(v){
  if(v.B*v.q===0)return {err:'B و q يجب ألا تكونا صفرًا.'};
  var r=v.m*v.v/(v.B*v.q);
  return steps('r = ('+fmt(v.m)+' × '+fmt(v.v)+') / ('+fmt(v.B)+' × '+fmt(v.q)+')',
    'r = '+fmt(r)+' m (متر)');
},
flux:function(v){
  var c=Math.cos(deg(v.th)),p=v.B*v.A*c;
  return steps('Φ = '+fmt(v.B)+' × '+fmt(v.A)+' × cos('+fmt(v.th)+'°) = '+fmt(v.B)+' × '+fmt(v.A)+' × '+fmt(c),
    'Φ = '+fmt(p)+' Wb (ويبر)');
},
wires:function(v){
  if(v.d===0)return {err:'المسافة d يجب ألا تكون صفرًا.'};
  var mu=4*Math.PI*1e-7,fl=mu*v.I1*v.I2/(2*Math.PI*v.d),F=fl*v.L;
  return steps('F/L = (4π × 10^-7 × '+fmt(v.I1)+' × '+fmt(v.I2)+') / (2π × '+fmt(v.d)+') = '+fmt(fl)+' N/m',
    'F = '+fmt(F)+' N (نيوتن) على طول '+fmt(v.L)+' متر');
},
quad:function(v){
  if(v.a===0){
    if(v.b===0)return {err:v.c===0?'عدد لا نهائي من الحلول (a = b = 0).':'لا يوجد حل (a = b = 0 و c ≠ 0).'};
    return steps('a = 0 فيصبح: '+fmt(v.b)+'x + '+fmt(v.c)+' = 0',
      'x = '+fmt(-v.c/v.b));
  }
  var d=v.b*v.b-4*v.a*v.c;
  var sub='Δ = b² − 4ac = '+fmt(v.b*v.b)+' − '+fmt(4*v.a*v.c)+' = '+fmt(d);
  if(d>0){
    var r1=(-v.b+Math.sqrt(d))/(2*v.a),r2=(-v.b-Math.sqrt(d))/(2*v.a);
    return steps(sub+' (جذران حقيقيان مختلفان)','x₁ = '+fmt(r1)+' ، x₂ = '+fmt(r2));
  }
  if(d===0)return steps(sub+' (جذر مكرر)','x = '+fmt(-v.b/(2*v.a)));
  var re=-v.b/(2*v.a),im=Math.sqrt(-d)/(2*v.a);
  return steps(sub+' (جذران مركّبان)','x₁ = '+fmt(re)+' + '+fmt(im)+'i ، x₂ = '+fmt(re)+' − '+fmt(im)+'i');
},
sys:function(v){
  var D=v.a1*v.b2-v.a2*v.b1;
  if(D===0)return {err:'المحدد = 0: لا يوجد حل وحيد (المعادلتان متطابقتان أو متناقضتان).'};
  var x=(v.c1*v.b2-v.c2*v.b1)/D,y=(v.a1*v.c2-v.a2*v.c1)/D;
  return steps('D = '+fmt(v.a1)+'×'+fmt(v.b2)+' − '+fmt(v.a2)+'×'+fmt(v.b1)+' = '+fmt(D),
    'x = '+fmt(x)+' ، y = '+fmt(y));
},
trig:function(v){
  var r=deg(v.th),s=Math.sin(r),c=Math.cos(r);
  var t=Math.abs(c)<1e-12?'غير معرّفة (tan عند 90° أو 270°)':fmt(s/c);
  return steps('θ = '+fmt(v.th)+'° = '+fmt(r)+' rad',
    'sin = '+fmt(s)+' ، cos = '+fmt(c)+' ، tan = '+t);
}
};

document.addEventListener('submit',function(e){
  var f=e.target;
  if(!f.matches||!f.matches('.tool form'))return;
  e.preventDefault();
  var name=f.getAttribute('data-tool'),fn=T[name];
  if(!fn)return;
  var v={},bad=false;
  Array.prototype.forEach.call(f.querySelectorAll('input'),function(i){
    var n=num(i.value);
    if(i.value.trim()===''||!isFinite(n))bad=true;
    v[i.name]=n;
  });
  if(bad){err(f,'راجع القيم: كل الخانات لازم تكون أرقامًا.');return}
  var out=fn(v);
  if(out.err)err(f,out.err);else show(f,out);
});
})();
