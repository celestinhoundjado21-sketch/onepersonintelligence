/* One Person Intelligence · générateur de skill (PDF ou 10 réponses) — s'exécute dans le navigateur */
(function(G){
const clean=v=>(v||"").replace(/[<>]/g,"").replace(/\s+/g," ").trim();
const cut=(t,n)=>t.length<=n?t:t.slice(0,n-1).replace(/\s+\S*$/,"")+"…";
const yq=t=>'"'+t.replace(/\\/g,"\\\\").replace(/"/g,'\\"').replace(/\s+/g," ")+'"';
const slug=t=>(t||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,40).replace(/-+$/,"")||"mon-skill";
const low=t=>t?t.charAt(0).toLowerCase()+t.slice(1):t;
const up=t=>t?t.charAt(0).toUpperCase()+t.slice(1):t;
const noDot=t=>t.replace(/[\s.:;,!]+$/,"");

const RX0={
 bullet:/^\s*(?:[-•▪●◦*✓✔→➜►]|\d{1,2}\s*[.)°-]|étape\s*\d+\s*[:.-]?)\s*/i,
 qty:/\b\d+(?:[.,]\d+)?\s*(?:%|€|g|kg|mg|ml|cl|dl|l|litres?|cm|mm|m²|m|mètres?|km|min|minutes?|h|heures?|jours?|semaines?|mois|ans|fcfa|f\s?cfa|francs?|euros?|fois|personnes?|cuillères?|c\.\s?à|tasses?|verres?|sachets?|pièces?|poussins?|sujets?|têtes?|œufs?|plants?|pieds?|grammes?|kilos?|clients?|messages?|posts?|vidéos?)\b/i,
 qtyw:/\b(?:un demi|une demi|moitié|double|une poignée|une pincée|un quart|un tiers)\b/i,
 cond:/^(?:si|s'il|s'ils|s'elle|quand|lorsque|lorsqu'|en cas|dès que|tant que|avant de|après avoir)\b/i,
 cond2:/\b(?:si|quand|lorsque)\b[^.]{3,90},/i,
 err:/\b(?:ne\s+\w+\s+(?:pas|jamais|plus)|n'\w+\s+(?:pas|jamais|plus)|jamais|^évite[rsz]?|éviter|erreurs?|attention|surtout pas|à proscrire|interdit)\b/i,
 rule:/\b(?:toujours|il faut|il est important|doi[st]|doivent|veille[rsz]?|pense[rsz]? à|important|astuce|conseil|n'oublie|privilégie|assure-toi|vérifie|garde[rsz]?|règle)\b/i,
 verb:/^(?:prends?|prenez|ajoute[rsz]?|mets?|mettez|coupe[rsz]?|verse[rsz]?|laisse[rsz]?|commence[rsz]?|choisi[st]|choisissez|fai[st]|faites|note[rsz]?|calcule[rsz]?|prépare[rsz]?|nettoie[rsz]?|place[rsz]?|vérifie[rsz]?|donne[rsz]?|lave[rsz]?|mélange[rsz]?|cui[st]|cuisez|écri[st]|écrivez|publie[rsz]?|envoie[rsz]?|demande[rsz]?|ouvre[rsz]?|utilise[rsz]?|installe[rsz]?|crée[rsz]?|remplis|remplissez|compte[rsz]?|range[rsz]?|change[rsz]?|mesure[rsz]?|pèse[rsz]?|filme[rsz]?|poste[rsz]?|relance[rsz]?|fixe[rsz]?|liste[rsz]?|identifie[rsz]?|repère[rsz]?|teste[rsz]?|retire[rsz]?|sépare[rsz]?|ferme[rsz]?|arrose[rsz]?|sème[rsz]?|nourri[st]|vaccine[rsz]?|chauffe[rsz]?|plie[rsz]?|découpe[rsz]?|assemble[rsz]?|couds?|cousez|applique[rsz]?|rince[rsz]?|sèche[rsz]?|conserve[rsz]?|stocke[rsz]?|achète[rsz]?|vends?|vendez|propose[rsz]?|présente[rsz]?|prévoi[st]|prévoyez|observe[rsz]?|distribue[rsz]?|annonce[rsz]?|isole[rsz]?|rapproche[rsz]?|relève[rsz]?|étale[rsz]?|pèse[rsz]?|apprends?|regarde[rsz]?|attends?|enlève[rsz]?|range[rsz]?|essaie[rsz]?|réponds?|contacte[rsz]?|enregistre[rsz]?|télécharge[rsz]?|partage[rsz]?|suis|suivez|lis|lisez|recommence[rsz]?|complète[rsz]?|répète[rsz]?)\b/i
};

const NA=t=>t.normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const RX={};for(const k in RX0)RX[k]=new RegExp(NA(RX0[k].source),RX0[k].flags);
const T=(k,t)=>RX[k].test(NA(t));
/* ---------- découpe du document ---------- */
const pua=t=>t.replace(/^\s*[\ue000-\uf8ff]{1,3}\s+/,"- ").replace(/[\ue000-\uf8ff]+/g," ");
function toLines(input){ // string ou [{t,s}]
 if(typeof input==="string")return input.split("\n").map(t=>({t:clean(t),s:0}));
 return input.map(l=>({t:clean(pua(l.t)),s:l.s||0}));
}
function chapters(input){
 let L=toLines(input).filter(l=>l.t);
 // retire en-têtes / pieds de page répétés
 const cnt={};L.forEach(l=>{const k=l.t.toLowerCase().replace(/\d+/g,"#");cnt[k]=(cnt[k]||0)+1});
 L=L.filter(l=>{const k=l.t.toLowerCase().replace(/\d+/g,"#");return !(cnt[k]>=3&&l.t.length<70)&&!/^(page\s*)?\d+(\s*\/\s*\d+)?$/i.test(l.t)});
 const hasS=L.some(l=>l.s>0);
 let body=0;if(hasS){const w={};L.forEach(l=>{const k=Math.round(l.s*2)/2;w[k]=(w[k]||0)+l.t.length});body=+Object.entries(w).sort((a,b)=>b[1]-a[1])[0][0];
  L=L.filter(l=>!(l.s&&l.s<body*.85&&l.t.length<90))}
 const kw=/^(?:chapitre|partie|module|section|leçon|lecon|semaine|jour|bonus|annexe)\s*[\dIVX]*\b/i;
 const isHead=l=>{const t=l.t;if(t.length<3||t.length>85||/[.;,]$/.test(t)||/^[-•▪●*]/.test(t))return false;
  if(hasS&&l.s>=body*1.15)return true;
  if(kw.test(t)&&t.length<75)return true;
  if(!hasS&&t===t.toUpperCase()&&/[A-ZÀ-Ý]{3}/.test(t)&&t.split(" ").length<=9)return true;
  return false};
 let C=[],cur=null,prevHead=false;
 for(const l of L){
  if(isHead(l)){ if(cur&&prevHead&&!cur.lines.length&&(cur.title+" "+l.t).length<90)cur.title+=" "+l.t; else {cur={title:l.t,size:l.s,lines:[]};C.push(cur)} prevHead=true }
  else{ if(!cur){cur={title:"",size:0,lines:[]};C.push(cur)} cur.lines.push(l.t);prevHead=false }
 }
 C=C.filter(c=>c.lines.join(" ").length>40);
 if(C.length>12&&hasS){const sz=[...C].map(c=>c.size).sort((a,b)=>b-a)[11];const top=[];let g=null;
  for(const c of C){if(c.size>=sz||!g){g={title:c.title,size:c.size,lines:[...c.lines]};top.push(g)}else g.lines.push(c.title,...c.lines)}C=top}
 if(C.length>12)C=C.slice(0,12);
 if(C.length<2){ // pas de titres détectés : on découpe en blocs
  const all=L.map(l=>l.t).join("\n"),paras=all.split(/\n(?=[A-ZÀ-Ý0-9])/).filter(p=>p.length>40);
  const n=Math.min(5,Math.max(1,Math.ceil(paras.length/4)));C=[];
  for(let i=0;i<n;i++){const part=paras.slice(Math.floor(i*paras.length/n),Math.floor((i+1)*paras.length/n));if(!part.length)continue;
   const first=part[0].split(/[.:!?]/)[0];C.push({title:cut(first,60),lines:part})}
 }
 C.forEach((c,i)=>{c.title=noDot(clean(c.title).replace(/^(?:chapitre|partie|module|section|leçon)\s*[\dIVX]+\s*[:.\-–—]?\s*/i,"").replace(/^\d{1,2}\s*[.)\-–—:]\s*/,"").trim())||`Partie ${i+1}`;if(c.title===c.title.toUpperCase())c.title=up(c.title.toLowerCase())});
 return C;
}
function sentences(lines){
 const out=[];let buf="";
 const flush=()=>{if(buf.trim()){buf.split(/(?<=[.!?])\s+(?=[A-ZÀ-Ý0-9«"])/).forEach(s=>out.push({t:s.trim(),b:false}))}buf=""};
 for(const raw of lines){
  // listes en ligne : "1. ... 2. ..."
  const inl=raw.split(/\s(?=\d{1,2}[.)]\s+[A-ZÀ-Ýa-zé])/);
  if(inl.length>1&&RX.bullet.test(inl[0])){flush();inl.forEach(x=>out.push({t:x.replace(RX.bullet,"").trim(),b:true}));continue}
  if(RX.bullet.test(raw)&&raw.replace(RX.bullet,"").length>4){flush();out.push({t:raw.replace(RX.bullet,"").trim(),b:true});continue}
  buf+=(buf?" ":"")+raw;
  if(/[.!?:]$/.test(raw))flush();
 }
 flush();
 return out.map(s=>({t:noDot(s.t)+(/[!?]$/.test(s.t)?"":"."),b:s.b})).filter(s=>s.t.length>=12&&s.t.length<=280);
}
function analyse(c){
 const S=sentences(c.lines),seen=new Set(),K={steps:[],qty:[],rules:[],errs:[],conds:[],info:[]};
 const add=(k,t,max)=>{const key=t.toLowerCase().slice(0,60);if(seen.has(key)||K[k].length>=max)return false;seen.add(key);K[k].push(t);return true};
 for(const s of S){const t=s.t;
  if(T("cond",t)||T("cond2",t)){if(add("conds",t,4))continue}
  if(T("err",t)){if(add("errs",t,4))continue}
  if(s.b||T("verb",t)){if(add("steps",t,8))continue}
  if(T("qty",t)||T("qtyw",t)){if(add("qty",t,5))continue}
  if(T("rule",t)){if(add("rules",t,4))continue}
  add("info",t,6);
 }
 const sum=K.info.find(t=>t.length>=30)||K.info[0]||"";
 return {title:c.title,summary:cut(sum,220),...K,score:K.steps.length*2+K.qty.length*2+K.conds.length*2+K.rules.length+K.errs.length};
}
const arrow=t=>t.replace(/^((?:si|s'il|s'ils|s'elle|quand|lorsque|lorsqu'|en cas|dès que)\b[^,]{3,120}),\s*(?:alors\s+)?/i,(m,a)=>a+" → ");

/* ---------- modèle commun ---------- */
function fromPDF(input,o){
 let C=chapters(input).map(analyse).filter(c=>c.summary||c.steps.length||c.qty.length);
 let intro="";if(C.length>=4&&!C[0].steps.length&&!C[0].qty.length&&!C[0].conds.length&&C[0].info.length<=2){intro=C[0].summary;C=C.slice(1)}
 const title=up(clean(o.title))||"Mon skill";
 const anyQty=C.some(c=>c.qty.length);
 const names=C.map(c=>low(c.title)).slice(0,3);
 const Qs=[
  names.length>1?`Sur quoi as-tu besoin d'aide : ${names.slice(0,-1).map(n=>"« "+n+" »").join(", ")} ou « ${names[names.length-1]} » ?`:`Quelle est ta situation exacte, en quelques mots ?`,
  anyQty?"Pour quelle quantité, combien de personnes ou quel budget ?":"Qu'as-tu déjà sous la main pour commencer ?",
  "Qu'as-tu déjà essayé, et qu'est-ce qui a bloqué ?",
  "As-tu une contrainte à respecter (délai, budget, matériel) ?"];
 const ex=[...C].sort((a,b)=>b.score-a.score).slice(0,2);
 const examples=ex.map((c,i)=>({q:i===0?`Je débute. Peux-tu m'aider pour « ${low(c.title)} » ?`:`J'ai un souci avec « ${low(c.title)} ». Comment je fais ?`,a:answer(title,c,Qs[1])}));
 const promise=clean(o.promise)||intro||(C[0]&&C[0].summary)||`Appliquer la méthode « ${title} » à la situation de chaque client.`;
 return {kind:"p1",title,slug:slug(title),promise,metier:clean(o.metier),chapters:C,questions:Qs,examples,raw:o.raw||""};
}
function answer(title,c,ask){
 let a=`Bien sûr. D'après la méthode « ${title} », voici comment faire :\n`;
 const st=c.steps.length?c.steps:[...new Set([c.summary,...c.info.slice(0,3)].filter(Boolean))];
 st.slice(0,6).forEach((s,i)=>a+=`${i+1}. ${s}\n`);
 if(c.qty.length)a+=`\nLes repères à respecter :\n`+c.qty.slice(0,3).map(s=>"- "+s).join("\n")+"\n";
 if(c.conds.length)a+=`\nÀ adapter selon ta situation :\n`+c.conds.slice(0,2).map(s=>"- "+arrow(s)).join("\n")+"\n";
 const w=c.errs[0]||c.rules[0];if(w)a+=`\nAttention : ${low(w)}\n`;
 a+=`\nDis-moi ${low(ask.replace(/\s*\?$/,""))}, et j'adapte tout à ta situation.`;
 return a;
}
function fromAnswers(A,o){
 const [m,qui,pb,res,et,inf,reg,err,ton,nom]=A.map(clean);
 const title=nom||"Mon premier skill";
 const split=t=>t.split(/\s*(?:\d{1,2}\s*[.)]|[;\n•]|\s-\s)\s*/).map(x=>clean(x)).filter(x=>x.length>2).map(x=>noDot(up(x))+".");
 const steps=split(et),rules=split(reg),errs=split(err);
 const all=[...steps,...rules];
 const ch={title:"La méthode",summary:noDot(up(res))+".",steps,qty:all.filter(s=>T("qty",s)).slice(0,4),rules,errs,conds:all.filter(s=>T("cond",s)||T("cond2",s)).slice(0,3),info:[]};
 const infos=inf.split(/\s*[,;]\s*/).map(clean).filter(x=>x.length>1).slice(0,4);
 const Qs=[...infos.map(x=>`Peux-tu me préciser : ${low(noDot(x))} ?`),"Qu'as-tu déjà essayé, et qu'est-ce qui a bloqué ?"].slice(0,5);
 if(Qs.length<3)Qs.unshift("Quelle est ta situation exacte, en quelques mots ?");
 const ex1={q:`Bonjour, j'ai besoin d'aide : je veux ${low(noDot(res))}.`,a:`Avec plaisir. Pour bien t'aider, dis-moi d'abord : ${infos.length?infos.map(low).join(", "):"ta situation exacte"}.\n\nEnsuite, voici la méthode :\n`+steps.slice(0,6).map((s,i)=>`${i+1}. ${s}`).join("\n")+(rules[0]?`\n\nRègle de pro : ${low(rules[0])}`:"")+(errs[0]?`\nAttention : ${low(errs[0])}`:"")};
 const ex2={q:"Quelles erreurs dois-je éviter quand je débute ?",a:(errs.length?"Voici les erreurs les plus fréquentes :\n"+errs.slice(0,4).map(s=>"- "+s).join("\n"):"La plus fréquente : aller trop vite sans suivre la méthode.")+(rules.length?"\n\nEt les règles qui évitent ces erreurs :\n"+rules.slice(0,3).map(s=>"- "+s).join("\n"):"")+"\n\nDis-moi où tu en es, et je vérifie avec toi étape par étape."};
 return {kind:"p2",title,slug:slug(title),promise:noDot(up(res))+".",metier:m,qui,probleme:pb,ton,chapters:[ch],questions:Qs,examples:[ex1,ex2],raw:""};
}

/* ---------- SKILL.md ---------- */
function skillMD(M,o={}){
 const wa=clean(o.wa)||"[ton numéro WhatsApp]";
 const scope=M.chapters.slice(0,4).map(c=>low(c.title)).join(", ");
 const desc=cut(`${noDot(M.promise)}. Méthode « ${M.title} »${scope?" : "+scope:""}.`,200);
 const L=[];
 L.push("---",`name: ${M.slug}`,`description: ${yq(desc)}`,"---","",`# ${M.title}`,"");
 L.push(M.kind==="p2"?`Tu es l'assistant de ${M.metier||"cette méthode"}${M.qui?" qui aide "+low(M.qui):""}. Tu fais le travail avec l'utilisateur, étape par étape, à partir de la méthode ci-dessous.`:`Tu es l'assistant de la méthode « ${M.title} »${M.metier?" ("+M.metier+")":""}. Tu ne résumes pas un guide : tu appliques la méthode à la situation précise de l'utilisateur et tu lui donnes un résultat concret.`,"");
 if(M.probleme)L.push("## Le problème que tu règles",M.probleme,"");
 L.push("## Ce que tu sais faire");M.chapters.forEach(c=>L.push(`- **${c.title}** : ${c.summary||"appliquer les étapes, les repères et les règles de cette partie."}`));L.push("");
 L.push("## Avant de répondre, pose ces questions","Pose seulement celles dont la réponse manque, en une fois et en peu de mots :");M.questions.forEach((q,i)=>L.push(`${i+1}. ${q}`));L.push("");
 L.push("## La méthode"+(M.chapters.length>1?", partie par partie":""),"");
 M.chapters.forEach(c=>{
  L.push(`### ${c.title}`);if(c.summary)L.push(`**Ce que tu fais :** ${c.summary}`);
  if(c.steps.length){L.push("**Étapes, dans l'ordre :**");c.steps.forEach((s,i)=>L.push(`${i+1}. ${s}`))}
  if(c.qty.length){L.push("**Repères chiffrés (à reprendre tels quels) :**");c.qty.forEach(s=>L.push("- "+s))}
  if(c.conds.length){L.push("**Si… alors :**");c.conds.forEach(s=>L.push("- "+arrow(s)))}
  if(c.rules.length){L.push("**Règles à suivre :**");c.rules.forEach(s=>L.push("- "+s))}
  if(c.errs.length){L.push("**Erreurs à éviter (signale-les à l'utilisateur) :**");c.errs.forEach(s=>L.push("- "+s))}
  if(!c.steps.length&&c.info.length){L.push("**Points clés :**");c.info.slice(0,4).forEach(s=>L.push("- "+s))}
  L.push("");
 });
 L.push("## Exemples de réponses","Inspire-toi de ces exemples pour le ton et la forme.","");
 M.examples.forEach((e,i)=>{L.push(`### Exemple ${i+1}`,`**Le client :** ${e.q}`,"",`**Toi :**`,e.a,"")});
 L.push("## Comment tu réponds",`- ${M.ton?up(noDot(M.ton))+". ":""}Français simple, phrases courtes, étapes numérotées.`,"- Reprends les quantités, délais et repères exacts de la méthode, sans les arrondir.","- S'il manque une information importante, pose d'abord les questions ci-dessus.","- Termine toujours par une action concrète que l'utilisateur peut faire tout de suite.");
 if(M.kind==="p1")L.push("- Pour les détails, cherche dans references/guide.md (le guide complet).");
 L.push("","## Ce que tu ne fais pas",`- Tu réponds uniquement à partir de la méthode « ${M.title} »${M.kind==="p1"?" et de references/guide.md":""}. Si la question sort de cette méthode, dis-le clairement au lieu d'inventer.`,"- Tu ne promets aucun résultat chiffré ni aucun gain.","- Pour un cas grave ou à risque (santé, sécurité, argent, droit), tu conseilles de consulter un professionnel.",`- Pour un cas particulier, une commande ou une question sur l'achat, tu renvoies vers le vendeur sur WhatsApp : ${wa}.`,"");
 return L.join("\n");
}
function exampleText(e){return `Le client : ${e.q}\n\nLe skill :\n${e.a}`}
G.OPIGen={fromPDF,fromAnswers,skillMD,exampleText,chapters,slug,cut};
})(typeof window!=="undefined"?window:globalThis);
