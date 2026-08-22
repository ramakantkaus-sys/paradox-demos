/* Paradox Chat — reusable demo chat widget.
   Configure BEFORE including this script:
     <script>window.ParadoxChat={name:"Aster Dental",color:"#0d9488",
       phone:"+917206242521",whatsapp:"917206242521",
       services:["Implants","Whitening","Braces","Root Canal"]};</script>
     <script src="../chatbot.js"></script>
   Standalone demo (no backend): smart canned replies + booking/WhatsApp/call handoff.
*/
(function () {
  var cfg = window.ParadoxChat || {};
  var NAME = cfg.name || "our clinic";
  var COLOR = cfg.color || "#0d9488";
  var PHONE = cfg.phone || "";
  var WA = cfg.whatsapp || "";
  var SERVICES = cfg.services || [];

  // ── Real-AI (Groq) mode ────────────────────────────────────────────────
  // Paste your deployed proxy URL here ONCE to switch every demo to real AI.
  // The API key lives on the proxy, never in this file. Leave "" for the
  // built-in rule-based assistant.
  // Localhost is used ONLY when the page is actually served from localhost.
  // Hardcoding it as the default shipped a broken production call: an http:// request
  // from an https:// page (blocked as mixed content) aimed at the *visitor's* own
  // machine. It fails on every message and silently falls back to rule-based.
  //
  // For a hosted site, set window.PARADOX_GROQ_ENDPOINT or cfg.groqEndpoint to a
  // deployed proxy URL. Empty string = rule-based assistant only, which still answers
  // from the per-page ParadoxChat services / pricing / hours config.
  var IS_LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  var GROQ_ENDPOINT = window.PARADOX_GROQ_ENDPOINT || cfg.groqEndpoint ||
                      (IS_LOCAL ? "http://localhost:8000/chat" : "");

  // ---- styles ----
  var css = `
  .pchat-fab{position:fixed;right:20px;bottom:20px;z-index:9999;width:60px;height:60px;border-radius:50%;
    background:${COLOR};color:#fff;border:none;cursor:pointer;box-shadow:0 10px 30px rgba(0,0,0,.25);
    display:flex;align-items:center;justify-content:center;font-size:26px;transition:transform .2s}
  .pchat-fab:hover{transform:scale(1.08)}
  .pchat-fab .pchat-dot{position:absolute;top:2px;right:2px;width:14px;height:14px;background:#22c55e;border:2px solid #fff;border-radius:50%}
  @media(max-width:768px){.pchat-fab{bottom:76px}}
  .pchat-win{position:fixed;right:20px;bottom:90px;z-index:9999;width:360px;max-width:calc(100vw - 32px);
    height:520px;max-height:calc(100vh - 120px);background:#fff;border-radius:18px;overflow:hidden;
    box-shadow:0 24px 60px rgba(0,0,0,.3);display:none;flex-direction:column;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
  @media(max-width:768px){.pchat-win{bottom:150px}}
  .pchat-win.open{display:flex;animation:pchat-in .25s ease}
  @keyframes pchat-in{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
  .pchat-head{background:${COLOR};color:#fff;padding:14px 16px;display:flex;align-items:center;gap:10px}
  .pchat-av{width:38px;height:38px;border-radius:50%;background:rgba(255,255,255,.2);display:flex;align-items:center;justify-content:center;font-size:20px}
  .pchat-head h4{margin:0;font-size:15px;font-weight:600}
  .pchat-head p{margin:0;font-size:12px;opacity:.85}
  .pchat-x{margin-left:auto;background:none;border:none;color:#fff;font-size:22px;cursor:pointer;line-height:1}
  .pchat-body{flex:1;overflow-y:auto;padding:16px;background:#f7f8fa;display:flex;flex-direction:column;gap:10px}
  .pchat-msg{max-width:80%;padding:10px 13px;border-radius:14px;font-size:14px;line-height:1.4}
  .pchat-bot{background:#fff;color:#1f2937;border:1px solid #eef0f3;border-bottom-left-radius:4px;align-self:flex-start}
  .pchat-user{background:${COLOR};color:#fff;border-bottom-right-radius:4px;align-self:flex-end}
  .pchat-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:2px}
  .pchat-chip{background:#fff;border:1px solid ${COLOR};color:${COLOR};padding:7px 12px;border-radius:20px;font-size:13px;cursor:pointer;transition:.15s}
  .pchat-chip:hover{background:${COLOR};color:#fff}
  .pchat-cta{display:inline-block;background:${COLOR};color:#fff;text-decoration:none;padding:9px 14px;border-radius:20px;font-size:13px;font-weight:600;margin:3px 4px 0 0}
  .pchat-cta.wa{background:#22c55e}
  .pchat-foot{display:flex;gap:8px;padding:10px;border-top:1px solid #eef0f3;background:#fff}
  .pchat-in{flex:1;border:1px solid #e5e7eb;border-radius:20px;padding:9px 14px;font-size:14px;outline:none}
  .pchat-send{background:${COLOR};color:#fff;border:none;border-radius:50%;width:40px;height:40px;cursor:pointer;font-size:16px}
  .pchat-typing span{display:inline-block;width:6px;height:6px;margin:0 1px;background:#9ca3af;border-radius:50%;animation:pchat-b 1s infinite}
  .pchat-typing span:nth-child(2){animation-delay:.2s}.pchat-typing span:nth-child(3){animation-delay:.4s}
  @keyframes pchat-b{0%,60%,100%{transform:translateY(0);opacity:.5}30%{transform:translateY(-4px);opacity:1}}
  .pchat-note{text-align:center;font-size:11px;color:#9ca3af;padding:4px}`;
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  // ---- markup ----
  var fab = document.createElement("button");
  fab.className = "pchat-fab"; fab.innerHTML = '💬<span class="pchat-dot"></span>';
  fab.setAttribute("aria-label", "Chat with us");
  var win = document.createElement("div"); win.className = "pchat-win";
  win.innerHTML =
    '<div class="pchat-head"><div class="pchat-av">🤖</div><div><h4>' + NAME + ' Assistant</h4>' +
    '<p>● Online — replies instantly</p></div><button class="pchat-x" aria-label="Close">×</button></div>' +
    '<div class="pchat-body" id="pchat-body"></div>' +
    '<div class="pchat-foot"><input class="pchat-in" id="pchat-in" placeholder="Type your message..."/>' +
    '<button class="pchat-send" id="pchat-send">➤</button></div>' +
    '<div class="pchat-note">⚡ AI-powered assistant · demo</div>';
  document.body.appendChild(fab); document.body.appendChild(win);

  var body = win.querySelector("#pchat-body");
  var input = win.querySelector("#pchat-in");

  function esc(s){var d=document.createElement("div");d.textContent=s;return d.innerHTML;}
  function scroll(){body.scrollTop = body.scrollHeight;}
  function addBot(html){var m=document.createElement("div");m.className="pchat-msg pchat-bot";m.innerHTML=html;body.appendChild(m);scroll();}
  function addUser(t){var m=document.createElement("div");m.className="pchat-msg pchat-user";m.textContent=t;body.appendChild(m);scroll();}
  function chips(arr){
    var w=document.createElement("div");w.className="pchat-chips";
    arr.forEach(function(t){var c=document.createElement("button");c.className="pchat-chip";c.textContent=t;
      c.onclick=function(){handle(t);};w.appendChild(c);});
    body.appendChild(w);scroll();
  }
  function handoff(){
    var h='';
    if(PHONE) h+='<a class="pchat-cta" href="tel:'+PHONE+'">📞 Call now</a>';
    if(WA) h+='<a class="pchat-cta wa" href="https://wa.me/'+WA+'" target="_blank">💬 WhatsApp</a>';
    return h;
  }
  function showTyping(){
    var t=document.createElement("div");t.className="pchat-msg pchat-bot pchat-typing";
    t.innerHTML="<span></span><span></span><span></span>";body.appendChild(t);scroll();return t;
  }
  function typing(cb){var t=showTyping();setTimeout(function(){t.remove();cb();},700);}

  // ── Groq conversation ──
  var HISTORY=[];
  function sysPrompt(){
    return cfg.groqSystem || ("You are the warm, professional virtual assistant for "+NAME+
      ", a local clinic. Services offered: "+(SERVICES.join(", ")||"various treatments")+
      ". Help visitors book an appointment (guide them to the booking form on this page, or to WhatsApp/call), "+
      "and answer questions about services, timings, location and pricing. Mention 0% EMI / cashless insurance when relevant. "+
      "Never give a specific medical diagnosis or prescription — recommend an in-person consultation instead. "+
      "Keep every reply friendly and under 60 words.");
  }
  function askGroq(text){
    HISTORY.push({role:"user",content:text});
    return fetch(GROQ_ENDPOINT,{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({system:sysPrompt(),messages:HISTORY.slice(-8)})})
      .then(function(r){return r.ok?r.json():null;})
      .then(function(d){
        var msg=d&&(d.reply||"").trim();
        if(!msg) return null;
        HISTORY.push({role:"assistant",content:msg});
        return msg;
      }).catch(function(){return null;});
  }

  var DEFAULT_CHIPS=["Book appointment","Our services","Timings & location","Talk to a human"];

  function reply(text){
    var q=text.toLowerCase();
    if(/book|appoint|slot|schedule|visit/.test(q)){
      addBot("Wonderful! 😊 You can book in under a minute. I'll take you to our booking form — or reach us directly:" +
        "<div style='margin-top:8px'><a class='pchat-cta' href='#contact' onclick='window.__pchatClose&&window.__pchatClose()'>📅 Open booking form</a>"+handoff()+"</div>");
    } else if(/service|treat|procedure|offer|do you/.test(q)){
      var list = SERVICES.length ? SERVICES.map(function(s){return "• "+esc(s);}).join("<br>") : "a full range of treatments";
      addBot("We offer:<br>"+list+"<br><br>Want to book a consultation to discuss the right option for you?");
      chips(["Book appointment","Talk to a human"]);
    } else if(/time|timing|hour|open|close|when/.test(q)){
      addBot("We're open <b>Mon–Sat</b> (see the Contact section for exact hours). Shall I help you book a slot?");
      chips(["Book appointment","Timings & location"]);
    } else if(/where|location|address|reach|direction|map/.test(q)){
      addBot("You'll find our full address and a map in the <b>Contact</b> section at the bottom of the page. Need directions on WhatsApp?");
      addBot(handoff());
    } else if(/price|cost|fee|charge|much|emi|insurance/.test(q)){
      addBot("Costs depend on your specific needs, and we offer <b>0% EMI</b> and cashless insurance. The best way is a quick consultation — shall I book you in?");
      chips(["Book appointment","Talk to a human"]);
    } else if(/human|call|talk|agent|person|contact|phone/.test(q)){
      addBot("Of course — here's how to reach our team directly:");
      addBot(handoff());
    } else if(/hi|hello|hey|namaste|good/.test(q)){
      addBot("Hi there! 👋 How can I help you today?");
      chips(DEFAULT_CHIPS);
    } else {
      addBot("I can help with <b>bookings, services, timings, pricing and location</b> — or connect you with our team. What would you like?");
      chips(DEFAULT_CHIPS);
    }
  }
  function handle(text){
    addUser(text);
    if(GROQ_ENDPOINT){
      var t=showTyping();
      askGroq(text).then(function(msg){
        t.remove();
        if(msg){addBot(esc(msg).replace(/\n/g,"<br>"));}
        else{reply(text);}   // graceful fallback to rule-based
      });
    } else {
      typing(function(){reply(text);});
    }
  }

  var started=false;
  function open(){
    win.classList.add("open");
    if(!started){started=true;
      typing(function(){
        addBot("Hi! 👋 I'm "+NAME+"'s virtual assistant. I'm here 24/7 to help you book, answer questions and more.");
        chips(DEFAULT_CHIPS);
      });
    }
  }
  function close(){win.classList.remove("open");}
  window.__pchatClose=close;
  fab.onclick=function(){win.classList.contains("open")?close():open();};
  win.querySelector(".pchat-x").onclick=close;
  win.querySelector("#pchat-send").onclick=function(){var v=input.value.trim();if(v){handle(v);input.value="";}};
  input.addEventListener("keydown",function(e){if(e.key==="Enter"){var v=input.value.trim();if(v){handle(v);input.value="";}}});
})();
