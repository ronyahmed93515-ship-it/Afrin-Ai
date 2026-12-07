/* Afrin AI — local-first PWA. No API calls, analytics, or external libraries. */
const $ = id => document.getElementById(id);
const STORAGE_KEY = "afrin-ai-conversations-v1";
let chats = loadChats();
let activeId = chats[0]?.id || null;
let recognition = null;
let deferredInstallPrompt = null;

function loadChats(){try{return JSON.parse(localStorage.getItem(STORAGE_KEY)||"[]")}catch{return []}}
function saveChats(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(chats))}catch{showNotice("Storage is full. Export or remove old conversations.")}}
function makeId(){return (crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`)}
function activeChat(){return chats.find(c=>c.id===activeId)}
function scrollDown(){$("chatArea").scrollTop=$("chatArea").scrollHeight}
function showNotice(text){addMessage("system",text)}
function renderHistory(){
  $("history").innerHTML="";
  chats.forEach(chat=>{
    const b=document.createElement("button");b.className="history-item"+(chat.id===activeId?" active":"");
    b.textContent=chat.title||"New conversation";b.title=b.textContent;
    b.onclick=()=>{activeId=chat.id;renderAll();closeMenu()};$("history").appendChild(b);
  });
}
function addMessage(role,text){
  const row=document.createElement("div");row.className=`message ${role}`;
  const avatar=document.createElement("div");avatar.className="avatar";avatar.textContent=role==="user"?"You":role==="assistant"?"A":"!";
  const bubble=document.createElement("div");bubble.className="bubble";bubble.textContent=text;
  row.append(avatar,bubble);$("messages").appendChild(row);scrollDown();return bubble;
}
function renderAll(){
  $("messages").innerHTML="";
  const chat=activeChat();const has=!!chat?.messages?.length;
  $("welcome").style.display=has?"none":"block";
  (chat?.messages||[]).forEach(m=>addMessage(m.role,m.text));
  renderHistory();
}
function newChat(){
  const chat={id:makeId(),title:"New conversation",messages:[],updated:Date.now()};
  chats.unshift(chat);activeId=chat.id;saveChats();renderAll();closeMenu();$("messageInput").focus();
}
function persistMessage(role,text){
  let chat=activeChat();if(!chat){newChat();chat=activeChat()}
  chat.messages.push({role,text,at:Date.now()});chat.updated=Date.now();
  if(role==="user"&&chat.title==="New conversation")chat.title=text.slice(0,34)+(text.length>34?"…":"");
  chats.sort((a,b)=>b.updated-a.updated);saveChats();renderHistory();
}
function localReply(prompt){
  const p=prompt.toLowerCase().trim();
  if(/^(hi|hello|hey|salam|assalamu alaikum)\b/.test(p))return "Hello! 👋 I'm Afrin AI. What would you like help with today?";
  if(/\b(time|date|today)\b/.test(p))return `Your device date and time is ${new Date().toLocaleString()}.`;
  if(/\b(who are you|your name|what are you)\b/.test(p))return "I'm Afrin AI, a free, local-first assistant interface. This edition works without an AI server, so I can help with simple built-in tasks, but I don't have the broad knowledge or reasoning of a connected language model.";
  if(/\b(plan|routine|schedule)\b/.test(p))return "Here's a simple starting plan:\n\n1. Choose your three most important tasks.\n2. Start with the task that matters most.\n3. Work in focused 25-minute sessions with short breaks.\n4. Take time for meals, movement, and rest.\n5. Review what you completed at the end of the day.\n\nTell me your main goal and available time, and I can help you shape this outline.";
  if(/\b(write|message|email|letter|caption)\b/.test(p))return "I can help structure a message. A useful format is:\n\n• Greeting\n• One clear sentence explaining why you're writing\n• Any important details or request\n• A polite closing\n\nShare the recipient and what you want to say, and I'll suggest a fill-in template.";
  if(/\b(explain|meaning|define|what is)\b/.test(p))return "I can help make explanations easier, but this offline edition doesn't contain a full AI knowledge model. Try breaking the topic into: (1) what it is, (2) why it matters, and (3) a simple real-life example. For accurate subject-specific answers, use a connected AI service.";
  if(/\b(idea|brainstorm|creative)\b/.test(p))return "Here are a few ways to get started:\n\n1. Solve one small everyday problem.\n2. Make a simple guide or checklist.\n3. Teach a skill you already know.\n4. Improve an existing process.\n5. Combine two interests into one small project.\n\nChoose one direction and define a tiny first step.";
  if(/\b(help|features|what can you do)\b/.test(p))return "I can save your chat history on this device, help you draft simple outlines, suggest planning steps, tell you your device date/time, accept speech input where supported, and read replies aloud. This free offline edition does not generate open-ended AI answers.";
  return "Thanks for your message. This free edition is running locally and has no AI model or paid API connected, so I can't generate a reliable open-ended answer to that yet.\n\nI can still help with basic planning and writing prompts. Your conversation is saved on this device. For full AI conversations, a separate hosted AI service would be needed.";
}
function wait(ms){return new Promise(resolve=>setTimeout(resolve,ms))}
async function send(text){
  text=text.trim();if(!text)return;
  if(!activeChat)newChat();
  $("welcome").style.display="none";$("messageInput").value="";$("messageInput").style.height="auto";
  addMessage("user",text);persistMessage("user",text);
  const reply=localReply(text);const bubble=addMessage("assistant","");
  // Small character reveal gives a streaming feel without a server or network.
  for(let i=0;i<reply.length;i+=4){bubble.textContent+=reply.slice(i,i+4);scrollDown();await wait(7)}
  persistMessage("assistant",reply);renderHistory();
}
$("composer").addEventListener("submit",e=>{e.preventDefault();send($("messageInput").value)});
$("messageInput").addEventListener("input",e=>{e.target.style.height="auto";e.target.style.height=Math.min(e.target.scrollHeight,150)+"px"});
$("messageInput").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();$("composer").requestSubmit()}});
$("newChat").onclick=newChat;
$("menuButton").onclick=()=>{$("sidebar").classList.add("open");$("scrim").classList.add("show")};
$("scrim").onclick=closeMenu;
function closeMenu(){$("sidebar").classList.remove("open");$("scrim").classList.remove("show")}
document.querySelectorAll(".prompt-card").forEach(b=>b.addEventListener("click",()=>send(b.dataset.prompt)));

function setupSpeechRecognition(){
  const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SpeechRecognition){$("voiceStatus").textContent="Voice input isn't supported in this browser.";return}
  recognition=new SpeechRecognition();recognition.lang=navigator.language||"en-US";recognition.interimResults=true;recognition.continuous=false;
  recognition.onstart=()=>{$("voiceButton").classList.add("listening");$("voiceStatus").textContent="Listening… speak now"};
  recognition.onresult=e=>{let finalText="";for(let i=e.resultIndex;i<e.results.length;i++)finalText+=e.results[i][0].transcript;$("messageInput").value=finalText;$("messageInput").dispatchEvent(new Event("input"))};
  recognition.onerror=e=>{$("voiceStatus").textContent=e.error==="not-allowed"?"Microphone permission was denied.":"Voice input error: "+e.error};
  recognition.onend=()=>{$("voiceButton").classList.remove("listening");$("voiceStatus").textContent="Enter to send · Shift + Enter for a new line"};
}
setupSpeechRecognition();
$("voiceButton").onclick=()=>{
  if(!recognition){showNotice("Voice input is not supported in this browser. Try Chrome on Android.");return}
  try{recognition.start()}catch{recognition.stop()}
};
function speak(text){
  if(!("speechSynthesis" in window)){showNotice("Speech synthesis is not supported in this browser.");return}
  speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(text);utterance.lang=navigator.language||"en-US";speechSynthesis.speak(utterance);
}
$("messages").addEventListener("click",e=>{
  const row=e.target.closest(".message.assistant");if(!row)return;
  // Double-tap/click an assistant reply to read it aloud.
  if(e.detail===2)speak(row.querySelector(".bubble").textContent);
});
$("installButton").onclick=async()=>{
  if(deferredInstallPrompt){deferredInstallPrompt.prompt();await deferredInstallPrompt.userChoice;deferredInstallPrompt=null;$("installButton").hidden=true}
};
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstallPrompt=e;$("installButton").hidden=false});
if("serviceWorker" in navigator && location.protocol!=="file:"){
  window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
}
renderAll();
