/* Shared locale selection and presentation-only translations. No network service. */
(()=>{
 'use strict';
 const catalog=window.AM_LOCALES, names={en:'English',de:'Deutsch',es:'Español',fr:'Français',pl:'Polski'};
 const key='am-language', supported=Object.keys(names).sort((a,b)=>names[a].localeCompare(names[b],'en'));
 const normalize=value=>{const code=String(value||'').toLowerCase().split('-')[0];return supported.includes(code)?code:null};
 const system=()=>Array.from(navigator.languages||[navigator.language]).map(normalize).find(Boolean)||'en';
 let saved=null;try{saved=normalize(localStorage.getItem(key))}catch{}
 const carried=normalize(new URLSearchParams(location.search).get('lang'));
 let language=carried||saved||system(), remembered=Boolean(saved)&&(!carried||saved===carried);
 const translate=(source)=>catalog[language]?.[source]??catalog.en[source]??source;
 window.uiText=translate;
 window.uiMessage=(key,values={})=>translate(key).replace(/\{([A-Za-z]+)\}/g,(token,name)=>Object.hasOwn(values,name)?String(values[name]):token);
 window.uiLanguage=()=>language;
 window.uiNumber=(value,options={})=>new Intl.NumberFormat(language,options).format(value);
 window.uiPercent=(value,digits=1)=>uiNumber(value/100,{style:'percent',minimumFractionDigits:digits,maximumFractionDigits:digits});
 const monthNames=['January','February','March','April','May','June','July','August','September','October','November','December'];
 window.uiEventName=(name,short=false)=>{
  const match=String(name??'').match(/^([A-Za-z]+) (\d{4})$/);
  const month=match?monthNames.indexOf(match[1]):-1;
  if(month<0)return String(name??'');
  if(language==='en'&&!short)return String(name);
  if(language==='en'&&short)return match[1].slice(0,3)+' ’'+match[2].slice(2);
  return new Intl.DateTimeFormat(language,{month:short?'short':'long',year:short?'2-digit':'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(Number(match[2]),month,1)));
 };
 window.uiRecordedScope=(events)=>{
  const n=events.length, count=new Intl.NumberFormat(language).format(n);
  const form=new Intl.PluralRules(language).select(n);
  const labels={en:{one:'recorded event',other:'recorded events'},de:{one:'erfasstes Event',other:'erfasste Events'},es:{one:'evento registrado',other:'eventos registrados'},fr:{one:'événement enregistré',other:'événements enregistrés'},pl:{one:'zarejestrowane wydarzenie',few:'zarejestrowane wydarzenia',many:'zarejestrowanych wydarzeń',other:'zarejestrowanego wydarzenia'}};
  const text=count+' '+(labels[language][form]||labels[language].other);
  if(!n)return text;
  const first=events[0].name,last=events.at(-1).name;
  return text+' · '+uiEventName(first)+(first===last?'':' – '+uiEventName(last));
 };
 const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function crossDocumentLinks(){
  document.querySelectorAll('a[data-locale-link]').forEach(a=>{
   const url=new URL(a.dataset.localeLink||a.getAttribute('href'),location.href);
   if(url.origin!==location.origin)return;
   if(!remembered&&language!==system())url.searchParams.set('lang',language);
   else url.searchParams.delete('lang');
   a.setAttribute('href',url.pathname+url.search+url.hash);
  });
 }
 // Only elements explicitly marked by authored UI templates are localized.
 // Raw names, values, identities and analytical keys are never scanned or rewritten.
 const markerSelector='[data-ui-text],[data-ui-label],[data-ui-placeholder],[data-ui-title]';
 function localizeMarked(root){
  if(!root.querySelectorAll)return;
  const elements=[...(root.matches?.(markerSelector)?[root]:[]),...root.querySelectorAll(markerSelector)];
  for(const el of elements){
   if(el.dataset.uiText!==undefined){const t=translate(el.dataset.uiText);if(el.textContent!==t)el.textContent=t}
   for(const [data,attr] of [['uiLabel','aria-label'],['uiPlaceholder','placeholder'],['uiTitle','title']]){
    if(el.dataset[data]!==undefined){const t=translate(el.dataset[data]);if(el.getAttribute(attr)!==t)el.setAttribute(attr,t)}
   }
  }
 }
 function apply(){
  document.documentElement.lang=language;
  document.documentElement.dataset.locale=language;
  localizeMarked(document);
  const control=document.getElementById('languageControl');
  if(control){
   control.querySelector('.language-code').textContent=language.toUpperCase();
   control.querySelector('summary').setAttribute('aria-label',translate('Language')+': '+names[language]);
   control.querySelectorAll('[name="site-language"]').forEach(r=>r.checked=r.value===language);
   control.querySelector('[name="remember-language"]').checked=remembered;
  }
  const notice=document.getElementById('localizationNotice');
  if(notice)notice.hidden=language==='en';
  // Static legal documents declare their available language versions explicitly.
  // Never claim an untranslated legal document is available in the selected language.
  const sections=[...document.querySelectorAll('[data-legal-language]')];
  if(sections.length){
   const selected=sections.find(el=>el.dataset.legalLanguage===language)||sections.find(el=>el.dataset.legalLanguage==='en')||sections[0];
   sections.forEach(el=>el.hidden=el!==selected);
   const fallback=document.getElementById('legalLanguageFallback');
   if(fallback)fallback.hidden=selected.dataset.legalLanguage===language;
   const pageTitle=document.querySelector('[data-legal-title]');
   if(pageTitle)document.title=translate(pageTitle.dataset.legalTitle)+' · Kingdom 3662';
  }
  crossDocumentLinks();
 }
 // Legal documents switch between equivalent static language sections.
 // Keep the same paragraph/heading in view when line wrapping changes.
 function legalReadingPosition(){
  const section=document.querySelector('[data-legal-language]:not([hidden])');
  if(!section||window.scrollY<2)return null;
  const top=document.querySelector('.topbar')?.getBoundingClientRect().bottom||0;
  const children=[...section.children],index=children.findIndex(el=>el.getBoundingClientRect().bottom>top+8);
  return {index,offset:index>=0?children[index].getBoundingClientRect().top:0,y:window.scrollY};
 }
 function restoreLegalReadingPosition(position){
  if(!position)return;
  const section=document.querySelector('[data-legal-language]:not([hidden])'),el=section?.children[position.index];
  window.scrollTo({top:el?window.scrollY+el.getBoundingClientRect().top-position.offset:position.y,behavior:'instant'});
 }
 function choose(next,remember=remembered){
  const chosen=normalize(next)||'en',changed=chosen!==language;
  const legalPosition=changed?legalReadingPosition():null;
  if(changed)document.dispatchEvent(new CustomEvent('am:beforelanguagechange',{detail:{language:chosen}}));
  language=chosen;remembered=Boolean(remember);
  try{if(remembered)localStorage.setItem(key,language);else localStorage.removeItem(key)}catch{remembered=false}
  // The fragment and identity routes never depend on language. Remove a carried
  // preference when the visitor changes it explicitly.
  const url=new URL(location.href);
  if(url.searchParams.has('lang')){
   url.searchParams.delete('lang');history.replaceState(history.state,'',url.pathname+url.search+url.hash);
  }
  apply();
  if(changed){
   document.dispatchEvent(new CustomEvent('am:languagechange',{detail:{language}}));
   restoreLegalReadingPosition(legalPosition);
  }
 }
 function init(){
  const target=document.querySelector('[data-language-mount]');
  if(target){
   target.outerHTML='<details class="language-control" id="languageControl"><summary><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></svg><span class="language-code"></span></summary><div class="language-menu" role="group" data-ui-label="Language preference"><span class="language-heading" data-ui-text="Language">Language</span>'+supported.map(code=>'<label class="language-option"><input type="radio" name="site-language" value="'+code+'"><span lang="'+code+'">'+escape(names[code])+'</span></label>').join('')+'<label class="language-remember"><input type="checkbox" name="remember-language"><span data-ui-text="Remember language on this device">Remember language on this device</span></label><button type="button" class="language-system" data-system-language data-ui-text="Follow device language">Follow device language</button></div></details>';
   const control=document.getElementById('languageControl');
   const summary=control.querySelector('summary');
   const start=()=>{if(!control.open)document.dispatchEvent(new CustomEvent('am:languagecontrolstart'))};
   summary.addEventListener('pointerdown',start);
   summary.addEventListener('click',start);
   summary.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')start()});
   control.addEventListener('toggle',()=>{if(!control.open)document.dispatchEvent(new CustomEvent('am:languagecontrolend'))});
   // The popup is a viewport overlay, not part of the reading document.
   // Pointer focus on an off-flow radio can cause native scrolling before
   // change. Preserve keyboard focus behavior, but avoid pointer focus scroll.
   control.querySelector('.language-menu').addEventListener('mousedown',e=>{
    if(e.target.closest('.language-option,.language-system'))e.preventDefault();
   });
   const select=(next,remember=remembered)=>{
    // Finish closing and focus restoration before translating/rebuilding.
    // The pre-picker snapshot remains available until the async toggle event.
    control.open=false;
    summary.focus({preventScroll:true});
    choose(next,remember);
   };
   control.addEventListener('click',e=>{if(e.target.closest('[data-system-language]'))select(system(),false)});
   control.addEventListener('change',e=>{
    if(e.target.name==='site-language')select(e.target.value);
    else if(e.target.name==='remember-language')choose(language,e.target.checked);
   });
   control.addEventListener('keydown',e=>{if(e.key==='Escape'&&control.open){e.preventDefault();e.stopPropagation();control.open=false;control.querySelector('summary').focus()}});
   document.addEventListener('pointerdown',e=>{if(control.open&&!control.contains(e.target))control.open=false});
  }
  apply();
  // Page renderers replace portions of #app during filters, toggles and route
  // changes. Process only added elements with explicit localization markers.
  const app=document.getElementById('app');
  if(app)new MutationObserver(records=>{
   for(const record of records)for(const node of record.addedNodes)if(node.nodeType===1)localizeMarked(node);
  }).observe(app,{childList:true,subtree:true});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
