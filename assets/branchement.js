/* Branchement de l'interface validée sur le Worker : PDF -> aperçu -> déblocage, solde et prénom. */
(function(){
"use strict";
var API="https://opi-agent-minimal.romancebergachie60.workers.dev";
var $=function(id){return document.getElementById(id)};
var LS={g:function(k){try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}},
        s:function(k,v){try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
var load=function(src){return new Promise(function(ok,non){var s=document.createElement("script");s.src=src;s.onload=ok;s.onerror=function(){s.remove();non()};document.head.appendChild(s)})};
var attendre=function(ms){return new Promise(function(r){setTimeout(r,ms)})};
function appel(m,chemin,corps){return fetch(API+chemin,{method:m,headers:corps?{"content-type":"application/json"}:{},body:corps?JSON.stringify(corps):undefined}).then(function(r){return r.json().catch(function(){return{ok:false,erreur:"réponse invalide"}})})}
var auth=function(c){return "person_id="+encodeURIComponent(c.person_id)+"&jeton="+encodeURIComponent(c.jeton)};
function el(tag,texte,classe){var e=document.createElement(tag);if(texte!=null)e.textContent=texte;if(classe)e.className=classe;return e}

/* anciens liens */
var anciens={"#p1":"#transformer","#p2":"#formation","#code":"#formation"};
function relier(){var h=anciens[location.hash];if(h){history.replaceState(null,"",location.pathname+location.search+h);dispatchEvent(new HashChangeEvent("hashchange"))}}
addEventListener("hashchange",relier);relier();

/* la recharge s'ouvre dans le même onglet */
document.querySelectorAll("[data-recharge]").forEach(function(a){a.removeAttribute("target")});

/* prénom conservé */
var champ=$("prenom");
if(champ){
  if(!champ.value&&LS.g("opi_prenom")){champ.value=LS.g("opi_prenom");champ.dispatchEvent(new Event("input"))}
  else if(champ.value)LS.s("opi_prenom",champ.value.trim());
  ["prenom","prenom-hero"].forEach(function(i){var x=$(i);if(x)x.addEventListener("input",function(){LS.s("opi_prenom",x.value.trim()||null)})});
}

/* solde réel */
var solde=0;
function afficherSolde(n){
  solde=n;var txt=n+(n>1?" transformations":" transformation");
  document.querySelectorAll(".bronze .solde").forEach(function(e){e.textContent=txt});
  document.querySelectorAll(".balance .amount").forEach(function(e){e.textContent=n});
  document.querySelectorAll(".bronze .state").forEach(function(e){e.textContent=n>0?"Bronze · Activée":"Bronze · Non activée"});
  document.querySelectorAll(".bronze").forEach(function(e){e.setAttribute("aria-label","Carte bronze One Person Intelligence, solde "+txt)});
  boutonDeblocage();
  dispatchEvent(new Event("opi-solde"));
}
async function syncServeur(){
  var c=LS.g("opi_carte");if(!c||!c.jeton)return;
  var p=LS.g("opi_panier");
  if(p&&p.cartId){
    var v=await appel("GET","/api/recharge/verifier?cart_id="+encodeURIComponent(p.cartId)+"&jeton="+encodeURIComponent(c.jeton)).catch(function(){return null});
    if(v&&(v.credite||/inconnu/.test(v.raison||"")))LS.s("opi_panier",null);
  }
  var d=await appel("GET","/api/recharge/solde?"+auth(c)).catch(function(){return null});
  if(d&&d.ok)afficherSolde(d.solde);
}

/* transformation */
var entree=$("pdf-input"),zone=$("drop-zone");
if(!entree||!zone){syncServeur();return}
var PDF=null,PRO=LS.g("opi_pro");
var lancer=el("button","Voir mon aperçu gratuit","btn btn-green btn-block");lancer.type="button";lancer.id="opi-lancer";lancer.hidden=true;
var msg=el("p","","opi-msg");msg.id="opi-msg";msg.setAttribute("role","status");
zone.after(lancer,msg);
var dire=function(t){msg.textContent=t};
var boiteApercu=document.querySelector("#view-transformer .preview");
var boiteRecharge=document.querySelector("#view-transformer [data-recharge]").parentElement;
var debloquer=el("button","Débloquer le pack · 1 transformation","btn btn-green btn-block");debloquer.type="button";debloquer.id="opi-debloquer";debloquer.hidden=true;
var msg2=el("p","","opi-msg");msg2.id="opi-msg2";msg2.setAttribute("role","status");
boiteRecharge.prepend(debloquer);boiteRecharge.after(msg2);
function boutonDeblocage(){
  if(!debloquer)return;
  var pret=!!(PRO&&PRO.id&&solde>=1);
  debloquer.hidden=!pret;
  var r=boiteRecharge.querySelector("[data-recharge]");if(r)r.hidden=pret;
}

entree.addEventListener("change",async function(){
  var f=entree.files&&entree.files[0];PDF=null;lancer.hidden=true;$("opi-qz")&&$("opi-qz").remove();
  if(!f)return;
  dire("Lecture de ton PDF…");
  try{
    await load("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js");
    pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    var doc=await pdfjsLib.getDocument({data:await f.arrayBuffer()}).promise,lignes=[];
    for(var n=1;n<=doc.numPages;n++){
      var contenu=await (await doc.getPage(n)).getTextContent(),ligne="",y=null,fin=null;
      var pousser=function(){if(ligne.trim())lignes.push(ligne.trim());ligne="";fin=null};
      contenu.items.forEach(function(it){
        var x=it.transform[4],yy=it.transform[5],h=it.height||10;
        if(y!==null&&Math.abs(yy-y)>Math.max(2,h*.5))pousser();
        if(it.str){if(ligne&&fin!==null&&x-fin>Math.max(1,h*.15)&&!/\s$/.test(ligne)&&!/^\s/.test(it.str))ligne+=" ";ligne+=it.str;fin=x+(it.width||0)}
        y=yy;if(it.hasEOL)pousser();
      });
      pousser();
    }
    var texte=lignes.join("\n");
    if(texte.replace(/\s/g,"").length<200){dire("Ce PDF ne contient presque pas de texte (PDF scanné en image ?). Essaie avec un PDF exporté depuis Word, Canva ou Google Docs.");return}
    var nom=f.name.replace(/\.pdf$/i,"").replace(/[_-]+/g," ").trim().slice(0,60);
    PDF={texte:texte,nom:nom.charAt(0).toUpperCase()+nom.slice(1)};
    $("drop-text").textContent=doc.numPages+(doc.numPages>1?" pages lues":" page lue")+" · prêt à transformer.";
    lancer.hidden=false;dire("");
  }catch(e){dire("Impossible de lire ce PDF ici. Vérifie ta connexion et réessaie.")}
});

async function carte(){
  var c=LS.g("opi_carte");if(c&&c.person_id&&c.jeton)return c;
  var d=await appel("POST","/api/carte/creer",{});
  if(!(d&&d.ok&&d.person_id&&d.jeton))throw new Error("carte non créée");
  c={person_id:d.person_id,jeton:d.jeton};LS.s("opi_carte",c);return c;
}
async function creer(corps){
  var d;
  for(var essai=0;essai<3;essai++){
    try{d=await Promise.race([appel("POST","/api/pro/creer",corps),new Promise(function(_,non){setTimeout(function(){non(new Error("délai"))},120000)})])}
    catch(e){if(essai===2)throw e;d=null}
    if(d&&(d.ok||!/non conforme|indisponible|erreur serveur/i.test(d.erreur||"")))return d;
    if(essai<2)await attendre(2000);
  }
  return d;
}
function montrerApercu(a){
  var ex=a.exemple||{};
  boiteApercu.textContent="";boiteApercu.removeAttribute("aria-label");
  var tete=el("div",null,"preview-head");tete.append(el("b",a.metier||"Ton skill"),el("span","Verrouillé","lock-tag"));
  var corps=el("div",null,"preview-body opi-apercu");
  corps.append(el("p",a.promesse||""),el("p",a.role||""),el("p","Question d'un client","blur-q"),el("p",ex.question||""),el("p","Réponse de ton skill","blur-q"),el("p",ex.reponse||""));
  var ul=el("ul");(a.sections_verrouillees||[]).forEach(function(x){ul.append(el("li","🔒 "+x))});
  var guide=el("a","Voir le guide d'installation avant d'acheter");guide.href="/guide-installation/guide-installation.pdf";
  corps.append(ul,guide);boiteApercu.append(tete,corps);
}
function questions(liste){
  $("opi-qz")&&$("opi-qz").remove();
  var z=el("div",null,"opi-champs");z.id="opi-qz";
  liste.forEach(function(q){var l=el("label",q.question),t=el("textarea");t.rows=q.cle==="etapes"?5:2;t.dataset.cle=q.cle;l.append(t);z.append(l)});
  var b=el("button","Terminer mon skill","btn btn-green btn-block");b.type="button";
  b.onclick=function(){var r={};z.querySelectorAll("textarea").forEach(function(t){r[t.dataset.cle]=t.value.trim()});
    if(r.etapes!==undefined&&r.etapes.split(/\n|;/).filter(function(x){return x.trim()}).length<3){dire("Écris au moins 3 étapes, une par ligne.");return}
    transformer(r)};
  z.append(b);msg.after(z);
  dire("Ton guide ne donne pas encore toute la méthode. Réponds à ces questions, puis on termine.");
}
async function transformer(reponses){
  if(!PDF){dire("Choisis d'abord ton PDF.");return}
  dire("Le moteur prépare ton aperçu… (cela peut prendre une minute)");lancer.disabled=true;
  var anim=window.OPIMoteur?OPIMoteur.start():null;
  try{
    var c=await carte();
    var d=await creer({person_id:c.person_id,jeton:c.jeton,texte:PDF.texte,nom:PDF.nom,promesse:"",reponses:reponses});
    if(!d.ok){dire(/non conforme/i.test(d.erreur||"")?"Le moteur est très sollicité. Touche à nouveau le bouton dans un instant : rien n'a été débité.":d.erreur||"Aperçu impossible, rien n'a été débité.");return}
    if(d.besoin==="infos"){if(anim)anim.stop();questions(d.questions);return}
    $("opi-qz")&&$("opi-qz").remove();
    var slug=PDF.nom.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"skill";
    PRO={id:d.id,slug:slug};LS.s("opi_pro",PRO);msg2.textContent="";
    if(anim)await anim.finish();
    montrerApercu(d.apercu);dire("Aperçu prêt ✓");
    await syncServeur();boutonDeblocage();
    boiteApercu.scrollIntoView({behavior:"smooth",block:"start"});
  }catch(e){dire("Connexion interrompue. Touche à nouveau le bouton : rien n'a été débité.")}
  finally{if(anim)anim.stop();lancer.disabled=false}
}
lancer.onclick=function(){$("opi-qz")&&$("opi-qz").remove();transformer()};
debloquer.onclick=async function(){
  var c=LS.g("opi_carte");debloquer.disabled=true;msg2.textContent="Déblocage en cours…";
  try{
    await load("https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"); /* avant tout débit */
    var d=await appel("POST","/api/pro/debloquer",{person_id:c.person_id,jeton:c.jeton,id:PRO.id});
    if(!d.ok){msg2.textContent=d.erreur||"Déblocage impossible, rien n'a été débité.";return}
    var z=new JSZip();Object.keys(d.pack).forEach(function(n){z.folder(PRO.slug).file(n,d.pack[n])});
    var u=URL.createObjectURL(await z.generateAsync({type:"blob"})),a=el("a");a.href=u;a.download="pack-"+PRO.slug+".zip";document.body.append(a);a.click();a.remove();
    setTimeout(function(){URL.revokeObjectURL(u)},60000);
    msg2.textContent="Pack téléchargé ✓ Regarde dans tes téléchargements.";
    await syncServeur();
  }catch(e){msg2.textContent="Connexion interrompue. Touche à nouveau le bouton : un skill déjà débloqué n'est pas redébité."}
  finally{debloquer.disabled=false}
};
/* retour après recharge : on retrouve l'aperçu déjà créé */
(async function(){
  await syncServeur();
  var c=LS.g("opi_carte");
  if(PRO&&c){var d=await appel("GET","/api/pro/apercu?id="+encodeURIComponent(PRO.id)+"&"+auth(c)).catch(function(){return null});
    if(d&&d.ok){montrerApercu(d.apercu);boutonDeblocage()}else if(d&&/introuvable|non reconnue/.test(d.erreur||"")){PRO=null;LS.s("opi_pro",null);boutonDeblocage()}}
})();
})();

/* Données en direct : Agent, bilan, compteurs et code de récupération. */
(function(){
"use strict";
var API="https://opi-agent-minimal.romancebergachie60.workers.dev";
var lire=function(c){return fetch(API+c,{cache:"no-store"}).then(function(r){return r.ok?r.json():null}).catch(function(){return null})};
var envoyer=function(c,corps){return fetch(API+c,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(corps)}).then(function(r){return r.json()}).catch(function(){return null})};
var LS={g:function(k){try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}},s:function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
function el(t,txt,c){var e=document.createElement(t);if(txt!=null)e.textContent=txt;if(c)e.className=c;return e}
var n=function(x){return Number(x||0).toLocaleString("fr-FR")};
function panneau(id,titre,lignes){
  var p=el("div",null,"panel");p.id=id;p.style.marginTop="24px";p.append(el("h2",titre));
  var l=el("div",null,"ledger");lignes.forEach(function(x){var r=el("div",null,"row"),d=el("div");d.append(el("b",x[0]),el("span",x[1]));r.append(d);l.append(r)});p.append(l);return p;
}
function poser(vue,p){var z=document.querySelector("#"+vue+" .page-body");if(!z)return;var v=document.getElementById(p.id);if(v)v.replaceWith(p);else z.append(p)}

var agentLu=false;
async function direct(){
  if(agentLu||!/^#(agent|bilan)$/.test(location.hash))return;agentLu=true;
  var r=await Promise.all([lire("/api/etat"),lire("/api/bilan")]),e=r[0],b=r[1]&&r[1].bilan;
  if(!e){agentLu=false;poser("view-agent",panneau("opi-direct","En direct",[["Lecture indisponible","Réessaie dans un instant."]]));return}
  poser("view-agent",panneau("opi-direct","En direct du serveur",[
    ["Campagnes actives",n(e.campagnes_actives)],["Dépensé",n(e.depense_fcfa)+" FCFA"],
    ["Lancement automatique",e.meta&&e.meta.ecriture_automatique?"Actif":"Désactivé"],
    ["Validation avant dépense",e.validation_humaine_obligatoire?"Obligatoire":"Non confirmée par le serveur"]]));
  if(b&&b.donnees_reelles)poser("view-bilan",panneau("opi-chiffres","Chiffres enregistrés",[
    ["Revenus",n(b.revenu_fcfa)+" FCFA"],["Dépenses publicité",n(b.depense_fcfa)+" FCFA"],["Bénéfice",n(b.benefice_fcfa)+" FCFA"],
    ["Conversations",n(b.conversations)],["Ventes",n(b.ventes)]]));
}
addEventListener("hashchange",direct);document.addEventListener("click",function(ev){if(ev.target.closest("[data-go]"))setTimeout(direct,0)});direct();

function compteurs(d){
  if(!(d.transformations>0))return;
  var z=document.getElementById("proof-live");if(!z)return;
  z.hidden=false;var inv=document.getElementById("first-invite");if(inv)inv.hidden=true;
  document.querySelectorAll("[data-count-key]").forEach(function(e){
    var but=Number(d[e.getAttribute("data-count-key")]||0),i=0,pas=Math.max(1,Math.ceil(but/40));
    (function monte(){e.textContent=n(i);if(i<but){i=Math.min(but,i+pas);setTimeout(monte,60)}})();
  });
  var f=document.getElementById("palier-fill"),but=f&&(parseInt(f.getAttribute("data-goal"),10)||10);
  if(f){f.style.width=Math.min(100,d.transformations/but*100)+"%";var c=document.getElementById("palier-count");if(c)c.textContent=n(d.transformations)+" / "+n(but)}
  poser("view-bilan",panneau("opi-transfos","Activité confirmée",[["Transformations PDF → skill",n(d.transformations)],["Cartes rechargées",n(d.cartes)],["Skills débloqués",n(d.skills)]]));
}

async function recuperation(){
  var zone=document.querySelector("#view-carte .balance");if(!zone)return;
  if(enCours){aRefaire=true;return}enCours=true;
  var carte=LS.g("opi_carte"),code=LS.g("opi_code");
  if(carte&&carte.jeton&&!(code&&code.person_id===carte.person_id)){
    var s=await lire("/api/recharge/solde?person_id="+encodeURIComponent(carte.person_id)+"&jeton="+encodeURIComponent(carte.jeton));
    if(s&&s.ok&&s.solde>0){var d=await envoyer("/api/carte/code",carte);if(d&&d.ok){code={person_id:carte.person_id,code:d.code};LS.s("opi_code",code)}}
  }
  var ancien=document.getElementById("opi-recup");
  if(ancien&&ancien.querySelector("input")===document.activeElement){enCours=false;return}
  var boite=el("div",null,"opi-champs");boite.id="opi-recup";if(ancien)ancien.replaceWith(boite);else zone.after(boite);
  if(carte&&code&&code.person_id===carte.person_id){
    var p=el("p");p.append("Ton code de récupération : ",el("b",code.code));
    boite.append(p,el("p","Note-le ou fais une capture : il rend ta carte et ton solde sur un autre téléphone.","note"));
  }
  var l=el("label","Changé de téléphone ? Entre ton code de récupération"),i=el("input"),b=el("button","Retrouver ma carte","btn btn-ghost btn-block"),m=el("p","","opi-msg");
  i.type="text";i.autocomplete="off";i.style.cssText="width:100%;box-sizing:border-box;padding:12px;border-radius:14px;border:1px solid rgba(11,19,48,.18);font:inherit;margin:6px 0 10px";b.type="button";
  b.onclick=async function(){
    var d=await envoyer("/api/carte/recuperer",{code:i.value});
    if(!(d&&d.ok)){m.textContent=(d&&d.erreur)||"Connexion interrompue, réessaie.";return}
    var actuelle=LS.g("opi_carte");
    if(actuelle&&actuelle.person_id!==d.person_id){
      var s=await lire("/api/recharge/solde?person_id="+encodeURIComponent(actuelle.person_id)+"&jeton="+encodeURIComponent(actuelle.jeton));
      if(s&&s.solde>0){m.textContent="Ce téléphone a déjà une carte avec du crédit. Écris sur WhatsApp avant de la remplacer.";return}
    }
    LS.s("opi_carte",{person_id:d.person_id,jeton:d.jeton});LS.s("opi_code",{person_id:d.person_id,code:i.value.trim().toUpperCase()});location.reload();
  };
  l.append(i);boite.append(l,b,m);
  enCours=false;if(aRefaire){aRefaire=false;recuperation()}
}
var enCours=false,aRefaire=false;
/* Ces deux fonctions ne s'affichent que si le serveur les propose. */
lire("/api/compteurs").then(function(d){if(d&&d.ok){compteurs(d);addEventListener("opi-solde",recuperation);recuperation()}});
})();
