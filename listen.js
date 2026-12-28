/* X Lexicon: local-only wordbook playback. No Firebase writes. */
(function(root){
'use strict';
const DEFAULTS={voice:'en-GB',rate:1,repeat:2,gap:2,order:'list',loop:'none',cn:true,en:false,examples:false};
const KEY='xl-listen-settings-v1';
const OPTIONS={voice:['en-GB','en-US','en-IE','en-AU','en-CA','en-NZ'],rate:[0.7,0.9,1,1.2,1.5],repeat:[1,2,3],gap:[0,1,2,3,5,10],order:['list','shuffle'],loop:['none','list','one']};
function cleanSettings(input){const p={...DEFAULTS};for(const [k,allowed] of Object.entries(OPTIONS)) if(allowed.includes(input?.[k]))p[k]=input[k];for(const k of ['cn','en','examples'])if(typeof input?.[k]==='boolean')p[k]=input[k];return p}
function shuffled(list,random=Math.random){const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
// Keep utterances short to avoid long-speech stalls on mobile browsers.
function chunks(text){const rest=String(text||'').trim().replace(/\s+/g,' ');const out=[];let s=rest;while(s.length>170){let i=0;for(let p=169;p>=75;p--)if(/[\s，。！？；、,.!?;:]/.test(s[p])){i=p+1;break}if(!i){i=170;if(/[\uD800-\uDBFF]/.test(s[i-1]))i--}out.push(s.slice(0,i).trim());s=s.slice(i).trim()}if(s)out.push(s);return out.filter(Boolean)}
function clips(entry,settings){const result=[];const add=(text,language,kind)=>{for(const t of chunks(text))result.push({text:t,language,kind})};for(let i=0;i<settings.repeat;i++)add(entry.text,settings.voice,'word');if(settings.cn)add(entry.cn,'zh-CN','cn');if(settings.en)add(entry.en,settings.voice,'en');if(settings.examples)add(entry.example,settings.voice,'example');return result}
function create({getItems,T,toast,showCN=()=>true,speaker=null}){
 const $=id=>document.getElementById(id);const dialog=$('listenDialog');const synth=root.speechSynthesis;const available=!!(synth&&root.SpeechSynthesisUtterance);
 let prefs;try{prefs=cleanSettings(JSON.parse(localStorage.getItem(KEY)||'{}'))}catch{prefs=cleanSettings({})}
 const ids={voice:'listenVoice',rate:'listenRate',repeat:'listenRepeat',gap:'listenGap',order:'listenOrder',loop:'listenLoop',cn:'listenCN',en:'listenEN',examples:'listenExamples'};
 let queue=[],pos=0,steps=[],part=0,state='ready',phase='',message='',serial=0,timer=null,watchdog=null,utterance=null,lock=null,lockPending=false;
 const active=()=>state==='playing';
 function current(){return queue[pos]}
 function fillSettings(){for(const [key,id] of Object.entries(ids)){const el=$(id);if(el.type==='checkbox')el.checked=prefs[key];else el.value=String(prefs[key])}}
 function phaseLabel(){return ({word:T('English','英文原文'),cn:T('Chinese meaning','中文释义'),en:T('English definition','英文释义'),example:T('Example','例句'),gap:T('Next entry…','下一词条…')})[phase]||''}
 function render(){const e=current();$('listenWord').textContent=e?.text||'—';$('listenPhonetic').textContent=e?.phonetic||'';$('listenMeaning').textContent=[e?.en,showCN()?e?.cn:''].filter(Boolean).join('\n');$('listenExample').hidden=!(prefs.examples&&e?.example);$('listenExample').textContent=prefs.examples?(e?.example||''):'';$('listenCount').textContent=queue.length?`${pos+1} / ${queue.length}`:'0 / 0';$('listenProgress').max=Math.max(queue.length,1);$('listenProgress').value=queue.length?pos+1:0;$('listenPhase').textContent=active()?phaseLabel():state==='complete'?T('Finished','播放完成'):state==='paused'?T('Paused','已暂停'):T('Ready','准备播放');$('listenNotice').textContent=message;$('listenPlay').disabled=!available||!queue.length;$('listenPlay').textContent=active()?T('Ⅱ Pause','Ⅱ 暂停'):state==='paused'?T('▶ Resume','▶ 继续'):state==='complete'?T('▶ Replay','▶ 重播'):T('▶ Play','▶ 播放');$('listenPrev').disabled=pos<=0;$('listenNext').disabled=pos>=queue.length-1;$('listenStop').disabled=state==='ready';$('listenClose').setAttribute('aria-label',T('Close','关闭'))}
 function loadStep(){steps=current()?clips(current(),prefs):[];part=0;phase=''}
 function rebuild(){const items=getItems();queue=prefs.order==='shuffle'?shuffled(items):[...items];pos=0;loadStep()}
 function releaseLock(){if(lock){const old=lock;lock=null;old.release().catch(()=>{})}}
 async function keepAwake(){if(!navigator.wakeLock?.request||lock||lockPending||document.hidden||!active())return;lockPending=true;try{const next=await navigator.wakeLock.request('screen');if(!active()||!dialog.open||document.hidden){await next.release();return}lock=next;next.addEventListener('release',()=>{if(lock===next)lock=null})}catch{/* optional */}finally{lockPending=false}}
 function clearAudio(){speaker?.stop();serial++;clearTimeout(timer);clearTimeout(watchdog);timer=watchdog=null;if(utterance){utterance.onend=null;utterance.onerror=null;utterance.onstart=null;utterance=null;try{synth.cancel()}catch{}}}
 function reset(){clearAudio();releaseLock();state='ready';pos=0;phase='';message='';loadStep();render()}
 function close(){if(dialog.open)dialog.close();clearAudio();releaseLock();state='ready';queue=[];pos=0;steps=[];part=0;phase='';message='';render()}
 function pause(text=''){clearAudio();releaseLock();state='paused';phase='';message=text;render()}
 function done(){clearAudio();releaseLock();state='complete';phase='';message=T('Playlist complete.','本次播放完成。');render()}
 function delay(ms,fn){const token=serial;clearTimeout(timer);timer=setTimeout(()=>{timer=null;if(token===serial&&active()&&dialog.open)fn()},ms)}
 function advance(){if(prefs.loop==='one'){loadStep()}else if(pos+1<queue.length){pos++;loadStep()}else if(prefs.loop==='list'){if(prefs.order==='shuffle'&&queue.length>1){const last=current();queue=shuffled(queue);if(queue[0].id===last.id)[queue[0],queue[1]]=[queue[1],queue[0]]}pos=0;loadStep()}else{done();return}phase='gap';render();delay(prefs.gap*1000,speakNext)}
 function voiceFor(language){try{const voices=synth.getVoices();const wanted=language.toLowerCase(),family=wanted.split('-')[0];const rank=v=>{const code=v.lang.toLowerCase().replace('_','-');return (code===wanted?4:code.split('-')[0]===family?2:0)+(v.localService?1:0)};return voices.filter(v=>v.lang.toLowerCase().split(/[-_]/)[0]===family).sort((a,b)=>rank(b)-rank(a))[0]}catch{return undefined}}
 function speakNext(){if(!active()||!dialog.open)return;if(part>=steps.length){advance();return}const clip=steps[part],token=serial;phase=clip.kind;render();let u;try{u=new root.SpeechSynthesisUtterance(clip.text);utterance=u;if(speaker&&/^en(?:-|$)/i.test(clip.language))speaker.configure(u,clip.language,prefs.rate);else{u.lang=clip.language;u.rate=prefs.rate;const v=voiceFor(clip.language);if(v)u.voice=v;}const valid=()=>serial===token&&active()&&utterance===u;
 const failure=()=>{if(!valid())return;pause(T('Speech interrupted or voice unavailable. Tap Resume to retry, or Next to skip.','朗读中断或语音不可用。可继续重试，或点击下一条跳过。'))};
 u.onstart=()=>{if(!valid())return;clearTimeout(watchdog);watchdog=setTimeout(failure,Math.max(18000,clip.text.length*300/prefs.rate+6000))};
 u.onend=()=>{if(!valid())return;clearTimeout(watchdog);watchdog=null;utterance=null;part++;if(part>=steps.length)advance();else delay(350,speakNext)};u.onerror=failure;
 watchdog=setTimeout(failure,15000);synth.speak(u);
 }catch{pause(T('Speech is unavailable. Try again on this device.','朗读不可用，请在本设备重试。'))}}
 function play(){if(!available||!queue.length)return;if(active()){pause();return}if(state==='complete'){pos=0;loadStep()}clearAudio();try{synth.cancel()}catch{}state='playing';phase='';message='';render();keepAwake();speakNext()}
 function jump(delta){const next=pos+delta;if(next<0||next>=queue.length)return;const was=active();clearAudio();pos=next;loadStep();message='';state=was?'playing':'paused';render();if(was)speakNext()}
 function open(){if(!getItems().length){toast(T('No entries to play.','暂无可播放的词条。'));return}clearAudio();releaseLock();if(speaker)prefs.voice=speaker.getAccent();rebuild();state='ready';message=available?'':T('Speech synthesis is not supported on this device.','此设备不支持系统朗读。');fillSettings();speaker?.refresh();$('listenSettings').open=false;dialog.showModal();render()}
 $('listenOpen').onclick=open;$('listenClose').onclick=close;$('listenPlay').onclick=play;$('listenPrev').onclick=()=>jump(-1);$('listenNext').onclick=()=>jump(1);$('listenStop').onclick=reset;
 dialog.addEventListener('close',()=>{if(!dialog.open){clearAudio();releaseLock();state='ready';queue=[];pos=0;steps=[];part=0;phase='';message=''}});
 for(const [key,id] of Object.entries(ids))$(id).addEventListener('change',()=>{const el=$(id);const next=el.type==='checkbox'?el.checked:['rate','repeat','gap'].includes(key)?Number(el.value):el.value;const wasActive=active()||state==='paused';clearAudio();releaseLock();prefs=cleanSettings({...prefs,[key]:next});if(key==='voice'&&speaker){speaker.setAccent(prefs.voice);$('voiceAccent').value=prefs.voice}try{localStorage.setItem(KEY,JSON.stringify(prefs))}catch{}if(key==='order')rebuild();else loadStep();state=wasActive?'paused':'ready';message=wasActive?T('Settings updated. Tap Resume to restart this entry.','设置已更新，点击继续重新播放当前词条。'):'';render()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&dialog.open&&active())pause(T('Playback paused while the app is in the background.','应用进入后台，已暂停朗读。'))});
 root.addEventListener('pagehide',()=>{if(active())pause()});
 if(speaker){
  speaker.bind($('listenSpeaker'),$('listenVoiceStatus'),()=>prefs.voice);
  $('listenSpeaker').addEventListener('change',()=>{const was=active()||state==='paused';clearAudio();releaseLock();loadStep();state=was?'paused':'ready';message=was?T('Voice updated. Tap Resume.','声音已更新，点击继续。'):'';render()});
  $('listenVoicePreview').onclick=()=>{if(active())pause();speaker.speak(speaker.sample,{accent:prefs.voice,rate:prefs.rate})};
 }
 fillSettings();
 return {open,close,stop:()=>{if(dialog.open)reset()}};
}
const api={create,cleanSettings,clips,chunks,shuffled};if(typeof module!=='undefined')module.exports=api;else root.XListen=api;
})(typeof globalThis!=='undefined'?globalThis:this);
