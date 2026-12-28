/* X Lexicon — device speech voices, shared by lookup and the listening player. */
(function(root){
'use strict';
const KEY='xl-english-voice-v1', ACCENTS=['en-GB','en-US','en-IE','en-AU','en-CA','en-NZ'];
const normal=s=>String(s||'').trim().toLowerCase().replace(/_/g,'-');
const identity=v=>String(v.voiceURI||v.name||'')+'|'+normal(v.lang);
const english=v=>/^en(?:-|$)/.test(normal(v.lang));
function quality(v){
 const label=String(v.name||'')+' '+String(v.voiceURI||'');
 let score=0;
 if(/premium|neural|natural|enhanced|high[ -]?quality/i.test(label))score+=100;
 if(/^(?:Alex|Ava|Samantha|Serena|Daniel|Oliver|Kate|Moira|Fiona|Allison|Tom|Victoria|Karen|Tessa|Rishi|Jamie|Martha|Nicky)\b/i.test(v.name||''))score+=18;
 if(/google|microsoft.*(?:online|natural)/i.test(label))score+=26;
 if(/espeak|festival|flite|robot|zarvox|trinoids|bells|whisper|boing|bad news|pipe organ|bubbles|hysterical|deranged|jester|cellos|wobble|compact/i.test(label))score-=160;
 if(v.localService)score+=12;
 if(v.default)score+=2;
 return score;
}
function ranked(voices,accent){const code=normal(accent);return voices.filter(english).slice().sort((a,b)=>{const weight=v=>quality(v)+(normal(v.lang)===code?45:0);return weight(b)-weight(a)||String(a.name).localeCompare(String(b.name))})}
function chooseVoice(voices,accent,selected){const list=ranked(voices,accent);if(selected){const exact=list.find(v=>identity(v)===selected);if(exact)return exact}const local=list.filter(v=>v.localService===true);return local[0]||list[0]||undefined}
function clean(raw){const accent=ACCENTS.includes(raw?.accent)?raw.accent:'en-GB';const choices={};for(const key of ACCENTS)if(typeof raw?.choices?.[key]==='string')choices[key]=raw.choices[key];return {accent,choices}}
function create({T=(en)=>en,toast=()=>{}}={}){
 const synth=root.speechSynthesis;let prefs;try{const saved=localStorage.getItem(KEY);const legacy=saved?null:JSON.parse(localStorage.getItem('xl-listen-settings-v1')||'{}');prefs=clean(saved?JSON.parse(saved):{accent:legacy?.voice})}catch{prefs=clean({})}
 let utterance=null;const bindings=new Set();const available=()=>!!(synth&&root.SpeechSynthesisUtterance);
 const voices=()=>{try{return synth?.getVoices()||[]}catch{return []}};
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(prefs))}catch{}};
 function setAccent(accent){if(!ACCENTS.includes(accent))return;prefs.accent=accent;save();refresh()}
 function select(accent,id){if(!ACCENTS.includes(accent))return;prefs.choices[accent]=id||'';save();refresh()}
 function getVoice(accent=prefs.accent){return chooseVoice(voices(),accent,prefs.choices[accent])}
 function configure(u,accent=prefs.accent,rate=1){const voice=getVoice(accent);u.lang=voice?.lang||accent;u.rate=rate;u.pitch=1;u.volume=1;if(voice)u.voice=voice;return u}
 function stop(){if(utterance){utterance.onend=null;utterance.onerror=null;utterance=null;try{synth.cancel()}catch{}}}
 function speak(text,{accent=prefs.accent,rate=1}={}){if(!available()){toast(T('Speech is unavailable on this device.','此设备不支持朗读。'));return false}stop();try{synth.cancel();const u=configure(new root.SpeechSynthesisUtterance(String(text||'')),accent,rate);utterance=u;u.onend=()=>{if(utterance===u)utterance=null};u.onerror=e=>{if(utterance!==u)return;utterance=null;if(!['canceled','interrupted'].includes(e?.error))toast(T('Voice unavailable. Try another English voice.','当前声音不可用，请换一个发音人。'))};synth.speak(u);return true}catch{utterance=null;toast(T('Speech is unavailable.','朗读不可用。'));return false}}
 const sample='Generalization. The model learns from experience and adapts to new situations.';
 function refresh(){for(const b of bindings){const accent=b.getAccent();const list=ranked(voices(),accent);const selected=prefs.choices[accent]||'';const signature=accent+'|'+list.map(v=>identity(v)).join(';')+'|'+selected+'|'+T('Automatic','自动');
  if(b.signature!==signature){b.signature=signature;const options=[new Option(T('Automatic — recommended','自动选择 · 推荐'),'')];for(const v of list)options.push(new Option(v.name+' · '+v.lang+(v.localService?'':' · '+T('online','在线')),identity(v)));b.select.replaceChildren(...options);b.select.value=list.some(v=>identity(v)===selected)?selected:''}
  if(b.status){const v=getVoice(accent);b.status.textContent=!available()?T('Speech not available.','语音不可用。'):v?T('Using: ','当前：')+v.name+' · '+v.lang+(v.localService?'':' · '+T('online','在线')):T('System voice — more voices may appear after opening or updating device settings.','系统默认声音；新语音可能需重新打开应用后显示。')}
 }}
 function bind(selectEl,status,getAccent=()=>prefs.accent){const b={select:selectEl,status,getAccent,signature:''};bindings.add(b);selectEl.addEventListener('change',()=>select(getAccent(),selectEl.value));refresh();return()=>bindings.delete(b)}
 if(synth?.addEventListener)synth.addEventListener('voiceschanged',()=>{for(const b of bindings)b.signature='';refresh()});
 root.addEventListener?.('focus',refresh);root.document?.addEventListener('visibilitychange',()=>{if(!root.document.hidden)refresh()});
 return {getAccent:()=>prefs.accent,setAccent,select,getVoice,configure,speak,stop,sample,bind,refresh};
}
const api={create,chooseVoice,ranked,quality,identity,clean};if(typeof module!=='undefined')module.exports=api;else root.XVoice=api;
})(typeof globalThis!=='undefined'?globalThis:this);
