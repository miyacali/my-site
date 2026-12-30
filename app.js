'use strict';
const main=document.querySelector('main'),viewer=document.querySelector('#viewer');
const lanternURL='https://sissi-revolving-lantern-portfolio.minorgoat4.chatgpt.site';
let data,activeSection='',activePage='',activeItems=[],activeIndex=0,lastFocus=null,returnHash='#artwork';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>String(n).padStart(2,'0');
function photoCard(item,index){
 const label=esc(item.title)+' photograph '+num(index+1);
 return `<button class="work-card" data-item="${esc(item.id)}" aria-label="Enlarge ${label}">
  <span class="work-image">${photoImage(item,true)}</span>
  <span class="work-caption"><span>${label}</span><small>↗</small></span>
 </button>`;
}
const header=document.querySelector('.site-header');
document.querySelector('.back-to-top').addEventListener('click',()=>{
 main.focus({preventScroll:true});
});
function highlightSection(section){
 header.querySelectorAll('[data-nav]').forEach(link=>{
  if(link.dataset.nav===section)link.setAttribute('aria-current','page');
  else link.removeAttribute('aria-current');
 });
}

const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
// Both collections reveal from the first visible edge until the section reaches the top.
function updateReveal(stage,sectionTop){
 const distance=window.innerHeight-(stage.getBoundingClientRect().top-sectionTop);
 const mask=Math.max(0,Math.min(1,(sectionTop-1)/Math.max(1,distance-1)));
 const position=mask*100+'%';
 if(stage.style.getPropertyValue('--blur-position')===position)return;
 stage.classList.toggle('is-clear',mask===0);
 stage.style.setProperty('--blur-position',position);
}

function updateHeader(){
 const artwork=main.querySelector('#art-index');
 const edge=header.offsetHeight+1;
 const artTop=artwork?.getBoundingClientRect().top;
 const hideHeader=artTop<=edge;
 if(header.inert!==hideHeader)header.inert=hideHeader;
 const photo=main.querySelector('#photo-index');
 const photoTop=photo?.getBoundingClientRect().top;
 if(artwork)updateReveal(artwork.querySelector('.painting-stage'),artTop);
 if(photo)updateReveal(photo.querySelector('.photo-stage'),photoTop);
 const section=photoTop<=edge?'photography':activeSection;
 if(header.querySelector('[aria-current]')?.dataset.nav!==section)highlightSection(section);
}
function measureHeader(){
 document.documentElement.style.setProperty('--header-height',header.offsetHeight+'px');
 updateHeader();
}
measureHeader();
if('ResizeObserver' in window)new ResizeObserver(measureHeader).observe(header);
window.addEventListener('resize',measureHeader);
window.addEventListener('scroll',updateHeader,{passive:true});

// The supplied paintings, in their presentation order. Reuse the full-size portfolio files.
const featuredArt=[
 ['resilience','A painted skeleton and green vines stretch across two black canvases.'],
 ['among-the-flock','A small figure in a red hat stands beneath a flock of long-legged sheep.'],
 ['obedience','A woman looks back at a white rabbit stirring a pot in a dim kitchen.'],
 ['who-are-you-following','A procession of paper figures follows two pigs through a cornfield.'],
 ['crossroad','A reclining figure on a couch turns toward the light, headphones on.']
];
function artworkFeature(){
 const works=featuredArt.map(([id])=>data.artworks.find(work=>work.id===id));
 return `<section id="art-index" aria-labelledby="art-title">
  <div class="art-presentation">
   <figure class="art-feature" aria-label="Featured artworks" aria-roledescription="carousel">
    <div class="painting-stage">
     ${works.map((work,i)=>`<div class="painting" aria-hidden="${i!==0}">
       <img src="${work.src}" alt="${esc(featuredArt[i][1])}" width="${work.width}" height="${work.height}"
        loading="lazy" decoding="async">
      </div>`).join('')}
     <button type="button" class="painting-prev" aria-label="Show previous painting" aria-describedby="art-caption"></button>
     <button type="button" class="painting-next" aria-label="Show next painting" aria-describedby="art-caption"></button>
    </div>
    <figcaption>
     <div class="art-steps" role="group" aria-label="Choose a painting">
      ${works.map((work,i)=>`<button type="button" aria-label="Show ${esc(work.title)}" aria-pressed="${i===0}"></button>`).join('')}
     </div>
     <div id="art-caption" aria-live="polite" aria-atomic="true">
      <button type="button" class="painting-name" data-item="${works[0].id}">${esc(works[0].title)}</button>
      <span class="painting-year">${works[0].year}</span>
     </div>
    </figcaption>
   </figure>
   <div class="art-intro">
    <h2 id="art-title">Art works</h2>
    <div class="art-statement">
     <p>My paintings, drawings, and mixed media works explore belonging, obedience, and resilience. A figure wears yarn to blend in with a flock of sheep. Vines thread their way through painted bones.</p>
     <a class="more-works" href="#artwork/gallery">More works</a>
    </div>
   </div>
  </div>
 </section>`;
}

let featuredPosition=0;
function setupArtwork(){
 const section=main.querySelector('#art-index');
 if(!section)return;
 const stage=section.querySelector('.painting-stage');
 const paintings=[...stage.querySelectorAll('.painting')];
 const steps=[...section.querySelectorAll('.art-steps button')];
 const name=section.querySelector('.painting-name');
 const year=section.querySelector('.painting-year');
 let current=0;
 function selectPainting(index){
  current=(index+paintings.length)%paintings.length;
  featuredPosition=current;
  const work=data.artworks.find(item=>item.id===featuredArt[current][0]);
  paintings.forEach((painting,i)=>{
   painting.setAttribute('aria-hidden',i!==current);
   steps[i].setAttribute('aria-pressed',i===current);
  });
  setRevealImage(stage,paintings[current]);
  name.textContent=work.title;
  name.dataset.item=work.id;
  year.textContent=work.year;
 }
 stage.querySelector('.painting-prev').addEventListener('click',()=>selectPainting(current-1));
 stage.querySelector('.painting-next').addEventListener('click',()=>selectPainting(current+1));
 steps.forEach((button,i)=>button.addEventListener('click',()=>selectPainting(i)));
 section.querySelector('.art-feature').addEventListener('keydown',event=>{
  if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
  event.preventDefault();
  selectPainting(current+(event.key==='ArrowLeft'?-1:1));
  if(steps.includes(event.target))steps[current].focus({preventScroll:true});
 });
 selectPainting(featuredPosition);
}

// Move from a close portrait through warm light and motion to a distant figure.
const featuredPhotos=[
 ['re-ii-img_3152','Two faces on either side of a fogged glass in black and white.'],
 ['presence-img_2874','A face lit by amber light beside a blur of red.'],
 ['post-img-2548','Bright red hair sweeping across a face in a room hung with posters.'],
 ['re-ii-img_3312','A rider on a swing caught by a flash at night.'],
 ['museum-img_7849','A lone visitor on a diagonal escalator against a blank museum wall.']
];
function photoImage(item,thumb=false,alt=item.alt){
 const image=`<img src="${thumb?item.thumb:item.src}" alt="${esc(alt)}" width="${item.width}" height="${item.height}" loading="lazy" decoding="async" draggable="false">`;
 // This print has a white mat in the source. Frame the inner 3:2 exposure.
 return item.id==='post-img-2548'?`<span class="photo-print">${image}</span>`:image;
}
function photographyFeature(){
 const photos=featuredPhotos.map(([id])=>data.photos.find(photo=>photo.id===id));
 const seriesIds=new Set([...photos.map(p=>p.series),...data.series.map(s=>s.id)]);
 return `<section id="photo-index" aria-labelledby="photo-title">
  <div class="photo-intro">
   <h2 id="photo-title">Photography</h2>
   <p>I’m drawn to the way glass, motion, and shifting light can hide a face and reveal a gesture.</p>
  </div>
  <div class="photo-feature" role="group" aria-label="Featured photographs" aria-roledescription="carousel">
   <div class="photo-stage">
    ${photos.map((photo,i)=>`<div class="photo-slide" aria-hidden="${i!==0}">${photoImage(photo,false,featuredPhotos[i][1])}</div>`).join('')}
   </div>
   <button type="button" class="photo-prev" aria-label="Previous photograph"></button>
   <button type="button" class="photo-next" aria-label="Next photograph"></button>
   <span id="photo-caption" aria-live="polite" aria-atomic="true"></span>
  </div>
  <div class="photo-collections">
   <nav aria-label="Photography series">
    ${[...seriesIds].map(id=>`<a href="#photography/${id}">${esc(data.series.find(s=>s.id===id).title)}</a>`).join('')}
   </nav>
   <a class="more-works" href="#photography/gallery">All photos</a>
  </div>
 </section>`;
}

// Move a mask over a horizontally blurred copy, leaving the source untouched.
function setRevealImage(stage,frame){
 stage.querySelector('.scroll-haze')?.remove();
 const haze=frame.firstElementChild.cloneNode(true);
 haze.classList.add('scroll-haze');
 haze.setAttribute('aria-hidden','true');
 frame.append(haze);
}

let photoPosition=0;
function setupPhotography(){
 const section=main.querySelector('#photo-index');
 const feature=section.querySelector('.photo-feature');
 const slides=[...feature.querySelectorAll('.photo-slide')];
 const links=section.querySelectorAll('.photo-collections nav a');
 const stage=feature.querySelector('.photo-stage');
 function select(index){
  photoPosition=(index+slides.length)%slides.length;
  const photo=data.photos.find(p=>p.id===featuredPhotos[photoPosition][0]);
  slides.forEach((slide,i)=>slide.setAttribute('aria-hidden',i!==photoPosition));
  links.forEach(link=>{
   if(link.hash==='#photography/'+photo.series)link.setAttribute('aria-current','true');
   else link.removeAttribute('aria-current');
  });
  feature.querySelector('#photo-caption').textContent=photo.title;
  setRevealImage(stage,slides[photoPosition]);
 }
 select(photoPosition);
 feature.querySelector('.photo-prev').addEventListener('click',()=>select(photoPosition-1));
 feature.querySelector('.photo-next').addEventListener('click',()=>select(photoPosition+1));
 feature.addEventListener('keydown',event=>{
  if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
  event.preventDefault();
  select(photoPosition+(event.key==='ArrowLeft'?-1:1));
 });
 let start;
 feature.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
 feature.addEventListener('touchend',e=>{
  if(!start)return;
  const dx=e.changedTouches[0].clientX-start.clientX;
  const dy=e.changedTouches[0].clientY-start.clientY;
  if(Math.abs(dx)>40 && Math.abs(dx)>Math.abs(dy)){
   if(e.cancelable)e.preventDefault();
   select(photoPosition+(dx<0?1:-1));
  }
  start=null;
 },{passive:false});
}

function galleryPage(){
 // Mix portrait and landscape works so the three loops are similar in length.
 const rows=[[],[],[]];
 const widths=[0,0,0];
 const ratio=item=>item.width/item.height;
 [...data.artworks].sort((a,b)=>ratio(b)-ratio(a)).forEach(item=>{
  const i=widths.indexOf(Math.min(...widths));
  rows[i].push(item);
  widths[i]+=ratio(item);
 });
 rows.forEach(row=>row.sort((a,b)=>data.artworks.indexOf(a)-data.artworks.indexOf(b)));
 return `<section class="art-gallery" aria-label="Artwork gallery">
  <div class="gallery-heading">
   <h1><span aria-hidden="true">/</span> Art works</h1>
   <div class="gallery-actions">
    <button type="button" class="motion-toggle"></button>
    <a class="back-to-featured" href="#artwork/index">← Back to featured works</a>
   </div>
  </div>
  <div class="art-rows">${rows.map((row,i)=>`
   <div class="art-row" role="group" aria-label="Artwork row ${i+1}">
    <div class="art-track">
     <div class="art-set">${row.map(item=>`
      <button type="button" class="work-card" data-item="${esc(item.id)}" aria-label="Enlarge ${esc(item.title)}">
       <img src="${item.thumb}" width="${item.width}" height="${item.height}" alt="${esc(item.title)}" draggable="false">
       ${item.type==='video'?'<span class="play-tag">PLAY FILM ↗</span>':''}
      </button>`).join('')}
     </div>
    </div>
   </div>`).join('')}
  </div>
 </section>`;
}

function setupGallery(){
 const gallery=main.querySelector('.art-gallery');
 const toggle=gallery.querySelector('.motion-toggle');
 let paused=reducedMotion.matches;
 const controls=[...gallery.querySelectorAll('.art-row')].map((row,i)=>{
  const track=row.querySelector('.art-track');
  const set=track.firstElementChild;
  // The second copy meets the first at the seam. Only the originals are tab stops.
  const repeat=set.cloneNode(true);
  repeat.setAttribute('aria-hidden','true');
  repeat.querySelectorAll('button').forEach(button=>button.tabIndex=-1);
  track.append(repeat);
  const duration=[190000,200000,180000][i];
  const direction=i===1 ? 1 : -1;
  const loop=track.animate([{transform:'translateX(0)'},{transform:'translateX(-50%)'}],
   {duration,iterations:Infinity,direction:direction===1?'normal':'reverse'});
  loop.currentTime=duration*[.062,.105,.084][i];
  let hovering=false, keyboardFocus=false, pointer=null, dragged=false;
  function sync(){
   if(paused||hovering||pointer!==null||keyboardFocus){
    loop.pause();
   }else loop.play();
  }
  function moveBy(px){
   const time=loop.currentTime+direction*px*duration/set.getBoundingClientRect().width;
   loop.currentTime=((time%duration)+duration)%duration;
  }
  row.addEventListener('pointerover',event=>{
   if(event.pointerType==='touch')return;
   hovering=!!event.target.closest('.work-card');
   sync();
  });
  row.addEventListener('pointerleave',()=>{
   hovering=false;
   sync();
  });
  row.addEventListener('focusin',event=>{
   if(!event.target.matches(':focus-visible')||event.target.tabIndex<0||hovering)return;
   keyboardFocus=true;
   sync();
   const box=event.target.getBoundingClientRect();
   if(box.left<0||box.right>row.clientWidth){
    // Position the original button in view, including at the start of the loop.
    const x=Math.max(.01,event.target.offsetLeft-(row.clientWidth-box.width)/2);
    const fraction=x/set.getBoundingClientRect().width;
    loop.currentTime=duration*(direction===1?fraction:1-fraction);
   }
  });
  row.addEventListener('focusout',()=>{keyboardFocus=false;sync()});
  row.addEventListener('wheel',event=>{
   if(Math.abs(event.deltaX)<=Math.abs(event.deltaY))return;
   event.preventDefault();
   moveBy(event.deltaX);
  },{passive:false});
  row.addEventListener('pointerdown',event=>{
   if(!event.isPrimary||event.button!==0||pointer)return;
   dragged=keyboardFocus=false;
   pointer={id:event.pointerId,x:event.clientX};
   // Capture on the original target so an ordinary click still opens the artwork.
   event.target.setPointerCapture(event.pointerId);
   sync();
  });
  row.addEventListener('pointermove',event=>{
   if(event.pointerType==='mouse'&&keyboardFocus){
    keyboardFocus=false;
    sync();
   }
   if(pointer?.id!==event.pointerId)return;
   const dx=pointer.x-event.clientX;
   if(!dragged){
    if(Math.abs(dx)<6)return;
    dragged=true;
    row.classList.add('dragging');
   }
   moveBy(dx);
   pointer.x=event.clientX;
  });
  function endDrag(event){
   if(pointer?.id!==event.pointerId)return;
   pointer=null;
   row.classList.remove('dragging');
   const over=document.elementFromPoint(event.clientX,event.clientY)?.closest('.work-card');
   hovering=event.pointerType!=='touch'&&!!over&&row.contains(over);
   sync();
  }
  row.addEventListener('pointerup',endDrag);
  row.addEventListener('pointercancel',endDrag);
  row.addEventListener('lostpointercapture',endDrag);
  row.addEventListener('click',event=>{
   if(dragged&&event.detail){
    event.preventDefault();
    event.stopPropagation();
   }
   dragged=false;
  },true);
  return sync;
 });
 function setPaused(value){
  paused=value;
  toggle.textContent=paused?'Play':'Pause';
  toggle.setAttribute('aria-label',paused?'Play gallery motion':'Pause gallery motion');
  toggle.classList.toggle('paused',paused);
  controls.forEach(sync=>sync());
 }
 toggle.addEventListener('click',()=>setPaused(!paused));
 setPaused(paused);
}

// Scale the ripple with the type, and suspend it away from the cover.
const ripple=document.querySelector('#name-ripple');
let nameSize,nameVisibility,stopHover;

// Swirl the strokes near the pointer, fading to zero at the edge of the field.
// Red and green encode the horizontal and vertical sampling offsets.
function makePointerField(){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=128;
 const ctx=canvas.getContext('2d');
 const image=ctx.createImageData(128,128);
 for(let i=0;i<128*128;i++){
  const x=(i%128-63.5)/64, y=(Math.floor(i/128)-63.5)/64;
  const angle=1.75*Math.max(0,1-x*x-y*y)**3;
  const sin=Math.sin(angle), cos=Math.cos(angle)-1;
  image.data[i*4]=128+204*(x*cos-y*sin);
  image.data[i*4+1]=128+204*(x*sin+y*cos);
  image.data[i*4+3]=255;
 }
 ctx.putImageData(image,0,0);
 return canvas.toDataURL();
}
function watchNameHover(name){
 const field=ripple.querySelector('.pointer-field');
 const pressure=ripple.querySelector('[in2="pressure"]');
 const events=new AbortController();
 const options={signal:events.signal};
 let frame=0,last=0,x=0,y=0,tx=0,ty=0,amount=0,target=0,em=0;
 function update(now){
  const dt=Math.min(80,Math.max(0,now-last));
  last=now;
  const follow=1-Math.exp(-dt/180);
  x+=(tx-x)*follow;
  y+=(ty-y)*follow;
  amount+=(target-amount)*(1-Math.exp(-dt/(target?320:510)));
  const settled=Math.abs(target-amount)<.003 && Math.hypot(tx-x,ty-y)<.25;
  if(settled)amount=target;
  field.setAttribute('x',x-em*.4);
  field.setAttribute('y',y-em*.4);
  pressure.setAttribute('scale',em*.09*amount);
  frame=settled?0:requestAnimationFrame(update);
 }
 function start(){
  if(frame)return;
  last=performance.now();
  frame=requestAnimationFrame(update);
 }
 function move(event){
  if(event.pointerType==='touch')return;
  if(!field.hasAttribute('href'))field.setAttribute('href',makePointerField());
  const rect=name.getBoundingClientRect();
  tx=event.clientX-rect.left;
  ty=event.clientY-rect.top;
  if(!amount){x=tx;y=ty}
  if(!target){
   em=parseFloat(getComputedStyle(name).fontSize);
   field.setAttribute('width',em*.8);
   field.setAttribute('height',em*.8);
  }
  target=1;
  start();
 }
 function release(){
  if(!target)return;
  target=0;
  start();
 }
 name.addEventListener('pointerenter',move,options);
 name.addEventListener('pointermove',move,options);
 name.addEventListener('pointerleave',release,options);
 name.addEventListener('pointercancel',release,options);
 window.addEventListener('blur',release,options);
 window.addEventListener('scroll',release,options);
 return ()=>{
  events.abort();
  cancelAnimationFrame(frame);
  pressure.setAttribute('scale',0);
 };
}
function watchName(){
 nameSize?.disconnect();
 nameVisibility?.disconnect();
 stopHover?.();
 stopHover=null;
 const name=main.querySelector('.hero h1');
 if(!name)return;
 const svg=name.querySelector('.ink-paths');
 svg.pauseAnimations();
 if(reducedMotion.matches)return;
 stopHover=watchNameHover(name);
 const resize=()=>{
  const em=parseFloat(getComputedStyle(name).fontSize);
  ripple.querySelector('.edge').setAttribute('stdDeviation',em*.012);
 };
 resize();
 if('ResizeObserver' in window){
  nameSize=new ResizeObserver(resize);
  nameSize.observe(name);
 }
 if('IntersectionObserver' in window){
  nameVisibility=new IntersectionObserver(([entry])=>{
   if(entry.isIntersecting)svg.unpauseAnimations();
   else svg.pauseAnimations();
  });
  nameVisibility.observe(name);
 }else svg.unpauseAnimations();
}
reducedMotion.addEventListener('change',watchName);

// Follow the centerlines of Instrument Serif in the two-line heading.
// Each swell grows out of a stroke and melts back into it before the path ends.
const inkPaths=[
 ['M15 31 C10 67 69 75 66 116',0],
 ['M99 134 V67',4],
 ['M130 69 C126 89 172 92 166 127',8],
 ['M256 62 L257 135',12],
 ['M63 191 L18 299',10],
 ['M102 194 V303',14],
 ['M225 302 V242 Q225 215 204 219',2],
 ['M316 305 V242 Q316 212 294 221',6],
].map(([path,delay])=>`<g>
 <animateMotion path="${path}" rotate="auto" dur="16s" begin="-${delay}s" repeatCount="indefinite"
  keyTimes="0;.36;1" keyPoints="0;1;1" calcMode="spline" keySplines=".42 0 .58 1;0 0 1 1"/>
 <g>
  <ellipse cx="-19" rx="13" ry="11" fill="#000" opacity=".29"/>
  <path d="M-18 0 C-18 -4 -11 -11 0 -11 C9 -11 16 -5 16 0 C16 5 9 11 0 11 C-11 11 -18 4 -18 0Z"/>
  <animateTransform attributeName="transform" type="scale" dur="16s" begin="-${delay}s" repeatCount="indefinite"
   keyTimes="0;.1;.22;.36;1" values="0 0;.93 1.1;1.1 1;0 0;0 0"
   calcMode="spline" keySplines=".4 0 .6 1;.4 0 .6 1;.4 0 .6 1;0 0 1 1"/>
 </g>
</g>`).join('');
const nameFlow=`<svg class="ink-paths" aria-hidden="true" viewBox="0 0 412 334" preserveAspectRatio="none">${inkPaths}</svg>`;

function artPage(){return `<section class="hero"><div class="hero-top"><p class="eyebrow">A portfolio of selected work</p><p class="eyebrow">Art, photography & interactive media</p></div><div class="hero-main"><h1>Sissi<br>Zhang${nameFlow}</h1><div class="hero-links"><a href="#artwork/index"><span>01</span>Artwork</a><a href="#photography"><span>02</span>Photography</a><a href="#ux"><span>03</span>UX Projects</a></div></div></section>${artworkFeature()}${photographyFeature()}<div class="section-end"><span class="eyebrow">Continue exploring</span><a href="#ux">UX Projects</a></div>`}
function photoPage(){return `<section class="page-intro"><p class="eyebrow">02 / Photography</p><h1>Photography</h1><div class="intro-bottom"><a class="back-to-featured" href="#photography">← Back to featured photos</a><p class="eyebrow">${data.photos.length} photographs / ${data.series.length} series</p></div></section><nav class="series-nav" aria-label="Photography themes">${data.series.map((s,i)=>`<a href="#photography/${s.id}">${num(i+1)} &nbsp; ${esc(s.title)}</a>`).join('')}</nav>${data.series.map((s,i)=>{const items=data.photos.filter(p=>p.series===s.id);return `<section class="photo-series" id="series-${s.id}"><div class="series-head"><div><p class="eyebrow">${num(i+1)} / ${esc(s.subtitle)}</p><h2>${esc(s.title)}</h2></div></div><div class="photo-grid">${items.map((p,j)=>photoCard(p,j)).join('')}</div><p class="series-foot">${num(items.length)} photographs</p></section>`}).join('')}<div class="section-end"><span class="eyebrow">Continue exploring</span><a href="#ux">UX Projects</a></div>`}
function lanternPage(){return `<section class="lantern-hero"><p class="eyebrow">03 / Artist book & interactive website</p><div class="lantern-heading"><h1>Revolving<br>Lantern</h1><p>A class art project<br>by Sissi Zhang</p></div><div class="lantern-visual"><figure class="book-cover"><img src="assets/lantern-book-cover.jpg" alt="Revolving Lantern book cover by Sissi Zhang" width="866" height="1120"><figcaption><span>Revolving Lantern / Physical book</span><a href="assets/bookie-book.pdf" target="_blank" rel="noopener">View the book PDF ↗</a><small>Digital copy of the original physical book · 28 pages</small></figcaption></figure><div class="lantern-copy"><p class="eyebrow">From page to screen</p><h2>One project.<br>Two mediums.</h2><p>I first created <em>Revolving Lantern</em> as a physical book. I then began thinking about how to translate it into a website, making the difference between the two mediums a central focus of the project.</p><p>The book presents the work through printed pages and their sequence. The website reinterprets it through moving images, sound, and interaction, exploring how a change in medium can change the experience of the work.</p><figure class="lantern-site-preview"><a href="${lanternURL}" target="_blank" rel="noopener"><img src="assets/lantern-landing-page.jpg" alt="Revolving Lantern website opening screen with its title over a hospital room" width="1440" height="900" loading="lazy"></a><figcaption>Website / Opening view</figcaption></figure><a class="launch" href="${lanternURL}" target="_blank" rel="noopener">Enter the artwork <span aria-hidden="true">↗</span></a><p class="viewing-note">Opens the original project in a new tab.<br>View on a desktop or laptop with sound. Click “Proceed,” then hold Space for three seconds. Scroll to unveil the gallery.</p></div></div></section><div class="section-end"><span class="eyebrow">Explore the projects</span><a href="#ux">All UX projects</a></div>`}
function sketchbookPage(){return `<section class="page-intro sketchbook-intro"><p class="eyebrow">Interactive sketchbook / Thinking & design process</p><h1>Sissi’s Sketchbook</h1><div class="sketchbook-overview"><div class="sketchbook-description"><p>This interactive sketchbook explores my thinking and design process. By tracing connections between observations, memories, and references, it invites visitors to follow the branching paths of my thoughts.</p><p class="sketchbook-credit">Designed and coded entirely by me, Sissi Zhang, using HTML, CSS, and JavaScript.</p></div><div class="sketchbook-action"><a class="launch" href="projects/sketchbook/" target="_blank" rel="noopener">Explore the sketchbook</a><p>Drag the images to rearrange the page, and click to explore their connections. Best experienced on a desktop or laptop.</p></div></div></section><figure class="sketchbook-preview"><a href="projects/sketchbook/" target="_blank" rel="noopener" aria-label="Open Sissi’s interactive sketchbook"><img src="projects/sketchbook/assets/book-all.jpg" alt="An open sketchbook filled with drawings, notes, arrows, and collected references" width="1550" height="1079"></a><figcaption>The sketchbook behind the interactive project.</figcaption></figure><div class="section-end"><span class="eyebrow">Explore the projects</span><a href="#ux">All UX projects</a></div>`}
function uxNavigation(project=''){return `<nav class="ux-navigation" aria-label="UX project navigation"><a class="ux-back" href="#ux" ${!project?'aria-current="page"':''}>All UX projects</a><div class="ux-tabs"><a href="#ux/lantern" ${project==='lantern'?'aria-current="page"':''}>Revolving Lantern</a><a href="#ux/sketchbook" ${project==='sketchbook'?'aria-current="page"':''}>Sketchbook</a></div></nav>`}
function uxPage(){return `<section class="page-intro ux-intro"><p class="eyebrow">Interactive experiences / Sissi Zhang</p><h1>UX Projects.</h1><p class="ux-summary">Two explorations of how we navigate stories and ideas. Through interactive websites, I translate the experience of a physical book and the branching paths of my thoughts into digital experiences.</p></section>${uxNavigation()}<section class="ux-project-grid" aria-label="UX projects"><a class="ux-project-card" href="#ux/lantern"><div class="ux-project-image"><img src="assets/lantern-landing-page.jpg" alt="Revolving Lantern website opening screen" width="1440" height="900"></div><div class="ux-card-copy"><p class="eyebrow">Artist book to interactive website</p><h2>Revolving Lantern</h2><p>An exploration of how changing the medium—from printed pages to movement, sound, and interaction—changes the experience of a story.</p><span class="ux-card-link">View project</span></div></a><a class="ux-project-card" href="#ux/sketchbook"><div class="ux-project-image"><img src="projects/sketchbook/assets/book-all.jpg" alt="Sissi’s sketchbook with drawings, notes, and collected references" width="1550" height="1079"></div><div class="ux-card-copy"><p class="eyebrow">Thinking & design process</p><h2>Sissi’s Sketchbook</h2><p>An interactive sketchbook tracing connections between observations, memories, and references, inviting visitors to follow the branching paths of my thoughts.</p><span class="ux-card-link">View project</span></div></a></section>`}
function route(){
 if(!data)return;
 let parts=location.hash.slice(1).split('/');
 if(['lantern','sketchbook'].includes(parts[0])){parts=['ux',parts[0]];history.replaceState(null,'','#'+parts.join('/'))}
 // Keep older bookmarks to the inline biography working.
 if(parts[0]==='about'){location.replace('about/');return}
 let section=parts[0]||'artwork';
 if(section==='main'){window.scrollTo({top:0});return}
 if(!['artwork','photography','ux'].includes(section))section='artwork';
 const project=section==='ux'&&['lantern','sketchbook'].includes(parts[1])?parts[1]:'';
 const gallery=section==='artwork' && parts[1]==='gallery';
 const photoFeature=section==='photography' && (!parts[1]||['index','featured'].includes(parts[1]));
 // Artwork and featured Photography share a single scroll position and DOM.
 const pageKey=photoFeature?'artwork':gallery?'artwork/gallery':section+(project?'/'+project:'');
 const pageChanged=pageKey!==activePage;
 if(pageChanged){
  activeSection=photoFeature?'artwork':section;activePage=pageKey;
  main.innerHTML=gallery?galleryPage():pageKey==='artwork'?artPage():section==='photography'?photoPage():project?uxNavigation(project)+(project==='lantern'?lanternPage():sketchbookPage()):uxPage();
  watchName();
  if(pageKey==='artwork'){setupArtwork();setupPhotography()}
  if(gallery)setupGallery();
  document.title=`Sissi Zhang — ${gallery?'Artwork gallery':section==='artwork'?'Artwork':section==='photography'?'Photography':project==='lantern'?'Revolving Lantern':project==='sketchbook'?'Sketchbook':'UX Projects'}`;
  if(pageKey!=='artwork')window.scrollTo({top:0,behavior:'instant'});
  updateHeader();
 }
 const [action,itemId]=parts.slice(gallery||photoFeature?2:1);
 if(!photoFeature && ['artwork','photography'].includes(section)&&action==='view'&&itemId){
  const collection=section==='artwork'?data.artworks:data.photos;
  const item=collection.find(x=>x.id===itemId);
  if(item){
   if(!lastFocus?.isConnected){
    returnHash=section==='photography'?'#photography/gallery':'#'+pageKey;
   }
   showItem(item);
   return;
  }
 }
 if(viewer.open){viewer.querySelector('video')?.pause();viewer.close()}
 if(gallery)return;
 if(pageKey==='artwork'){
  document.title='Sissi Zhang — '+(photoFeature?'Photography':'Artwork');
  const target=photoFeature?'#photo-index':parts[1]==='index'?'#art-index':null;
  if(target)document.querySelector(target).scrollIntoView({behavior:pageChanged?'instant':'auto'});
  else if(!parts[1] && !viewer.open)window.scrollTo({top:0});
  updateHeader();
 }
 else if(section==='photography'){
  if(parts[1]==='gallery')window.scrollTo({top:0});
  else document.getElementById('series-'+parts[1])?.scrollIntoView();
 }
}
function showItem(item){
 activeItems=item.kind==='artwork'?data.artworks:data.photos.filter(x=>x.series===item.series);
 activeIndex=activeItems.findIndex(x=>x.id===item.id);document.querySelector('#viewer-kind').textContent=item.kind==='artwork'?'01 / Artwork':'02 / Photography';document.querySelector('#viewer-count').textContent=num(activeIndex+1)+' / '+num(activeItems.length);document.querySelector('#viewer-title').textContent=item.title;document.querySelector('#viewer-details').innerHTML=[['Medium',item.medium||(item.kind==='photography'?'Photography':'')],['Dimensions',item.dimensions],['Year',item.year],['Series','']].filter(([,v])=>v).map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');document.querySelector('#viewer-description').innerHTML=(item.kind==='photography'?[]:item.description.split(/\n\n/)).map(p=>`<p>${esc(p)}</p>`).join('');document.querySelector('#viewer-note').textContent=item.note||'';const media=document.querySelector('#viewer-media');media.querySelector('video')?.pause();media.innerHTML=item.type==='video'?`<video controls playsinline preload="metadata" poster="${item.thumb}" aria-label="${esc(item.title)}"><source src="${item.src}" type="video/mp4">Your browser does not support video playback.</video>`:item.kind==='photography'?photoImage(item):`<img src="${item.src}" alt="${esc(item.alt||item.title)}" width="${item.width}" height="${item.height}">`;document.querySelector('.viewer-info').scrollTop=0;if(!viewer.open)viewer.showModal();
}
function closeViewer(){viewer.querySelector('video')?.pause();viewer.close();history.replaceState(null,'',returnHash);lastFocus?.focus({preventScroll:true})}
function navigateItem(delta){const item=activeItems[(activeIndex+delta+activeItems.length)%activeItems.length];history.replaceState(null,'',`#${activePage}/view/${item.id}`);showItem(item)}
main.addEventListener('click',e=>{
 const button=e.target.closest('[data-item]');
 if(!button)return;
 lastFocus=button;
 returnHash=location.hash||'#artwork';
 location.hash=`${activePage}/view/${button.dataset.item}`;
});
document.querySelector('.close').addEventListener('click',closeViewer);viewer.addEventListener('cancel',e=>{e.preventDefault();closeViewer()});viewer.addEventListener('click',e=>{if(e.target===viewer)closeViewer()});document.querySelector('#previous').addEventListener('click',()=>navigateItem(-1));document.querySelector('#next').addEventListener('click',()=>navigateItem(1));document.addEventListener('keydown',e=>{if(!viewer.open||['VIDEO','INPUT','TEXTAREA'].includes(e.target.tagName))return;if(e.key==='ArrowRight'){e.preventDefault();navigateItem(1)}if(e.key==='ArrowLeft'){e.preventDefault();navigateItem(-1)}});window.addEventListener('hashchange',route);document.addEventListener('click',event=>{
 const link=event.target.closest('a[href^="#"]');
 if(!link || link.hash!==location.hash || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)return;
 if(['#artwork','#artwork/index','#photography','#photography/gallery','#main'].includes(link.hash)){
  event.preventDefault();
  route();
 }
});
fetch('portfolio-data.json').then(r=>{if(!r.ok)throw Error('Could not load portfolio');return r.json()}).then(d=>{data=d;route()}).catch(()=>{main.innerHTML='<p class="loading">The collection could not load. Please refresh to try again.</p>'});
