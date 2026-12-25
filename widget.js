(()=>{var j="input,select,textarea,[contenteditable],[data-private],[data-buglens-private]",I="iframe,object,embed,video,canvas,svg foreignObject",P='script,noscript,template,base,meta,link:not([rel="stylesheet"]),[data-buglens-ignore]';function C(n,b,w){if(n.nodeType===3)return b.createTextNode(n.data);if(n.nodeType!==1||n.matches(P))return null;let t=n.matches(j);if(t||n.matches(I)||n.shadowRoot||n.localName.includes("-")){let c=n.getBoundingClientRect();if(!c.width||!c.height)return null;let o=b.createElement("div"),r=getComputedStyle(n);return Object.assign(o.style,{display:r.display==="inline"?"inline-block":r.display,width:c.width+"px",height:c.height+"px",maxWidth:"100%",boxSizing:"border-box",margin:r.margin,position:r.position,top:r.top,left:r.left,borderRadius:"5px",background:t?"#182132":"#cdd4de"}),t?w.masked++:w.omitted++,o}let p=b.importNode(n,!1);for(let c of Array.from(p.attributes))(/^on/i.test(c.name)||["nonce","autofocus"].includes(c.name))&&p.removeAttribute(c.name);n.localName==="img"&&(p.loading="eager",p.removeAttribute("srcset"),p.src=n.currentSrc||n.src,w.images.push(p)),(n.scrollTop||n.scrollLeft)&&w.scrolls.push([p,n.scrollLeft,n.scrollTop]);for(let c of n.childNodes){let o=C(c,b,w);o&&p.append(o)}return p}async function T(n){let{default:b}=await import(new URL("renderer.js",n).href),w=innerWidth,t=innerHeight,p=scrollX,c=scrollY,o={masked:0,omitted:0,images:[],scrolls:[]},r=document.createElement("iframe");r.setAttribute("sandbox","allow-same-origin"),r.setAttribute("aria-hidden","true"),r.setAttribute("data-buglens-ignore",""),r.style.cssText="position:fixed!important;left:-99999px!important;top:0!important;border:none!important;width:"+w+"px!important;height:"+t+"px!important;pointer-events:none!important;",document.body.append(r);try{let l=r.contentDocument,d=C(document.documentElement,l,o),a=d.querySelector("head"),x=l.createElement("base");x.href=document.baseURI,a.prepend(x);let u=l.createElement("style");u.textContent="*{animation:none!important;transition:none!important;scroll-behavior:auto!important}",a.append(u);let i=Array.from(a.querySelectorAll("link"),g=>new Promise((f,y)=>{g.onload=f,g.onerror=()=>y(new Error("Page stylesheet unavailable"))}));l.replaceChild(d,l.documentElement),await Promise.race([Promise.all(i),new Promise((g,f)=>setTimeout(()=>f(Error("Styles timed out")),6e3))]),await Promise.race([Promise.allSettled([l.fonts.ready,...o.images.map(g=>g.decode())]),new Promise(g=>setTimeout(g,3e3))]);for(let[g,f,y]of o.scrolls)g.scrollTo(f,y);r.contentWindow.scrollTo(p,c);let m=await b(d,{width:w,height:t,x:p,y:c,scrollX:p,scrollY:c,windowWidth:w,windowHeight:t,scale:Math.min(2,devicePixelRatio,Math.sqrt(8e6/(w*t))),logging:!1,useCORS:!0,allowTaint:!1,imageTimeout:4500,backgroundColor:"#fff"});return m.getContext("2d").getImageData(0,0,1,1),{bitmap:m,masked:o.masked,omitted:o.omitted,width:w,height:t}}finally{r.remove()}}function L(n,b,w){let t=n.getContext("2d");t.drawImage(b,0,0);let p=Math.max(3,n.width/360);for(let{tool:c,color:o,points:r,text:l}of[...w].sort((d,a)=>+(d.tool==="Hide")-+(a.tool==="Hide"))){let[d,a]=r[0],[x,u]=r.at(-1);if(t.strokeStyle=t.fillStyle=o,t.lineWidth=p,t.lineJoin=t.lineCap="round",t.beginPath(),c==="Text"){let i=Math.max(16,Math.round(n.width/55));t.save(),t.font="600 "+i+'px "Segoe UI", sans-serif',t.textBaseline="top";let m=[""],g=n.width*.64;for(let e of l)t.measureText(m.at(-1)+e).width>g&&m.push(""),m[m.length-1]+=e;let f=Math.ceil(Math.max(...m.map(e=>t.measureText(e).width)))+24,y=m.length*(i+5)+14,s=Math.max(0,Math.min(d,n.width-f)),v=Math.max(0,Math.min(a,n.height-y));t.fillStyle="#151828",t.fillRect(s,v,f,y),t.fillStyle=o,t.fillRect(s,v,5,y),t.fillStyle="white",m.forEach((e,h)=>t.fillText(e,s+13,v+7+h*(i+5))),t.restore()}else if(c==="Hide")t.fillStyle="#101828",t.fillRect(Math.floor(Math.min(d,x)),Math.floor(Math.min(a,u)),Math.ceil(Math.abs(x-d))+2,Math.ceil(Math.abs(u-a))+2);else if(c==="Box")t.strokeRect(d,a,x-d,u-a);else if(c==="Arrow"){let i=Math.atan2(u-a,x-d);t.moveTo(d,a),t.lineTo(x,u);for(let m of[-.48,.48])t.moveTo(x,u),t.lineTo(x-p*5*Math.cos(i+m),u-p*5*Math.sin(i+m));t.stroke()}else{t.moveTo(d,a);for(let i of r)t.lineTo(...i);t.stroke()}}}var E=`#report,
#submit button[type="submit"] {
  color: white;
  background: #5337d2;
}
dialog.review {
  display: grid;
  grid-template-columns: minmax(0, 1fr) min(380px, 40%);
  grid-template-rows: auto minmax(0, 1fr);
}
.review header {
  grid-column: 1/-1;
}
.review nav,
.review footer,
.review #caption {
  display: none;
}
.review canvas {
  cursor: default;
}
.review main {
  min-width: 0;
}
#submit {
  padding: 22px;
  overflow: auto;
}
#submit h2 {
  font-size: 22px;
  font-weight: 700;
  margin: 0 0 14px;
}
#submit label {
  font-weight: 600;
}
#submit p {
  color: #b12b36;
}
#submit small {
  font-size: 13px;
  overflow-wrap: anywhere;
}
#submit input:not([type="checkbox"]),
#submit textarea {
  display: block;
  width: 100%;
  padding: 10px;
  border-radius: 7px;
  border: 1px solid #aaaec4;
  margin: 6px 0 15px;
  font-size: 16px;
}
#submit div {
  display: flex;
  justify-content: space-between;
  margin-top: 18px;
}
#diagnostics:not([hidden]) {
  display: block;
  margin-top: 12px;
}
@media (max-width: 700px) {
  dialog.review {
    grid-template-columns: 100%;
    grid-template-rows: auto 26% 1fr;
  }
  #submit {
    padding: 12px;
  }
  footer:has(#report) {
    flex-wrap: wrap;
  }
  footer:has(#report) span {
    flex-basis: 100%;
  }
}
:host {
  all: initial;
  color-scheme: light;
}
#caption {
  text-align: center;
  padding: 0 8px 9px;
}
#label {
  width: min(95%, 540px);
  border: 1px solid #9387d8;
  border-radius: 8px;
  padding: 9px 12px;
  font-size: 16px;
}
* {
  box-sizing: border-box;
  font:
    500 14px/1.35 "Segoe UI",
    sans-serif;
}
button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  cursor: pointer;
  background: white;
  color: #303748;
  border: none;
  border-radius: 9px;
  padding: 10px 13px;
  font-weight: 600;
}
button:hover {
  background: #eef0f6;
}
button:disabled {
  opacity: 0.45;
  cursor: default;
}
button[aria-pressed="true"] {
  background: #edeaff;
  color: #5638c7;
}
svg {
  width: 19px;
  height: 19px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linejoin: round;
  stroke-linecap: round;
}
#capture,
#save {
  background: #5c40dc;
  color: white;
  padding: 14px 19px;
  font-weight: 650;
  white-space: nowrap;
}
#capture {
  position: fixed;
  bottom: 22px;
  right: 22px;
  z-index: 2147483646;
  border-radius: 30px;
  box-shadow: 0 5px 20px #20114c42;
}
#capture span {
  font-weight: 650;
}
#capture:hover,
#save:hover {
  background: #442ab6;
}
#error {
  position: fixed;
  bottom: 85px;
  right: 22px;
  max-width: min(320px, 85vw);
  padding: 16px;
  color: white;
  background: #202438;
  z-index: 2147483647;
  border-radius: 12px;
}
dialog {
  padding: 0;
  border: 0;
  border-radius: 18px;
  width: min(96vw, 1480px);
  max-width: 98vw;
  height: 94dvh;
  max-height: 98dvh;
  margin: auto;
  box-shadow: 0 20px 90px #0003;
  color: #1b2334;
  background: white;
}
dialog[open] {
  display: flex;
  flex-direction: column;
}
dialog::backdrop {
  background: #0c1326bb;
}
header,
nav,
footer {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: none;
  padding: 10px 18px;
}
header b {
  font-size: 20px;
  font-weight: 800;
  letter-spacing: -1px;
}
header span,
footer span {
  color: #647088;
  font-size: 13px;
  flex: 1;
}
nav {
  justify-content: center;
  border-top: 1px solid #e6e7ef;
  padding: 9px;
  flex-wrap: wrap;
  gap: 5px;
}
i {
  width: 1px;
  background: #ddd;
  height: 22px;
  margin: 0 6px;
}
[data-color] {
  border-radius: 50%;
  background: var(--ink) !important;
  padding: 0;
  width: 24px;
  height: 24px;
  margin: 4px;
}
[data-color][aria-pressed="true"] {
  outline: 2px solid #24273b;
  outline-offset: 2px;
}
main {
  min-height: 0;
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #e6e8ef;
  padding: 14px;
  overflow: hidden;
}
canvas {
  max-width: 100%;
  max-height: 100%;
  height: auto;
  width: auto;
  box-shadow: 0 1px 10px #13234626;
  cursor: crosshair;
  touch-action: none;
  user-select: none;
}
@media (max-width: 660px) {
  header,
  footer {
    padding: 8px;
  }
  nav button {
    padding: 7px;
    font-size: 12px;
  }
  nav i {
    display: none;
  }
  footer span,
  header span {
    font-size: 11px;
  }
  main {
    padding: 4px;
  }
  #capture {
    bottom: 14px;
    right: 14px;
  }
  #save {
    padding: 12px;
  }
}
`;function H(n,b,w,t){let p=b.dataset.projectId;if(!p)return()=>{};let c=new URL(b.src).origin,o=b.hasAttribute("data-demo")&&c===location.origin,r=[];b.dataset.diagnostics==="true"&&window.addEventListener("error",s=>{if(!s.error)return;let v=["TypeError","SyntaxError","ReferenceError","RangeError"].includes(s.error.name)?s.error.name:"Error";r.push(v+" at line "+Number(s.lineno)),r.length>5&&r.shift()});let l=s=>n.querySelector(s),d=document.createElement("button");d.id="report",d.textContent="Report bug",l("footer").append(d);let a=document.createElement("form");a.id="submit",a.hidden=!0,a.innerHTML='<h2>Report a bug</h2><label>Title<input name="title" required maxlength="120" placeholder="What went wrong?"></label><label>Description<textarea name="description" maxlength="2000" rows="3" placeholder="Steps to reproduce\u2026"></textarea></label><small></small><label id="diagnostics"><input type="checkbox" name="share"> Include recent error types and line numbers</label><p role="alert"></p><div><button type="button">Back</button><button type="submit">Send report</button></div>',t.append(a);let x=a.querySelector("[type=submit]"),u=a.querySelector("[type=button]"),i,m=()=>{let s=navigator.userAgent,v=/Edg\//.test(s)?"Edge":/Firefox/.test(s)?"Firefox":/Chrome/.test(s)?"Chrome":/Safari/.test(s)?"Safari":"Other",e=/Android/.test(s)?"Android":/iPhone|iPad/.test(s)?"iOS":/Windows/.test(s)?"Windows":/Mac/.test(s)?"macOS":/Linux/.test(s)?"Linux":"Other";return v+" \xB7 "+e+" \xB7 "+innerWidth+" \xD7 "+innerHeight},g,f,y=s=>{a.hidden=!s,t.classList.toggle("review",s)};return d.onclick=()=>{d.disabled||(i??=crypto.randomUUID(),f=location.pathname.slice(0,512),g=m(),a.querySelector("small").textContent="Sends the image, "+f+" and "+g+". Check for private information.",l("#diagnostics").hidden=!r.length,y(!0),a.elements.namedItem("title").focus())},u.onclick=()=>y(!1),t.addEventListener("close",()=>{a.reset(),y(!1),i=null,a.querySelector("p").textContent=""}),a.onsubmit=async s=>{if(s.preventDefault(),x.disabled)return;let v=new FormData(a),e=String(v.get("title")).trim(),h=a.querySelector("p");if(!e){h.textContent="Add a title.";return}let M={id:i,title:e,description:v.get("description"),path:f,device:g,errors:v.get("share")?r.join(`
`):"",image:w.toDataURL().split(",")[1]};if(M.image.length>5592408){h.textContent="Image exceeds 4 MB. Try a smaller window.";return}x.disabled=u.disabled=!0;try{if(o&&p==="preview"&&document.documentElement.hasAttribute("data-static")){let S=JSON.parse(sessionStorage.getItem("bl-records")||"[]");if(S.length>=10)throw Error("Demo is full. End this demo to reset.");try{sessionStorage.setItem("bl-records",JSON.stringify([{...M,created:Date.now(),delivery:"None",status:"Open"},...S.filter(A=>A.id!==i)]))}catch{throw Error("Browser storage is full. End this demo to reset.")}location.assign("./#inbox");return}let k=await fetch(c+"/api/collect/"+encodeURIComponent(p),{method:"POST",credentials:o?"same-origin":"omit",headers:{"Content-Type":"application/json",...o?{"X-BugLens":"1"}:{}},body:JSON.stringify(M),signal:AbortSignal.timeout(2e4)});if(!k.ok)throw new Error({403:"This site is not allowed.",409:"Report limit reached.",429:"Too many reports. Retry shortly."}[k.status]||"Could not save. Check the project and try again.");t.close(),o?location.assign("./#inbox"):(l("#error").textContent="Report sent. Thank you!",l("#error").hidden=!1,setTimeout(()=>l("#error").hidden=!0,4e3))}catch(k){h.textContent=k.message}finally{x.disabled=u.disabled=!1}},s=>{d.disabled=s}}var R=document.currentScript,B=R.src;document.querySelector("[data-buglens-widget]")||U();function U(){let n=document.createElement("div");n.setAttribute("data-buglens-widget",""),n.setAttribute("data-buglens-ignore","");let b=n.attachShadow({mode:"open"}),w={Text:"M4 7V4H20V7 M12 4V20 M8 20H16",Box:"M3 4H21V20H3Z",Arrow:"M4 20L20 4M7 4H20V17",Pen:"M4 15L16 3L21 8L9 20L3 21Z M13 6L18 11",Hide:"M3 6H21V18H3ZM4 9H20M4 11H20M4 13H20M4 15H20",Undo:"M9 5L3 11L9 17M3 11H14Q21 11 21 19",Close:"M6 6L18 18M18 6L6 18",Download:"M12 3V16M6 10L12 16L18 10M4 17V21H20V17",Capture:"M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15 M8 12A4 4 0 1 0 16 12A4 4 0 1 0 8 12"},t=e=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+w[e]+'"/></svg>',p=["Box","Arrow","Pen","Text","Hide"],c={Coral:"#ff493b",Blue:"#3568ff",Yellow:"#ffc329"};b.innerHTML=`<style>${E}</style>
    <button id="capture">${t("Capture")}<span>Capture feedback</span></button>
    <div id="error" role="alert" hidden></div>
    <dialog aria-label="Screenshot editor">
      <header><b>BugLens</b><span id="meta"></span><button id="close" aria-label="Close editor">${t("Close")}</button></header>
      <nav aria-label="Drawing tools">
      ${p.map(e=>'<button data-tool="'+e+'">'+t(e)+e+"</button>").join("")}
      <i></i>${Object.entries(c).map(([e,h])=>'<button data-color="'+h+'" aria-label="'+e+'" style="--ink:'+h+'"></button>').join("")}
      <i></i><button id="undo">${t("Undo")}Undo</button><button id="clear">Clear</button></nav>
      <div id="caption" hidden><input id="label" maxlength="90" aria-label="Label text" placeholder="Type a note, then tap the image to place it"></div><main><canvas aria-label="Drag on the screenshot to annotate it"></canvas></main>
      <footer><span id="note" role="status"></span><button id="save">${t("Download")}Save PNG</button></footer>
    </dialog>`,document.body.append(n);let o=e=>b.querySelector(e),r=o("dialog"),l=o("canvas"),d=o("#capture"),a=H(b,R,l,r),x,u=[],i,m="Box",g=c.Coral;function f(){for(let e of b.querySelectorAll("[data-tool],[data-color]"))e.setAttribute("aria-pressed",String(e.dataset.tool===m||e.dataset.color===g));o("#undo").disabled=o("#clear").disabled=!u.length,o("#save").disabled=!!i,a(!!i),o("#caption").hidden=m!=="Text",x&&L(l,x,i?[...u,i]:u)}d.onclick=async()=>{if(!(d.disabled||r.open)){d.disabled=!0,o("#error").hidden=!0,d.querySelector("span").textContent="Capturing\u2026";try{let{bitmap:e,width:h,height:M,masked:k,omitted:S}=await T(B);x=e,l.width=e.width,l.height=e.height,o("#meta").textContent=h+" \xD7 "+M+"  /  "+k+" masked  /  "+S+" omitted",o("#note").textContent="Drag to mark the image. Use Hide for private details. Check before saving.",f(),r.showModal()}catch(e){console.warn("BugLens capture failed",e.name),o("#error").textContent="Capture failed. Check page styles and script permissions, then try again.",o("#error").hidden=!1,setTimeout(()=>o("#error").hidden=!0,6500)}finally{d.disabled=!1,d.querySelector("span").textContent="Capture feedback"}}},o("#close").onclick=()=>r.close(),r.onclose=()=>{o("#label").value="",x=null,i=null,u=[],l.width=l.height=1,m="Box",g=c.Coral,d.focus({preventScroll:!0})};for(let e of b.querySelectorAll("[data-tool],[data-color]"))e.onclick=()=>{e.dataset.tool?m=e.dataset.tool:g=e.dataset.color,f(),e.dataset.tool==="Text"&&o("#label").focus()};o("#undo").onclick=()=>{u.pop(),f()},o("#clear").onclick=()=>{u=[],f()};function y(e){let h=l.getBoundingClientRect();return[(e.clientX-h.left)*l.width/h.width,(e.clientY-h.top)*l.height/h.height]}l.onpointerdown=e=>{if(!(r.classList.contains("review")||e.button!==0||i)){if(m==="Text"){let h=o("#label").value.trim();if(!h){o("#label").focus();return}u.push({tool:m,text:h,color:g,points:[y(e)]}),o("#label").value="",f();return}l.setPointerCapture(e.pointerId),i={tool:m,color:g,points:[y(e)],pointer:e.pointerId},f()}};let s=!1;function v(){s||(s=!0,requestAnimationFrame(()=>{s=!1,f()}))}l.onpointermove=e=>{i?.pointer===e.pointerId&&(i.tool!=="Pen"&&(i.points.length=1),i.points.push(y(e)),v())},l.onpointerup=e=>{i?.pointer===e.pointerId&&(i.points.push(y(e)),u.push(i),i=null,f())},l.onpointercancel=e=>{i?.pointer===e.pointerId&&(i=null,f())},r.onkeydown=e=>{e.target===o("#label")||r.classList.contains("review")||(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="z"&&(e.preventDefault(),o("#undo").click())},o("#save").onclick=()=>{l.toBlob(e=>{if(!e){o("#note").textContent="Could not export this image.";return}let h=document.createElement("a");h.download="buglens-"+Date.now()+".png",h.href=URL.createObjectURL(e),h.click(),setTimeout(()=>URL.revokeObjectURL(h.href),3e4)},"image/png")}}})();
