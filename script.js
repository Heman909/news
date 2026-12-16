const $ = (id) => document.getElementById(id);
const titleInput = $("newsTitle");
const textInput = $("newsText");
const charCount = $("charCount");
const historyKey = "truthcheck-history-v1";

const sensational = [
  ["SHOCKING","Sensational wording", "Highly emotional wording can be used to attract clicks. Check whether the article provides evidence."],
  ["BREAKING","Urgency language", "Urgent labels can pressure readers to share quickly. Verify the claim before reacting."],
  ["YOU WON'T BELIEVE","Clickbait phrasing", "Teaser-style wording may prioritise attention over clear information."],
  ["SECRET THEY DON'T WANT YOU TO KNOW","Conspiracy-style phrasing", "A claim of hidden suppression needs strong, independently verifiable evidence."],
  ["MIRACLE","Extraordinary claim language", "Extraordinary claims need especially strong evidence from reliable sources."],
  ["100% PROVEN","Absolute certainty", "Absolute statements can overstate what evidence actually shows."],
  ["SHARE THIS NOW","Pressure to share", "A demand to share immediately is a reason to pause and verify."],
  ["WAKE UP","Emotive persuasion", "Persuasive language is not evidence. Look for facts and named sources."],
  ["EXPOSED","Sensational framing", "Dramatic framing may be used to provoke a reaction. Check the supporting details."]
];
const sourceTerms = ["according to","reported by","data from","researchers at","study published","official statement","police said","ministry said","government data","court documents","press release"];
const evidenceTerms = ["study","research","data","report","document","survey","statistics","evidence","records","according to"];
const datePattern = /\b(?:\d{1,2}\s(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s20\d{2}|20\d{2}-\d{2}-\d{2})\b/i;

function getHistory(){try{return JSON.parse(localStorage.getItem(historyKey)||"[]")}catch{return []}}
function saveHistory(items){try{localStorage.setItem(historyKey,JSON.stringify(items.slice(0,20)))}catch{}}
function escapeHTML(str){return str.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function showToast(message){const toast=$("toast");toast.textContent=message;toast.classList.add("show");clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>toast.classList.remove("show"),2400)}
function analyze(){
  const title=titleInput.value.trim(), body=textInput.value.trim(), full=(title+" "+body).trim();
  if(full.length<15){showToast("Please enter a headline or at least a short claim.");return}
  const lower=full.toLowerCase(), signals=[];
  let score=50;
  sensational.forEach(([phrase,name,desc])=>{if(lower.includes(phrase.toLowerCase())){score-=9;signals.push({type:"warn",icon:"!",title:name,desc})}});
  const foundSources=sourceTerms.filter(t=>lower.includes(t));
  const foundEvidence=evidenceTerms.filter(t=>lower.includes(t));
  const hasUrl=/https?:\/\/|www\./i.test(full);
  const hasDate=datePattern.test(full);
  if(foundSources.length){score+=Math.min(12,foundSources.length*4);signals.push({type:"good",icon:"✓",title:"Attribution language found",desc:"The text refers to a source or organisation. Check the original statement or publication."})}
  else{score-=7;signals.push({type:"warn",icon:"!",title:"No clear source attribution detected",desc:"No obvious attribution phrase was found. Look for who made the claim and where it was first published."})}
  if(foundEvidence.length){score+=Math.min(8,foundEvidence.length*2);signals.push({type:"good",icon:"✓",title:"Evidence-related terms found",desc:"The text mentions evidence, research, data, or reports. Confirm that the material exists and supports the claim."})}
  else{score-=5;signals.push({type:"warn",icon:"!",title:"Limited evidence language",desc:"The text does not clearly mention supporting research, records, data, or documents."})}
  if(hasDate){score+=5;signals.push({type:"good",icon:"✓",title:"Specific date detected",desc:"A date appears in the text. Check whether it matches the original event and publication."})}
  else{score-=3;signals.push({type:"neutral",icon:"i",title:"No specific date detected",desc:"Look for the original publication date. Old stories are sometimes reshared as new."})}
  if(hasUrl){score+=4;signals.push({type:"good",icon:"✓",title:"A web address is included",desc:"A link appears in the text. Check that it leads to the original, trustworthy source."})}
  else{score-=3;signals.push({type:"neutral",icon:"i",title:"No link detected",desc:"A link to the original report or primary source would make verification easier."})}
  if(body.length<100){score-=5;signals.push({type:"neutral",icon:"i",title:"Very limited context",desc:"A short headline or claim gives little context. Analyse the full article before drawing conclusions."})}
  if(signals.length===0)signals.push({type:"neutral",icon:"i",title:"No strong text signals found",desc:"The simple checks did not find common warning patterns. This does not verify the story."});
  score=Math.max(5,Math.min(95,score));
  let label,heading,summary,color,next;
  if(score>=65){label="MORE POSITIVE SIGNALS";heading="Some credibility signals found";summary="The text includes a few useful verification clues. The story still needs independent fact-checking.";color="#18b895";next="Find the original source and compare the key claim with at least two independent, reputable news organisations."}
  else if(score>=40){label="MIXED SIGNALS";heading="Further review recommended";summary="The text contains a mix of useful clues and missing verification details. Do not treat it as confirmed.";color="#d99a45";next="Check the author, publication date, original documents, and whether trusted outlets independently report the same facts."}
  else{label="MORE WARNING SIGNS";heading="Exercise extra caution";summary="Several common warning signs or missing verification clues were detected. This is not proof that the story is false.";color="#e16e76";next="Do not share it yet. Search for the original source, check reputable fact-checkers, and look for evidence from independent sources."}
  $("emptyState").classList.add("hidden");$("report").classList.remove("hidden");$("reportStatus").textContent="ANALYSIS COMPLETE";
  $("scoreValue").textContent=score;$("scoreRing").style.setProperty("--score",score+"%");$("scoreRing").style.setProperty("--ring-color",color);
  $("resultLabel").textContent=label;$("resultLabel").style.color=color;$("resultHeading").textContent=heading;$("resultSummary").textContent=summary;$("nextStep").textContent=next;
  $("signalCount").textContent=signals.length+" signals";
  $("signalsList").innerHTML=signals.map(s=>`<div class="signal ${s.type}"><span class="signal-icon">${s.icon}</span><div><strong>${escapeHTML(s.title)}</strong><p>${escapeHTML(s.desc)}</p></div></div>`).join("");
  const items=getHistory();items.unshift({title:title||body.slice(0,75),score,date:new Date().toLocaleString(),label});saveHistory(items);renderHistory();
}
function renderHistory(){
  const items=getHistory(),container=$("historyList");
  if(!items.length){container.innerHTML='<div class="history-empty">No analyses yet. Your completed reports will appear here.</div>';return}
  container.innerHTML=items.map(item=>`<div class="history-item"><div><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(item.date)} · ${escapeHTML(item.label)}</small></div><span class="history-score">${item.score}/100</span></div>`).join("");
}
function showView(name){
  document.querySelectorAll(".view").forEach(v=>v.classList.remove("active-view"));
  $(name+"View").classList.add("active-view");
  document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===name));
  if(name==="history")renderHistory();
}
document.querySelectorAll(".nav-item").forEach(btn=>btn.addEventListener("click",()=>showView(btn.dataset.view)));
textInput.addEventListener("input",()=>charCount.textContent=textInput.value.length.toLocaleString()+" / 12,000 characters");
$("analyzeBtn").addEventListener("click",analyze);
$("clearBtn").addEventListener("click",()=>{titleInput.value="";textInput.value="";charCount.textContent="0 / 12,000 characters";$("report").classList.add("hidden");$("emptyState").classList.remove("hidden");$("reportStatus").textContent="AWAITING INPUT";showToast("The form has been cleared.")});
$("demoBtn").addEventListener("click",()=>{titleInput.value="SHOCKING: Share this now! A miracle discovery is 100% proven.";textInput.value="You won't believe this secret they don't want you to know. Share this now before it is deleted! This shocking claim is spreading online, but the post does not name a researcher, provide a study, link to a report, or give a publication date.";charCount.textContent=textInput.value.length+" / 12,000 characters";showToast("Sample story loaded. Select Analyze credibility.")});
$("clearHistory").addEventListener("click",()=>{if(confirm("Delete all saved analysis history from this browser?")){saveHistory([]);renderHistory();showToast("History cleared.")}});
renderHistory();
