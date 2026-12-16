/* Terminal-style RAG chat about Abuzar: client-side retrieval over a
   profile knowledge base, suggested questions, typing effect. */
(function(){
 if(window.__abuzarChat)return;window.__abuzarChat=true;
 const KB=[
  {k:'who is abuzar muhammad abu zar qureshi about introduce himself profile',a:'Muhammad Abu Zar Qureshi is a Software Developer and IT Manager based in Lahore, Pakistan. He works remotely as a Software Developer for Kiss Peter Pal E.V. in Hungary and as IT Manager at Siddiqia Rice Mills.'},
  {k:'where based location live lahore pakistan country city',a:'Abuzar is based in Lahore, Pakistan, and works remotely with a team in Hungary.'},
  {k:'hungary hungarian remote kiss peter pal europe law legal',a:'Since July 2026 Abuzar has worked remotely from Lahore as a Software Developer for Kiss Peter Pal E.V. in Hungary, on software architecture, backend logic, API integration, system maintenance, code quality, and AI work related to Hungarian law.'},
  {k:'siddiqia rice mills it manager erp database network server microsoft 365 google workspace',a:'Since March 2026 Abuzar has been IT Manager at Siddiqia Rice Mills in Lahore, supporting IT operations, ERP and database administration, network and server management, user access, Microsoft 365 and Google Workspace administration, and AI automation.'},
  {k:'experience work history jobs career previous iget operations research development head',a:'Experience: Software Developer at Kiss Peter Pal E.V., Hungary remote (Jul 2026-present); IT Manager at Siddiqia Rice Mills (Mar 2026-present); Head of IT at IGET Solutions (Aug 2025-Feb 2026); Research and Development Engineer at IGET Solutions (Apr 2025-Feb 2026); Operations Manager at IGET Solutions (Apr 2023-Feb 2026).'},
  {k:'certifications certificate certification credentials iso 27001 lead auditor ceh ethical hacker google cybersecurity machine learning',a:'Abuzar has 15 LinkedIn certifications, including ISO/IEC 27001:2022 Lead Auditor (Mastermind Assurance, Dec 2025), Google Cybersecurity (Aug 2025), Certified Ethical Hacker (CEH), Machine Learning with Python (freeCodeCamp), Ethical Hacking Essentials (EC-Council), and Introduction to Programming Using Python. See the Certificates page for credential links.'},
  {k:'skills tech stack technologies python react backend api sql cybersecurity automation tools',a:'Skills include Python, React, backend development, API integration, software architecture, ERP administration, SQL databases, network and server management, Microsoft 365, Google Workspace, cybersecurity (ISO/IEC 27001, CEH), machine learning, data analysis, and AI automation.'},
  {k:'projects work portfolio built ai hungarian law erp website',a:'Projects and work areas: AI for Hungarian law (remote Hungary role), ERP and IT operations at Siddiqia Rice Mills, IT infrastructure and R&D at IGET Solutions, cybersecurity practice, AI automation, and this animated multi-page React portfolio on GitHub Pages. See the Projects page.'},
  {k:'contact reach email linkedin github hire connect message',a:'You can contact Abuzar through LinkedIn: linkedin.com/in/muhammad-abu-zar-qureshi — or see his code on GitHub: github.com/muhammadabuzarqureshi. His website is muhammadabuzarqureshi.github.io.'},
  {k:'education study university avionics superior degree',a:'Abuzar has been studying Avionics at Superior University since October 2022, alongside his professional work in software, IT, and cybersecurity.'},
  {k:'cybersecurity security hacking iso audit compliance',a:'Cybersecurity is a core focus: Abuzar is an ISO/IEC 27001:2022 Lead Auditor and holds CEH, Google Cybersecurity, Ethical Hacking Essentials, Cyber Security, and Network Security certifications, with work in access control and account security.'},
  {k:'ai automation artificial intelligence machine learning data',a:'Abuzar works on AI automation for routine business processes and AI related to Hungarian law, and holds Machine Learning with Python (freeCodeCamp) and Learning Data Science certifications.'},
  {k:'cv resume download',a:'Abuzar CV is on this site at muhammadabuzarqureshi.github.io/cv.html — use the View CV button on the home page.'},
  {k:'website site github pages react portfolio',a:'This is a multi-page React portfolio hosted free on GitHub Pages at muhammadabuzarqureshi.github.io, with Home, About, Experience, Projects, Certificates, Skills, and Contact pages.'},
  {k:'when start started current roles date',a:'According to his LinkedIn profile, Abuzar started as IT Manager at Siddiqia Rice Mills in March 2026 and as a Software Developer at Kiss Peter Pal E.V. in July 2026.'}
 ];
 const SUGGESTED=['Who is Abuzar?','What does he do in Hungary?','What certifications does he hold?','What are his skills?','How can I contact him?'];
 const style=document.createElement('style');
 style.textContent='#ragBtn{position:fixed;right:20px;bottom:20px;z-index:9998;background:#0b1220;color:#7dd3fc;border:1px solid #38bdf8;border-radius:999px;padding:12px 20px;font:700 14px ui-monospace,Menlo,Consolas,monospace;cursor:pointer;box-shadow:0 10px 30px rgba(0,0,0,.5)}#ragBtn:hover{background:#10294f}#ragTerm{position:fixed;right:20px;bottom:78px;z-index:9998;width:min(400px,calc(100vw - 32px));height:min(520px,calc(100vh - 120px));display:none;flex-direction:column;background:rgba(4,10,18,.97);border:1px solid #1f4d6b;border-radius:14px;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,.65);font-family:ui-monospace,Menlo,Consolas,monospace}#ragTerm.open{display:flex}.ragHead{display:flex;align-items:center;gap:8px;padding:11px 14px;background:#0b1a2e;border-bottom:1px solid #1f4d6b;color:#a5f3fc;font-size:13px;font-weight:700}.ragDot{width:11px;height:11px;border-radius:50%}.ragClose{margin-left:auto;background:none;border:0;color:#a5f3fc;font-size:18px;cursor:pointer;line-height:1}#ragLog{flex:1;overflow-y:auto;padding:14px;font-size:13.5px;line-height:1.55;color:#d7f9e3}.ragUser{color:#7dd3fc;margin:12px 0 4px;word-wrap:break-word}.ragBot{color:#d7f9e3;white-space:pre-wrap;word-wrap:break-word}.ragPrompt{color:#4ade80;font-weight:700}#ragChips{display:flex;flex-wrap:wrap;gap:7px;padding:0 14px 10px}.ragChip{background:#0b1a2e;color:#a5f3fc;border:1px solid #1f4d6b;border-radius:999px;padding:6px 11px;font:600 12px ui-monospace,monospace;cursor:pointer}.ragChip:hover{border-color:#38bdf8}#ragForm{display:flex;gap:8px;padding:12px 14px;border-top:1px solid #1f4d6b;background:#071426}#ragInput{flex:1;background:#040a12;border:1px solid #1f4d6b;border-radius:8px;color:#d7f9e3;padding:10px 12px;font:13.5px ui-monospace,monospace;outline:none}#ragInput:focus{border-color:#38bdf8}#ragSend{background:#38bdf8;color:#04101e;border:0;border-radius:8px;padding:10px 16px;font:800 13px ui-monospace,monospace;cursor:pointer}.ragCaret{display:inline-block;width:8px;height:14px;background:#4ade80;vertical-align:-2px;animation:ragBlink 1s steps(1) infinite}@keyframes ragBlink{50%{opacity:0}}';
 document.head.appendChild(style);
 const btn=document.createElement('button');btn.id='ragBtn';btn.type='button';btn.textContent='>_ Ask about Abuzar';btn.setAttribute('aria-label','Open terminal chat about Abuzar');
 const term=document.createElement('section');term.id='ragTerm';term.setAttribute('aria-label','Terminal chat about Abuzar');
 term.innerHTML='<div class="ragHead"><span class="ragDot" style="background:#f87171"></span><span class="ragDot" style="background:#facc15"></span><span class="ragDot" style="background:#4ade80"></span><span>abuzar@portfolio: ~/ask</span><button class="ragClose" type="button" aria-label="Close chat">&times;</button></div><div id="ragLog" aria-live="polite"></div><div id="ragChips"></div><form id="ragForm"><input id="ragInput" autocomplete="off" placeholder="Ask about Abuzar..." aria-label="Ask about Abuzar"><button id="ragSend" type="submit">Run</button></form>';
 document.body.appendChild(btn);document.body.appendChild(term);
 const log=term.querySelector('#ragLog'),input=term.querySelector('#ragInput'),chips=term.querySelector('#ragChips');
 let greeted=false,typing=null;
 function scroll(){log.scrollTop=log.scrollHeight;}
 function addUser(q){const d=document.createElement('div');d.className='ragUser';d.innerHTML='<span class="ragPrompt">visitor@web:~$</span> ';d.appendChild(document.createTextNode(q));log.appendChild(d);scroll();}
 function typeBot(text){
  if(typing)clearInterval(typing);
  const d=document.createElement('div');d.className='ragBot';d.innerHTML='<span class="ragPrompt">abuzar@portfolio:~$</span> ';
  const span=document.createElement('span');const caret=document.createElement('span');caret.className='ragCaret';
  d.appendChild(span);d.appendChild(caret);log.appendChild(d);scroll();
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){span.textContent=text;caret.remove();scroll();return;}
  let i=0;typing=setInterval(()=>{i+=2;span.textContent=text.slice(0,i);scroll();if(i>=text.length){clearInterval(typing);typing=null;caret.remove();}},14);
 }
 function retrieve(q){
  const words=q.toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(w=>w.length>2);
  let best=null,bestScore=0;
  for(const entry of KB){let score=0;for(const w of words){if(entry.k.split(' ').includes(w))score+=2;else if(entry.k.includes(w))score+=1;}if(score>bestScore){bestScore=score;best=entry;}}
  if(!best||bestScore===0)return "I can only answer from Abuzar's profile data. Try asking about his experience, Hungary remote work, Siddiqia IT role, certifications, skills, projects, education, or contact details.";
  return best.a;
 }
 function ask(q){q=(q||'').trim();if(!q)return;addUser(q);setTimeout(()=>typeBot(retrieve(q)),220);}
 SUGGESTED.forEach(s=>{const c=document.createElement('button');c.type='button';c.className='ragChip';c.textContent=s;c.addEventListener('click',()=>ask(s));chips.appendChild(c);});
 term.querySelector('#ragForm').addEventListener('submit',e=>{e.preventDefault();const q=input.value;input.value='';ask(q);});
 term.querySelector('.ragClose').addEventListener('click',()=>term.classList.remove('open'));
 btn.addEventListener('click',()=>{term.classList.toggle('open');if(term.classList.contains('open')){input.focus();if(!greeted){greeted=true;typeBot('Hello. I am a terminal assistant trained on Abuzar profile data (client-side RAG). Ask me about his experience, certifications, skills, projects, or how to contact him.');}}});
})();
