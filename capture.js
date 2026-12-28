/* X Lexicon quick lookup. URL fragments only carry lookup text, never write intents. */
(function(root){
'use strict';
const APP='https://xskong0o0.github.io/x-lexicon/';
const MAX=500;
function text(value){if(typeof value!=='string')return '';const s=value.trim().replace(/\s+/gu,' ');return s&&Array.from(s).length<=MAX&&new TextEncoder().encode(s).length<=1000?s:''}
function fromHash(hash){try{return text(new URLSearchParams(String(hash||'').replace(/^#/,'')).get('q'))}catch{return ''}}
function url(value){const q=text(value);return q?APP+'#q='+encodeURIComponent(q):APP}
function safeEntry(raw,core){const q=text(raw?.text);if(!q)return null;const allowed=core.TYPES.includes(raw.type)?raw.type:core.classify(q);const str=(v,max)=>typeof v==='string'?v.slice(0,max):'';return {text:q,type:allowed,cn:str(raw.cn,3000),en:str(raw.en,6000),example:str(raw.example,3000),phonetic:str(raw.phonetic,200),source:str(raw.source,500),notes:'',tags:[]}}
// A direct save never overwrites an existing live entry in Firestore.
function decideSave(raw,remote,local,core,now=Date.now()){
 const pendingDelete=local?.deleted&&Number(local.updatedAt)>=Number(remote?.updatedAt||0);
 if(remote&&!remote.deleted&&!pendingDelete)return {status:'already',record:core.clean(remote),write:false};
 const activeLocal=local&&!local.deleted?local:null;
 const base=activeLocal||(remote&&!remote.deleted?remote:raw);const record=core.clean({...base,createdAt:activeLocal?.createdAt||remote?.createdAt||now,updatedAt:Math.max(now,Number(remote?.updatedAt)||0,Number(local?.updatedAt)||0)+1,dueAt:activeLocal?.dueAt||now,deleted:false});
 return {status:'saved',record,write:true};
}
const api={APP,MAX,text,fromHash,url,safeEntry,decideSave};if(typeof module!=='undefined')module.exports=api;else root.XCapture=api;
})(typeof globalThis!=='undefined'?globalThis:this);
