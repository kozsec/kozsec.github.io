"use strict";
(() => {
const $=id=>document.getElementById(id);
const state={scene:null,items:[],index:0,flags:{},choiceOpen:false,ended:false,music:null,done:0,total:0};
let scenario,branches,assets;
async function loadJson(path){const r=await fetch(path);if(!r.ok)throw new Error("読み込みに失敗しました: "+path);return r.json();}
function asset(group,id,expression){const a=assets?.[group]?.[id];return group==="characters"?(a?.expressions?.[expression||"default"]||null):(a?.src||null);}
function setSceneAssets(scene){
const bg=asset("backgrounds",scene.background),slot=$("backgroundSlot");slot.style.backgroundImage=bg?'url("'+bg+'")':"";slot.style.backgroundSize="cover";slot.style.backgroundPosition="center";slot.textContent=bg?"":"BACKGROUND IMAGE AREA";
const layer=$("characterLayer");layer.innerHTML="";
(scene.characters||[]).forEach(c=>{const el=document.createElement("div");el.className="character-slot";el.dataset.position=c.position||"center";const src=asset("characters",c.id,c.expression);if(src){const img=document.createElement("img");img.src=src;img.alt=assets.characters?.[c.id]?.name||c.id;img.style.display="block";el.appendChild(img);}else{const p=document.createElement("div");p.className="character-placeholder";p.textContent=assets.characters?.[c.id]?.name||c.id;el.appendChild(p);}layer.appendChild(el);});
const src=asset("music",scene.music);if(src!==state.music?.dataset.src){if(state.music){state.music.pause();state.music=null;}if(src){state.music=new Audio(src);state.music.loop=assets.music?.[scene.music]?.loop!==false;state.music.dataset.src=src;state.music.play().catch(()=>{});}}
}
function loadScene(id){const scene=scenario.scenes[id]||branches[id];if(!scene)throw new Error("シーンが見つかりません: "+id);state.scene=scene;state.items=scene.story||[];state.index=0;setSceneAssets(scene);$("sceneCaption").textContent=scene.title||id;if(!state.items.length)return sceneEnd();render();}
function updateProgress(){const p=state.total?Math.min(100,Math.floor(state.done/state.total*100)):0;$("progress").style.width=p+"%";$("percent").textContent=p+"%";}
function render(){const item=state.items[state.index];if(!item)return sceneEnd();$("speaker").textContent=item.type==="dialogue"?(item.speaker||""):"";$("text").textContent=item.text||"";if(item.type==="break"){$("speaker").textContent="";$("text").textContent="";$("sceneCaption").textContent="SCENE CHANGE";}$("counter").textContent=state.done+" / "+state.total;updateProgress();}
function sceneEnd(){if(state.scene.choices?.items?.length)return showChoices(state.scene.choices);if(state.scene.next_scene)return loadScene(state.scene.next_scene);finish();}
function showChoices(set){state.choiceOpen=true;$("choiceTitle").textContent=set.title||"選択してください";const list=$("choiceList");list.innerHTML="";set.items.forEach(c=>{const b=document.createElement("button");b.className="choice";b.textContent=c.text;b.addEventListener("click",()=>{Object.assign(state.flags,c.set_flags||{});state.choiceOpen=false;$("choiceOverlay").classList.remove("open");if(!branches[c.branch])throw new Error("分岐先が見つかりません: "+c.branch);loadScene(c.branch);});list.appendChild(b);});$("choiceOverlay").classList.add("open");}
function finish(){state.ended=true;$("speaker").textContent="";$("text").textContent="— CASE 01 END —";$("counter").textContent="END";$("advance").textContent="最初から";$("progress").style.width="100%";$("percent").textContent="100%";}
function advance(){if(state.choiceOpen)return;if(state.ended){state.flags={};state.done=0;state.ended=false;$("choiceOverlay").classList.remove("open");$("advance").textContent="クリックして進む　›";return loadScene(scenario.start_scene);}state.index++;state.done++;updateProgress();if(state.index>=state.items.length)return sceneEnd();render();}
$("dialogueWindow").addEventListener("click",advance);$("dialogueWindow").addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();advance();}});$("advance").addEventListener("click",e=>{e.stopPropagation();advance();});
(async()=>{try{[scenario,branches,assets]=await Promise.all([loadJson("scenario/case01.json"),loadJson("scenario/branches.json"),loadJson("assets/manifest.json")]);state.total=Object.values(scenario.scenes).reduce((n,s)=>n+(s.story||[]).length,0);loadScene(scenario.start_scene);}catch(e){$("speaker").textContent="読み込みエラー";$("text").textContent=e.message;console.error(e);}})();
})();