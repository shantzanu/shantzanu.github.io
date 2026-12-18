(() => {
  'use strict';
  const one = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const links = {
    profile: 'https://github.com/shantzanu',
    deals: '',
    stock: 'https://github.com/shantzanu/Pharma-Pulse'
  };
  for (const link of all('[data-source]')) {
    const href = links[link.dataset.source];
    if (href && /^https:\/\/github\.com\/[a-z0-9-]+(?:\/[a-z0-9_.-]+)?\/?$/i.test(href)) {
      link.href = href;
      link.hidden = false;
    }
  }

  // Standalone API examples. Each request starts with a fresh sample record.
  const inventory = [
    { batch: 'AX-21', daysLeft: 5 },
    { batch: 'RM-03', daysLeft: 24 },
    { batch: 'HL-17', daysLeft: 63 }
  ];
  function simulate(kind, role, raw) {
    const response = (status, body, tip, database = false) => ({status, body, tip, database});
    const bad = text => response('400 Bad Request', {error: text}, 'Correct the request and try again. No database calls were made.');
    if (kind === 'stock') {
      const days = Number(raw);
      if (!/^\d+$/.test(raw) || !Number.isInteger(days) || days < 1 || days > 90)
        return bad('Use a whole number from 1 to 90.');
      const batches = inventory.filter(item => item.daysLeft <= days);
      return response('200 OK', {days, count: batches.length, batches},
        batches.length === 1 ? 'One batch expires within this window.' :
          batches.length + ' batches expire within this window.', true);
    }
    if (role !== 'manager') return response('403 Forbidden',
      {error: 'A manager role is required.'}, 'The role check stopped this request before it reached MySQL. Switch to Manager and try again.');
    let record;
    try { record = JSON.parse(raw); } catch { return bad('The request body must be valid JSON.'); }
    if (record === null || typeof record !== 'object' || Array.isArray(record) ||
        Object.keys(record).length !== 1 || !['OPEN', 'WON', 'LOST'].includes(record.stage))
      return bad('Send one stage field with the value OPEN, WON, or LOST.');
    return response('200 OK', {id: 42, account: 'Studio North', stage: record.stage},
      'The manager passed the permission check. The sample update reached MySQL.', true);
  }

  function initPlayground() {
    const lab = one('#playground');
    const modeKeys = all('[data-demo]');
    const layers = all('[data-layer]');
    const role = one('#api-role'), body = one('#api-payload'), days = one('#api-days');
    const status = one('#http-status'), result = one('#json-result'), tip = one('#result-tip');
    const sequence = one('.stations');
    const explanations = {
      deals: [
        'The React client sends a proposed change to a deal’s stage.',
        'Spring Boot checks the user’s role and validates the new stage before saving.',
        'MySQL stores the new deal stage only after the request passes both checks.'
      ],
      stock: [
        'The Angular client sends the number of days to check for expiring batches.',
        'Spring Boot validates the number of days and calculates the alert window.',
        'MySQL returns the batches that fall inside the requested window.'
      ]
    };
    let mode = 'deals', clock;
    function explain(i) {
      layers.forEach((button,index) => button.setAttribute('aria-pressed', String(index === i)));
      one('#trace-note').textContent = explanations[mode][i];
    }
    function endpoint() {
      one('#resource').textContent = mode === 'deals' ? '/api/deals/42' : '/api/inventory/expiring?days=' + (days.value || '');
    }
    function clearResult() {
      clearTimeout(clock);
      sequence.removeAttribute('data-run');
      status.textContent = 'Ready';
      status.removeAttribute('data-outcome');
      result.textContent = 'Send a request to see the response here.';
      tip.textContent = mode === 'deals' ? 'Compare the same request as a viewer and as a manager.' :
        'Compare 7 days with 30 days to see which batches join the list.';
      endpoint();
    }
    function choose(kind) {
      mode = kind;
      lab.dataset.project = kind;
      const editing = kind === 'deals';
      modeKeys.forEach(key => key.setAttribute('aria-pressed', String(key.dataset.demo === kind)));
      one('#client-name').textContent = editing ? 'React.js' : 'Angular';
      one('#method').textContent = editing ? 'PATCH' : 'GET';
      one('#deal-fields').hidden = !editing;
      one('#stock-fields').hidden = editing;
      clearResult();
      explain(0);
    }
    for (const key of modeKeys) key.addEventListener('click', () => choose(key.dataset.demo));
    for (const link of all('[data-api]')) link.addEventListener('click', () => {
      choose(link.dataset.api);
      if (mode === 'deals') role.value = one('input[name="role"]:checked').value;
      else days.value = one('input[name="window"]:checked').value;
      endpoint();
      requestAnimationFrame(() => one('#lab-title').focus({preventScroll:true}));
    });
    layers.forEach((key, i) => key.addEventListener('click', () => explain(i)));
    one('#restore-example').addEventListener('click', () => {
      if (mode === 'deals') { body.value = body.defaultValue; role.value = 'viewer'; }
      else days.value = '30';
      choose(mode);
    });
    [role, body, days].forEach(field => field.addEventListener('input',clearResult));
    one('#sample-request').addEventListener('submit', e => {
      e.preventDefault();
      const reply = simulate(mode, role.value, mode === 'deals' ? body.value : days.value);
      clearResult();
      status.textContent = 'Running…';
      result.textContent = 'Checking request…';
      tip.textContent = '';
      void sequence.offsetWidth;
      sequence.dataset.run = reply.database ? 'pass' : 'stop';
      function finish() {
        status.textContent = reply.status;
        status.dataset.outcome = reply.database ? 'ok' : 'error';
        result.textContent = JSON.stringify(reply.body, null, 2);
        result.scrollTop = 0;
        tip.textContent = reply.status + ' · ' + reply.tip;
        explain(reply.database ? 2 : 1);
      }
      if (reduced.matches) finish();
      else clock = setTimeout(finish, reply.database ? 920 : 480);
    });
    choose(mode);
  }

  function initPass() {
    const face = one('.pass'), area = one('.pass-stage'), rope = all('.cord path');
    let x=0, y=0, vx=0, vy=0, active=null, frame=0, last=0, moved=false;
    let bounds = {x:40, y:26}, ropeX=1, ropeY=1;
    function measure() {
      ropeX = 300 / Math.max(1,area.clientWidth);
      ropeY = 110 / Math.max(1,face.offsetTop+12);
      bounds.x = Math.max(6,(area.clientWidth - face.offsetWidth)/2 - 8);
      bounds.y = Math.max(8,Math.min(40,(area.clientHeight - face.offsetHeight)/2 - 6));
    }
    function render() {
      const angle = -3 + Math.max(-10,Math.min(10,-x*.09+vx*.005));
      face.style.transform = 'translate3d('+x+'px,'+y+'px,0) rotate('+angle+'deg)';
      const endX=150+x*ropeX;
      const endY=92+y*ropeY;
      const d='M150 6 Q'+(144+(endX-150)*.26)+' '+(endY*.78)+' '+endX+' '+endY;
      for(const path of rope) path.setAttribute('d',d);
    }
    function animate(now) {
      const dt=Math.min(.032,Math.max(0,(now-last)/1000));
      last=now;
      // A damped spring keeps the pass attached to its pin.
      vx+=(-95*x-10*vx)*dt;
      vy+=(-145*y-17*vy)*dt;
      x+=vx*dt;y+=vy*dt;
      if (reduced.matches || Math.abs(x)+Math.abs(y)+Math.abs(vx)+Math.abs(vy)<.55) {
        x=y=vx=vy=frame=0;
      } else frame=requestAnimationFrame(animate);
      render();
    }
    function release() {
      active=null;
      face.classList.remove('dragging');
      cancelAnimationFrame(frame);
      last=performance.now();
      frame=requestAnimationFrame(animate);
    }
    function limit(n,v) { return Math.max(-n,Math.min(n,v)); }
    face.addEventListener('pointerdown',e=>{
      if(!e.isPrimary || e.button!==0 || active) return;
      measure();
      cancelAnimationFrame(frame);
      active={id:e.pointerId,x:e.clientX-x,y:e.clientY-y,at:performance.now(),startX:e.clientX,startY:e.clientY};
      vx=vy=0;
      moved=false;
      face.setPointerCapture(e.pointerId);
      face.classList.add('dragging');
    });
    face.addEventListener('pointermove',e=>{
      if(!active||active.id!==e.pointerId) return;
      if(Math.hypot(e.clientX-active.startX,e.clientY-active.startY)>5) moved=true;
      if(!moved) return;
      const now=performance.now(),dt=Math.max(12,now-active.at)/1000;
      const a=limit(bounds.x,e.clientX-active.x),b=limit(bounds.y,e.clientY-active.y);
      vx=limit(260,(a-x)/dt);vy=limit(170,(b-y)/dt);
      x=a;y=b;active.at=now;
      render();
    });
    for(const event of ['pointerup','pointercancel','lostpointercapture']) face.addEventListener(event,e=>{
      if(active && active.id===e.pointerId) release();
    });
    face.addEventListener('click',e=>{
      if(moved&&e.detail!==0){moved=false;return;}
      const flipped=face.getAttribute('aria-pressed')!=='true';
      face.setAttribute('aria-pressed',String(flipped));
      one('.pass-front').setAttribute('aria-hidden',String(flipped));
      one('.pass-back').setAttribute('aria-hidden',String(!flipped));
      face.setAttribute('aria-label',flipped ? 'What I’m learning. Spring AI, tool calling and structured JSON. Flip to the front.' :
        'Shantanu Marjive, Java Backend Developer, Pune. Flip to see what I’m learning.');
    });
    face.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key))return;
      e.preventDefault();measure();
      x=limit(bounds.x,x+(e.key==='ArrowLeft'?-38:e.key==='ArrowRight'?38:0));
      y=limit(bounds.y,y+(e.key==='ArrowUp'?-22:e.key==='ArrowDown'?22:0));
      render();release();
    });
    measure();render();
    const layoutPass=()=>{measure();render()};
    if ('ResizeObserver' in window) {
      const observer=new ResizeObserver(layoutPass);
      observer.observe(area);
      observer.observe(face);
    } else window.addEventListener('resize',layoutPass);
  }

  // A small supervised nearest-neighbour classifier, trained entirely in memory
  // on labelled example questions. Every reply is grounded in the portfolio.
  function trainGuide() {
    const topics = [
      ['intro','about','About me','I’m Shantanu Marjive, a Java backend developer based in Pune, India. I’ve built Spring Boot APIs for sales, pharmacy inventory, and student records.',
        'about|biography|bio|who are you|tell me about yourself|introduce yourself|who is shantanu marjive|location|where are you based|where do you live|your city|name|what do you do|profile|background|pune|what is your job'],
      ['work','projects','Selected work','My two featured projects are AltLeads CRM for sales teams and PharmaPulse for pharmacies. Try the role check and expiry alerts to see how their rules work.',
        'projects|project|what have you built|show me your work|what applications have you developed|portfolio|what did you build|both projects|which projects did you work on|best work|personal projects|examples of work|demos|side projects'],
      ['sales','projects','AltLeads CRM','For AltLeads CRM, I built backend services to manage leads, schedule meetings, and track deals. The APIs handle errors consistently for web, iOS, and Android clients. I also implemented login and role-based permissions.',
        'altleads|altleads crm|crm|sales|sales project|deals|leads|client apps|how does altleads work|what did you build in altleads|meetings|lead management|mobile clients|tech stack of altleads|which project uses java 17|android ios'],
      ['pharma','projects','PharmaPulse','PharmaPulse tracks medicine stock in real time and warns staff before batches expire. I also built billing, invoices, sales and purchase reports, and supplier records. Its stack includes Java, Spring Boot, Angular, and MySQL.',
        'pharmapulse|pharma pulse|pharmacy project|pharmacy|suppliers|invoicing|stock management|inventory|medicine|what does pharmapulse do|expiry alerts|billing|how does the expiry window work|which project uses angular|pharmapulse tech stack'],
      ['experience','about','Experience','I spent six months as a Java Backend Intern at S2P Tech Solution in Nagpur, from March through August 2025. I built APIs for student records and fees, worked on MySQL queries, and configured Spring Security.',
        'experience|work experience|experience in java|how many years of experience|internship|intern|what did you do during your internship|what was your role at s2p|where have you worked|how long did you work|where did you intern|employment history|professional experience|how much experience do you have|s2p|previous company|student records|fees|nagpur internship'],
      ['stack','skills','My toolkit','I work with Java 8, 11, and 17, Spring Boot, Spring MVC, Spring Security, REST APIs, and MySQL. I also use Hibernate and Spring Data JPA for persistence.',
        'skills|java skills|java|spring|spring boot|tech stack|technical skills|what programming languages do you know|languages|technology|technologies|backend|what frameworks do you use|versions of java|java 17|how do you use spring boot|core java|what technologies do you know|what are you good at|what can you do|backend stack|strongest skills'],
      ['sql','skills','Database skills','At S2P Tech Solution I designed MySQL schemas, mapped Java entities with JPA, and optimized SQL queries. Both featured projects also use MySQL.',
        'mysql|sql|database|databases|data access|query performance|hibernate|jpa|sql optimization|what database did you use|schema design|how have you worked with mysql|orm|persistence'],
      ['security','playground','Try the permission check','I used Spring Security for authentication and role-based access. In the example CRM request, a viewer gets 403 Forbidden, while a manager can update the deal. You can try both in the playground.',
        'spring security|security|authentication|authorization|access control|role based permissions|login|who can change the deal|why 403|forbidden|permissions|viewer|manager|how do you secure your apis'],
      ['tools','skills','Developer tools','I use Git for version control, Maven for builds and Postman to check API responses. My toolkit also includes VS Code and Eclipse. I participated in code reviews and Agile sprints during my internship.',
        'postman|tools|developer tools|git|maven|testing tools|version control|eclipse|vs code|agile|code reviews|how do you test apis'],
      ['cloud','skills','Web and cloud','AltLeads CRM uses React.js and AWS, while PharmaPulse uses Angular. My focus in both projects was the Java backend.',
        'cloud|aws|frontend|web apps|react|angular|javascript|front end|web development|what about aws'],
      ['study','about','Education','I completed an MCA at G H Raisoni University, Amravati (CGPA 7.43) and a BCA at Kamla Nehru Mahavidyalaya, Nagpur (CGPA 7.35).',
        'education|college|degree|degrees|qualifications|academic background|what did you study|where did you study|university|mca|bca|cgpa|grades|bachelor|masters|graduate|educational qualification'],
      ['learning','skills','Currently exploring','I’m learning Spring AI, prompt engineering, tool calling, and structured JSON. I’m interested in how Java services can use AI agents. I list these as learning topics.',
        'learning|what are you learning|ai|ai skills|do you know ai|spring ai|agentic ai|ai agents|tools for ai|prompt engineering|tool calling|what are you exploring|what are you currently learning|artificial intelligence|what next'],
      ['api','playground','API playground','The playground runs sample requests on your device. Try a PATCH with both roles in AltLeads, then change the GET request’s expiry window in PharmaPulse. The diagram shows which layers each example reaches.',
        'api|apis|rest api|rest apis|playground|how do the demos work|architecture|system design|show me a request|demo endpoints|api playground|what is the architecture|api examples|sample json|http|how does it work'],
      ['cv','resume','Download résumé','My résumé includes project details, technical skills, internship experience, and education. You can download the PDF here.',
        'cv|resume|pdf|download cv|download resume|can i get your resume|where is your resume|curriculum vitae'],
      ['contact','contact','Contact me','You can email me at shantanumarjive.ind@gmail.com or reach me on LinkedIn. Please contact me directly about availability and roles.',
        'contact|email|mail|linkedin|hire|hiring|connect|recruiter|job opportunities|can we talk|available for work|freelance|available for hire|are you open to opportunities|how can i reach you|what is your email|availability|open to work|are you looking for a job|when can you join|notice period|are you available|phone number|get in touch'],
      ['code','github','GitHub profile','My GitHub username is @shantzanu.',
        'github|git hub|source code|github profile|repository|repositories|repo|github link|share code|can i see your code|shantzanu'],
      ['hello','projects','See my work','Hi! I can answer questions about Shantanu’s projects, internship, tools, studies, or contact details.',
        'hello|hi|hey|hey there|hi there|namaste|help|thanks|thank you|what can i ask']
    ];
    const stop = new Set('a an the and is am are be do does did i to in you your yours has have he she his her me about can my of for on at with it tell please shantanu'.split(' '));
    function tokens(sentence) {
      return (sentence.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\b(react|node)\.js\b/g,'$1').match(/[a-z0-9]+/g)||[]).filter(w=>!stop.has(w));
    }
    const documents=[], frequencies=new Map();
    for(const item of topics) for(const example of item[4].split('|')){
      const words=Array.from(new Set(tokens(example)));
      if(!words.length) continue;
      for(const word of words) frequencies.set(word,1+(frequencies.get(word)||0));
      documents.push({words,item});
    }
    function weight(w) {return Math.log((documents.length+1)/(1+(frequencies.get(w)||0)))+1;}
    function norm(words) {return Math.sqrt(words.reduce((sum,w)=>sum+weight(w)**2,0));}
    const generic = new Set('how what where when why who which will get give show share see much many long years did full more all using any would could has help about look good please like'.split(' '));
    const fallback={id:'unknown',text:'I can answer from the portfolio only. Try asking about Java, the internship, a project, or how to get in touch.',dest:'contact',label:'Contact Shantanu'};
    return input=>{
      const simple=input.trim().toLowerCase().replace(/[^a-z0-9 ]/g,'');
      const words=Array.from(new Set(tokens(input)));
      if (/\b(git\s*hub|repos?|repositories|repository|code|source)\b/.test(simple)) {
        if (/\b(pharma\s*pulse|pharmacy|pharma)\b/.test(simple)) {
          return {id:'pharmaRepo',dest:'stock',label:'Pharma-Pulse on GitHub',text:'Here’s the public repository for PharmaPulse.'};
        }
        if (/\b(alt\s*leads|crm)\b/.test(simple)) {
          return {id:'salesRepo',dest:'contact',label:'Contact me',text:'I haven’t linked a public AltLeads repository. You can try the deal permissions demo or contact me about the project.'};
        }
        if (/\b(git\s*hub|shantzanu)\b/.test(simple)) {
          return {id:'code',dest:'github',label:'GitHub profile',text:'My GitHub username is @shantzanu.'};
        }
      }
      if (/^(about|about you|shantanu|who are you|tell me about (you|shantanu)|who is shantanu|what do you do)$/.test(simple)) words.push('profile');
      if(!words.length) return fallback;
      if (words.length===1 && words[0]==='help') words.push('hello');
      const queryLength=norm(words);
      let best=0, hit;
      for(const {words:sample,item} of documents) {
        if(!sample.some(word=>words.includes(word)&&!generic.has(word))) continue;
        let dot=0;
        for(const word of sample) if(words.includes(word))dot+=weight(word)**2;
        if(!dot)continue;
        const similarity=dot/(queryLength*norm(sample));
        if(similarity>best){best=similarity;hit=item;}
      }
      if(!hit || best<.39) return fallback;
      const [id,dest,label,text]=hit;
      return {id,dest,label,text};
    };
  }

  function initGuide() {
    const ask=one('#assistant'), log=one('.qa-log'), input=one('#ask-input');
    const answer=trainGuide();
    const intro=log.firstElementChild;
    function reply(raw) {
      const q=raw.trim().slice(0,260);
      if(!q){input.focus();return;}
      const response=answer(q);
      const question=document.createElement('p');
      question.className='question';question.textContent=q;
      const para=document.createElement('p');
      para.className='answer';para.textContent=response.text;
      const go=document.createElement('a');
      go.textContent=response.label;
      if(response.dest==='resume'){
        const cv=one('.download');
        go.href=cv.href;go.download=cv.download;
      } else if(response.dest==='github' || response.dest==='stock'){
        go.href=response.dest==='stock' ? links.stock : links.profile;go.target='_blank';go.rel='noopener noreferrer';
      } else {
        go.href='#'+response.dest;
        go.addEventListener('click',()=>ask.close());
      }
      para.appendChild(go);
      log.append(question,para);
      while(log.childElementCount>21){intro.nextElementSibling.remove();intro.nextElementSibling.remove();}
      input.value='';
      log.scrollTop=log.scrollHeight;
    }
    one('#ask-form').addEventListener('submit',e=>{e.preventDefault();reply(input.value);});
    all('.quick-asks button').forEach(key=>key.addEventListener('click',()=>reply(key.textContent)));
    one('#clear-qa').addEventListener('click',()=>{
      log.replaceChildren(intro);input.value='';input.focus();
    });
  }
  initPlayground();
  initPass();
  initGuide();
})();
