/* Moteur de transformation : animation plein écran pendant que le serveur travaille.
   La fin ne se joue que lorsque le serveur a répondu ET que la durée minimale est passée. */
(function(){
const MIN=15; /* secondes avant la scène finale (+3,5 s de final) */
const base="moteur/",img=s=>{const i=new Image();i.src=base+s;return i};
const cl=v=>Math.max(0,Math.min(1,v)),seg=(t,a,b)=>cl((t-a)/(b-a)),io=p=>p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2,out=p=>1-Math.pow(1-p,3);
const back=p=>1+2.4*Math.pow(p-1,3)+1.4*Math.pow(p-1,2);
let PDF,CHIP,WH;
function charger(){if(!PDF){PDF=img("pdf.webp");CHIP=img("chip.webp");WH=img("wheel.webp")}return Promise.all([PDF,CHIP,WH].map(i=>i.decode()))}
window.OPIMoteur={
 start(){
  const prets=charger();
  const o=document.createElement("div");o.id="moteur";o.setAttribute("role","status");
  o.style.cssText="position:fixed;inset:0;z-index:9999;background:#090e2b;display:flex;align-items:center;justify-content:center;flex-direction:column;touch-action:none";
  o.innerHTML='<canvas width="720" height="1280" style="width:100%;height:100%;object-fit:contain"></canvas>';
  document.body.appendChild(o);const avant=document.body.style.overflow;document.body.style.overflow="hidden";
  const x=o.firstChild.getContext("2d");x.scale(2/3,2/3);
  let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
  const P=[...Array(110)].map(()=>({a:rnd()*6.283,r:rnd(),v:.35+rnd()*.8,w:2+rnd()*4,c:["#b98cff","#7ea6ff","#e8d9ff"][rnd()*3|0]}));
  const EX=540,EY=1110,D=900;
  let T=0,e=0,an=0,dernier=null,pret=false,fini=false,arrete=false,resoudre=null,raf=0;
  function txt(s,y,size,w,col,al,glow){if(al<=0)return;x.save();x.globalAlpha=al;x.font=w+" "+size+"px Outfit,system-ui";x.textAlign="center";x.textBaseline="middle";x.fillStyle=col;if(glow){x.shadowColor=glow;x.shadowBlur=24}x.fillText(s,540,y+(1-al)*26);x.restore()}
  function draw(t){
   const boost=io(seg(t,2.6,4.8))*(1-seg(t,6.8,8.4)),sortie=seg(t,6.3,7.9);
   let g=x.createLinearGradient(0,0,0,1920);g.addColorStop(0,"#090e2b");g.addColorStop(.55,"#0d1546");g.addColorStop(1,"#090e2b");x.fillStyle=g;x.fillRect(0,0,1080,1920);
   g=x.createRadialGradient(EX,EY,40,EX,EY,540);g.addColorStop(0,"rgba(140,80,255,"+(.34+.3*boost)+")");g.addColorStop(1,"rgba(60,40,160,0)");x.fillStyle=g;x.fillRect(0,0,1080,1920);
   x.lineCap="round";for(const p of P){const k=((p.r-e*p.v*(.05+.45*boost))%1+1)%1,r=250+k*620,a=p.a+(1-k)*(.4+1.4*boost),len=4+70*boost*(1-k);
    x.globalAlpha=.18+.7*boost*(1-k*.6);x.strokeStyle=p.c;x.lineWidth=p.w;x.beginPath();x.moveTo(EX+Math.cos(a)*r,EY+Math.sin(a)*r);x.lineTo(EX+Math.cos(a-.012)*(r+len),EY+Math.sin(a-.012)*(r+len));x.stroke()}x.globalAlpha=1;
   const pulse=1+.025*Math.sin(e*16)*boost+.05*boost;
   x.save();x.translate(EX,EY);x.scale(pulse,pulse);x.rotate(an);x.drawImage(WH,-D/2,-D/2,D,D);
   if(boost>.05){x.globalCompositeOperation="lighter";x.globalAlpha=.26*boost;x.rotate(-.09);x.drawImage(WH,-D/2,-D/2,D,D)}x.restore();
   x.save();x.globalCompositeOperation="lighter";g=x.createRadialGradient(EX,EY,0,EX,EY,150+120*boost);g.addColorStop(0,"rgba(255,235,255,"+(.5+.45*boost)+")");g.addColorStop(.3,"rgba(170,100,255,"+(.3+.3*boost)+")");g.addColorStop(1,"rgba(120,60,255,0)");x.fillStyle=g;x.fillRect(EX-300,EY-300,600,600);x.restore();
   const ai=1-seg(t,6,6.6);if(ai>0){x.save();x.globalAlpha=ai;x.beginPath();x.arc(EX,EY,80,0,7);x.fillStyle="rgba(58,30,130,.92)";x.fill();x.lineWidth=5;x.strokeStyle="#c9a6ff";x.stroke();x.font="800 76px Outfit,system-ui";x.fillStyle="#fff";x.textAlign="center";x.textBaseline="middle";x.fillText("AI",EX,EY+3);x.restore()}
   const n=30,w=PDF.width*1.12,h=PDF.height*1.12,px=540-w/2,py=330+Math.sin(e*2.2)*10*(1-seg(t,2,2.6)),sh=PDF.height/n;
   for(let i=0;i<n;i++){const d=2.3+(1-i/n)*1.5,p=io(seg(t,d,d+1.15));if(p>=1)continue;
    const sx=px+w/2,sy=py+(i+.5)*h/n,k=1-p*.96,cx=sx+(EX-sx)*p+Math.sin(p*4.71+i*.35)*150*Math.sin(p*3.14),cy=sy+(EY-sy)*p;
    x.save();x.translate(cx,cy);x.rotate(p*p*(i%2?2.2:-2.2));x.globalAlpha=1-seg(p,.8,1);x.drawImage(PDF,0,i*sh,PDF.width,sh,-w*k/2,-h/n*k/2,w*k,h/n*k+1);x.restore()}
   const fl=seg(t,6.1,6.45)*(1-seg(t,6.45,7.2));
   if(sortie>0){const sc=2.5*back(sortie),yy=EY+(760-EY)*out(sortie)+Math.sin(e*2.4)*9*seg(t,8,8.6),cw=CHIP.width*sc,ch=CHIP.height*sc;
    x.save();x.translate(540,yy);x.rotate((1-out(sortie))*-.9);x.shadowColor="#b98cff";x.shadowBlur=40;x.drawImage(CHIP,-cw/2,-ch/2,cw,ch);x.restore()}
   if(fl>0){x.save();x.globalCompositeOperation="lighter";g=x.createRadialGradient(EX,EY,0,EX,EY,200+900*seg(t,6.1,7.2));g.addColorStop(0,"rgba(255,255,255,"+fl+")");g.addColorStop(.35,"rgba(185,130,255,"+fl*.7+")");g.addColorStop(1,"rgba(120,60,255,0)");x.fillStyle=g;x.fillRect(0,0,1080,1920);x.restore()}
   txt("Le PDF est bon",150,118,800,"#fff",out(seg(t,0,.6)));
   txt("Le Skill est meilleur",265,76,700,"#b275ff",out(seg(t,7.3,7.9)),"#7c3aed");
   txt("Il lit le fichier",1650,58,700,"#fff",out(seg(t,.5,1))*(1-seg(t,2,2.4)));
   const etapes=["Lecture de ton PDF…","Extraction de ta méthode…","Assemblage de ton skill…"],k=e<7?0:e<11?1:2;
   const av=seg(t,2.5,3)*(1-seg(t,6,6.3));
   txt(etapes[k],1650,56,600,"#e8d9ff",av);
   if(av>0){x.save();x.globalAlpha=av;for(let i=0;i<3;i++){x.beginPath();x.arc(480+i*60,1750,13,0,7);x.fillStyle=i<k?"#b275ff":i===k?"rgba(232,217,255,"+(.55+.45*Math.sin(e*6))+")":"rgba(255,255,255,.18)";x.fill()}x.restore()}
   txt("L\u2019IA utilise la compétence",1640,62,700,"#fff",out(seg(t,8,8.6)));
  }
  function fin(){if(arrete)return;arrete=true;cancelAnimationFrame(raf);document.body.style.overflow=avant;o.remove()}
  function bouton(){
   const b=document.createElement("button");b.type="button";b.id="moteurVoir";b.textContent="Voir mon skill";
   b.style.cssText="position:absolute;left:50%;transform:translateX(-50%);bottom:max(28px,5vh);width:min(300px,80vw);padding:17px;border-radius:99px;border:2px solid #a874ff;background:#141a52;color:#fff;font:700 18px Outfit,system-ui;box-shadow:0 0 26px rgba(155,107,255,.55)";
   b.onclick=()=>{fin();resoudre&&resoudre()};o.appendChild(b);b.focus();
  }
  function boucle(n){
   if(arrete)return;if(dernier===null)dernier=n;const dt=Math.min(.1,(n-dernier)/1000);dernier=n;e+=dt;
   if(T<5.9)T=Math.min(5.9,T+dt);else if(pret&&e>=MIN)T=Math.min(9.6,T+dt);
   an+=(.25+4.6*io(seg(T,2.2,4.6))-4.3*io(seg(T,6.6,8.8)))*dt;
   draw(T);
   if(T>=8.8&&!fini){fini=true;bouton()}
   raf=requestAnimationFrame(boucle);
  }
  prets.then(()=>{if(!arrete)raf=requestAnimationFrame(boucle)}).catch(()=>{const r=resoudre;fin();r&&r();resoudre=null;pret=true});
  return{
   finish(){pret=true;return new Promise(r=>{if(arrete)return r();resoudre=r})},
   stop:fin
  };
 }
};
})();
