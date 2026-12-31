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

// Wait for scrolling to settle, then let each collection enter once per visit.
const enteredCollections=new Set();
let entryTimer;
function showCollection(frame,animate=false){
 enteredCollections.add(frame.closest('section').id);
 frame.classList.remove('awaiting-entry');
 if(animate){
  frame.classList.add('is-entering');
  frame.addEventListener('animationend',()=>frame.classList.remove('is-entering'),{once:true});
 }
}
function queueEntries(){
 clearTimeout(entryTimer);
 if(!main.querySelector('.awaiting-entry'))return;
 entryTimer=setTimeout(()=>{
  for(const frame of main.querySelectorAll('.awaiting-entry')){
   const {top,bottom,height}=frame.getBoundingClientRect();
   const visible=Math.min(bottom,innerHeight)-Math.max(top,0);
   if(visible<Math.min(height,innerHeight)*.55)continue;
   const image=frame.querySelector(':scope > img, [aria-hidden="false"] img');
   if(!image.complete){
    image.loading='eager';
    continue;
   }
   showCollection(frame,true);
  }
 },180);
}
function setupEntries(){
 for(const frame of main.querySelectorAll('.vinyl-stage, .painting-stage, .photo-feature')){
  if(enteredCollections.has(frame.closest('section').id))continue;
  if(reducedMotion.matches){showCollection(frame);continue}
  frame.classList.add('awaiting-entry');
  frame.addEventListener('focusin',()=>showCollection(frame),{once:true});
  const image=frame.querySelector(':scope > img, [aria-hidden="false"] img');
  if(!image.complete){
   image.addEventListener('load',queueEntries,{once:true});
   image.addEventListener('error',queueEntries,{once:true});
  }
 }
}
reducedMotion.addEventListener('change',()=>{
 if(reducedMotion.matches)main.querySelectorAll('.awaiting-entry, .is-entering').forEach(frame=>{
  frame.classList.remove('is-entering');
  showCollection(frame);
 });
});

function updateHeader(){
 const first=main.querySelector('#vinyl-index');
 const artwork=main.querySelector('#art-index');
 const edge=header.offsetHeight+1;
 const artTop=artwork?.getBoundingClientRect().top;
 if(artwork)queueEntries();
 const hideHeader=first?.getBoundingClientRect().top<=edge;
 if(header.inert!==hideHeader)header.inert=hideHeader;
 const photo=main.querySelector('#photo-index');
 const photoTop=photo?.getBoundingClientRect().top;
 const section=photoTop<=edge?'photography':artTop<=edge?'artwork':first?'featured':activeSection;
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

// Monochrome photographs first, followed by the color portraits.
const featuredPhotos=[
 ['re-ii-img_3152','Two faces on either side of a fogged glass in black and white.'],
 ['re-ii-img_3312','A rider on a swing caught by a flash at night.'],
 ['museum-img_7849','A lone visitor on a diagonal escalator against a blank museum wall.'],
 ['presence-img_2874','A face lit by amber light beside a blur of red.'],
 ['post-img-2548','Bright red hair sweeping across a face in a room hung with posters.']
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

let photoPosition=0;
function setupPhotography(){
 const section=main.querySelector('#photo-index');
 const feature=section.querySelector('.photo-feature');
 const slides=[...feature.querySelectorAll('.photo-slide')];
 const links=section.querySelectorAll('.photo-collections nav a');
 function select(index){
  photoPosition=(index+slides.length)%slides.length;
  const photo=data.photos.find(p=>p.id===featuredPhotos[photoPosition][0]);
  slides.forEach((slide,i)=>slide.setAttribute('aria-hidden',i!==photoPosition));
  links.forEach(link=>{
   if(link.hash==='#photography/'+photo.series)link.setAttribute('aria-current','true');
   else link.removeAttribute('aria-current');
  });
  feature.querySelector('#photo-caption').textContent=photo.title;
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
  pressure.setAttribute('scale',em*.065*amount);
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
 const svg=ripple.ownerSVGElement;
 svg.pauseAnimations();
 if(!name || reducedMotion.matches)return;
 stopHover=watchNameHover(name);
 const resize=()=>{
  const em=parseFloat(getComputedStyle(name).fontSize);
  ripple.querySelector('.edge').setAttribute('stdDeviation',em*.01);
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

function artPage(){return `<section class="hero"><div class="hero-top"><p class="eyebrow">A portfolio of selected work</p><p class="eyebrow">Art, photography & interactive media</p></div><div class="hero-main"><h1>Sissi<br>Zhang</h1><div class="hero-links"><a href="#featured"><span>01</span>Vinyl</a><a href="#artwork/index"><span>02</span>Artwork</a><a href="#photography"><span>03</span>Photography</a><a href="#ux"><span>04</span>UX Projects</a></div></div></section>${vinylPreview()}${artworkFeature()}${photographyFeature()}<div class="section-end"><span class="eyebrow">Continue exploring</span><a href="#ux">UX Projects</a></div>`}
function photoPage(){return `<section class="page-intro"><p class="eyebrow">03 / Photography</p><h1>Photography</h1><div class="intro-bottom"><a class="back-to-featured" href="#photography">← Back to featured photos</a><p class="eyebrow">${data.photos.length} photographs / ${data.series.length} series</p></div></section><nav class="series-nav" aria-label="Photography themes">${data.series.map((s,i)=>`<a href="#photography/${s.id}">${num(i+1)} &nbsp; ${esc(s.title)}</a>`).join('')}</nav>${data.series.map((s,i)=>{const items=data.photos.filter(p=>p.series===s.id);return `<section class="photo-series" id="series-${s.id}"><div class="series-head"><div><p class="eyebrow">${num(i+1)} / ${esc(s.subtitle)}</p><h2>${esc(s.title)}</h2></div></div><div class="photo-grid">${items.map((p,j)=>photoCard(p,j)).join('')}</div><p class="series-foot">${num(items.length)} photographs</p></section>`}).join('')}<div class="section-end"><span class="eyebrow">Continue exploring</span><a href="#ux">UX Projects</a></div>`}
function lanternPage(){return `<section class="lantern-hero"><p class="eyebrow">04 / Artist book & interactive website</p><div class="lantern-heading"><h1>Revolving<br>Lantern</h1><p>A class art project<br>by Sissi Zhang</p></div><div class="lantern-visual"><figure class="book-cover"><img src="assets/lantern-book-cover.jpg" alt="Revolving Lantern book cover by Sissi Zhang" width="866" height="1120"><figcaption><span>Revolving Lantern / Physical book</span><a href="assets/bookie-book.pdf" target="_blank" rel="noopener">View the book PDF ↗</a><small>Digital copy of the original physical book · 28 pages</small></figcaption></figure><div class="lantern-copy"><p class="eyebrow">From page to screen</p><h2>One project.<br>Two mediums.</h2><p>I first created <em>Revolving Lantern</em> as a physical book. I then began thinking about how to translate it into a website, making the difference between the two mediums a central focus of the project.</p><p>The book presents the work through printed pages and their sequence. The website reinterprets it through moving images, sound, and interaction, exploring how a change in medium can change the experience of the work.</p><figure class="lantern-site-preview"><a href="${lanternURL}" target="_blank" rel="noopener"><img src="assets/lantern-landing-page.jpg" alt="Revolving Lantern website opening screen with its title over a hospital room" width="1440" height="900" loading="lazy"></a><figcaption>Website / Opening view</figcaption></figure><a class="launch" href="${lanternURL}" target="_blank" rel="noopener">Enter the artwork <span aria-hidden="true">↗</span></a><p class="viewing-note">Opens the original project in a new tab.<br>View on a desktop or laptop with sound. Click “Proceed,” then hold Space for three seconds. Scroll to unveil the gallery.</p></div></div></section><div class="section-end"><span class="eyebrow">Explore the projects</span><a href="#ux">All UX projects</a></div>`}
function sketchbookPage(){return `<section class="page-intro sketchbook-intro"><p class="eyebrow">Interactive sketchbook / Thinking & design process</p><h1>Sissi’s Sketchbook</h1><div class="sketchbook-overview"><div class="sketchbook-description"><p>This interactive sketchbook explores my thinking and design process. By tracing connections between observations, memories, and references, it invites visitors to follow the branching paths of my thoughts.</p><p class="sketchbook-credit">Designed and coded entirely by me, Sissi Zhang, using HTML, CSS, and JavaScript.</p></div><div class="sketchbook-action"><a class="launch" href="projects/sketchbook/" target="_blank" rel="noopener">Explore the sketchbook</a><p>Drag the images to rearrange the page, and click to explore their connections. Best experienced on a desktop or laptop.</p></div></div></section><figure class="sketchbook-preview"><a href="projects/sketchbook/" target="_blank" rel="noopener" aria-label="Open Sissi’s interactive sketchbook"><img src="projects/sketchbook/assets/book-all.jpg" alt="An open sketchbook filled with drawings, notes, arrows, and collected references" width="1550" height="1079"></a><figcaption>The sketchbook behind the interactive project.</figcaption></figure><div class="section-end"><span class="eyebrow">Explore the projects</span><a href="#ux">All UX projects</a></div>`}
function vinylPreview(){
 return `<section class="vinyl-preview" id="vinyl-index" aria-labelledby="vinyl-preview-title">
  <a class="art-presentation" href="#ux/vinyl">
   <div class="vinyl-stage">
    <img src="assets/vinyl/symbol.webp" srcset="assets/vinyl/preview.webp 880w, assets/vinyl/symbol.webp 1672w"
     sizes="(max-width: 800px) 90vw, min(74vw, 1512px)" width="1672" height="941" loading="lazy" alt="Vinyl packaging in silver and deep blue">
   </div>
   <div class="art-intro">
    <h2 id="vinyl-preview-title">Vinyl</h2>
    <div class="art-statement">
     <p>What can a dragonfly tell us about the weight of a pocket knife?</p>
     <span class="more-works">View project ↗</span>
    </div>
   </div>
  </a>
 </section>`;
}

function vinylPage(){
 return `<article class="vinyl-case" aria-labelledby="vinyl-title">
  <header class="vinyl-hero">
   <div class="vinyl-wrap vinyl-split">
    <div>
     <p class="eyebrow">Brand strategy &amp; art direction / 2026</p>
     <h1 id="vinyl-title">Vinyl</h1>
     <p class="vinyl-line">Built light. Made to go far.</p>
     <p class="vinyl-text">How do you show what a pocket knife feels like before someone holds it? For Vinyl, an everyday carry brand concept, I started with the weight of a drop of water on a dragonfly’s wing.</p>
    </div>
    <a href="assets/vinyl/poster.webp" target="_blank" rel="noopener" aria-label="Open the Vinyl campaign poster at full size in a new tab">
     <img src="assets/vinyl/poster.webp" alt="How little can strength weigh? A dragonfly wing and a brushed silver pocket knife share a vertical axis." width="1024" height="1536" fetchpriority="high">
    </a>
   </div>
  </header>
  <section class="vinyl-wrap vinyl-split vinyl-research">
   <div>
    <p class="eyebrow">01 / Consumer research</p>
    <h2>What a photograph can’t tell you</h2>
    <p class="vinyl-text">I read 56 KnifeCenter reviews across 22 listings from seven brands. One reviewer struggled to judge size online. Another described how the same knife felt comfortable in one person’s hand and awkward in another’s.</p>
    <p class="vinyl-text">In Daggerr’s 2026 survey, 41.9% chose design and feel together, just ahead of the 38.2% who chose appearance alone. I wanted the campaign to get people curious about the object and the product page to help them judge its fit.</p>
    <details class="vinyl-note">
     <summary>Research notes</summary>
     <p>Of the 52 reviewers who selected positive attributes, 46 selected handle feel and 45 selected weight. Reviewers could choose several attributes. Their answers describe satisfaction after purchase.</p>
     <p>Daggerr’s 589 respondents volunteered to take part. The findings describe that community. The survey did not report an age breakdown.</p>
     <p>I also compared 1,851 folding knife listings in the September 2026 Amazon Knife Market Database. Only 303 listed blade length explicitly. That gap informed my recommendation to show the product at actual scale alongside familiar objects.</p>
    </details>
   </div>
   <figure>
    <a href="assets/vinyl/survey.webp" target="_blank" rel="noopener" aria-label="Open the full size consumer survey chart in a new tab">
     <img src="assets/vinyl/survey.webp" loading="lazy" width="2048" height="1280" alt="Daggerr community surveys in 2022 and 2026. Design and feel rose from 11% to 41.9% of responses.">
    </a>
    <figcaption>Source · Daggerr Knife Enthusiast Consumer Survey, September 2026</figcaption>
   </figure>
  </section>
  <section class="vinyl-wrap vinyl-split vinyl-position">
   <div>
    <p class="eyebrow">Brand positioning</p>
    <h2>One silhouette, two finishes</h2>
   </div>
   <p class="vinyl-text">I pictured someone choosing a pocket knife as carefully as a watch or a camera. A collector might keep it for its shape. Someone carrying it every day might care more about the weight. I proposed one slim profile in graphite or brushed silver, with a distinctive pivot you could recognize even with the logo covered.</p>
  </section>
  <section class="vinyl-film">
   <div class="vinyl-wrap vinyl-split">
    <div>
     <p class="eyebrow">02 / Film treatment · 60 seconds</p>
     <h2>The Crossing</h2>
     <p class="vinyl-text">The dragonfly carries the story for 54 seconds. Only in the last six do the veins of its wing become the lines of a metal handle.</p>
     <div class="vinyl-wing"><img src="assets/vinyl/poster.webp" alt="Detail of the fine branching veins in the dragonfly’s wings" width="1024" height="1536" loading="lazy"></div>
    </div>
    <div class="vinyl-scenes">
     <details name="crossing" open>
      <summary><span>00–05 s</span> The drop</summary>
      <p>A drop falls from a leaf onto a dragonfly’s wing. The water magnifies its veins. The wing bends, then lifts as hundreds of dragonflies rise into the morning mist.</p>
     </details>
     <details name="crossing">
      <summary><span>05–15 s</span> Precision</summary>
      <p>One dragonfly breaks away. In slow motion, each of its four wings makes a different adjustment as it turns to catch an insect. A single beat marks the catch.</p>
     </details>
     <details name="crossing">
      <summary><span>15–33 s</span> Open water</summary>
      <p>The camera skims the wing, then takes the dragonfly’s point of view. Tall grass gives way to trees. The leaves part and the ground disappears. For two seconds, we hear only wind.</p>
     </details>
     <details name="crossing">
      <summary><span>33–54 s</span> The crossing</summary>
      <p>A gust blows the dragonfly out of frame. It steadies itself and flies back into view. The swarm crosses the ocean overnight. At first light, the dragonfly lands on a leaf that barely moves.</p>
     </details>
     <details name="crossing">
      <summary><span>54–60 s</span> The reveal</summary>
      <p>Light runs along a wing vein. The membrane turns to brushed metal and the amber marking becomes the pivot. A mechanical click gives way to the final line.</p>
      <p>Vinyl. Built light. Made to go far.</p>
     </details>
    </div>
   </div>
  </section>
  <section class="vinyl-wrap vinyl-pack">
   <p class="eyebrow">03 / Packaging studies</p>
   <h2>Two ways to sign the box</h2>
   <p class="vinyl-text">Both studies fade from silver to deep blue. In the first, the circular mark slips over the edge of the lid. In the second, the wordmark sits alone. I wanted to see how little branding the box could carry and still feel like Vinyl.</p>
   <div class="vinyl-pair">
    <figure>
     <img src="assets/vinyl/symbol.webp" alt="Silver and midnight blue box with the circular symbol pressed into the upper edge and Vinyl near the base" width="1672" height="941" loading="lazy">
     <figcaption>01 / Symbol and wordmark</figcaption>
    </figure>
    <figure>
     <img src="assets/vinyl/wordmark.webp" alt="The same box with only the small Vinyl wordmark at its center" width="1671" height="941" loading="lazy">
     <figcaption>02 / Centered wordmark</figcaption>
    </figure>
   </div>
  </section>
  <section class="vinyl-wrap vinyl-split vinyl-id">
   <div>
    <p class="eyebrow">04 / Ownership experience</p>
    <h2>Knife ID</h2>
    <p class="vinyl-text">I borrowed an idea from record sleeves. What if the insert was something a collector wanted to keep?</p>
    <p class="vinyl-text">I proposed a printed model card paired with a digital handbook. Before purchase, a reader could compare size and materials and see which specifications had been tested. After purchase, the same record would lead to care, warranty and repair information.</p>
   </div>
   <figure>
    <img src="assets/vinyl/id.webp" alt="Example of the material and performance fields on a Knife ID record" width="1372" height="430" loading="lazy">
    <figcaption>Proposed information layout · Illustrative specifications</figcaption>
   </figure>
  </section>
  <section class="vinyl-test">
   <div class="vinyl-wrap">
    <p class="eyebrow">05 / What I’d test next</p>
    <h2>What stays with you a day later?</h2>
    <p class="vinyl-text">I’d show the design without its logo, then ask people to describe it 24 hours later. If they remember the dragonfly but can’t picture the knife, I’d revisit the silhouette before expanding the campaign.</p>
   </div>
  </section>
 </article>
 <div class="section-end"><span class="eyebrow">Next project</span><a href="#ux/lantern">Revolving Lantern →</a></div>`;
}

const uxProjects=[
 {id:'vinyl',label:'Vinyl',title:'Vinyl',render:vinylPage},
 {id:'lantern',label:'Revolving Lantern',title:'Revolving Lantern',render:lanternPage},
 {id:'sketchbook',label:'Sketchbook',title:'Sissi’s Sketchbook',render:sketchbookPage}
];
function uxNavigation(project){
 return `<nav class="ux-navigation" aria-label="UX project navigation">
  <a class="ux-back" href="#ux" ${!project?'aria-current="page"':''}>All UX projects</a>
  <div class="ux-tabs">${uxProjects.map(item=>`<a href="#ux/${item.id}" ${project===item?'aria-current="page"':''}>${item.label}</a>`).join('')}</div>
 </nav>`;
}
function uxPage(){return `<section class="page-intro ux-intro"><p class="eyebrow">Research, design &amp; interactive experiences</p><h1>UX Projects.</h1><p class="ux-summary">How does an object translate to a screen? These projects start with a pocket knife, an artist’s book and my own sketchbook.</p></section>${uxNavigation()}<section class="ux-project-grid" aria-label="UX projects">
 <a class="ux-project-card vinyl-card" href="#ux/vinyl">
  <div class="ux-project-image"><img src="assets/vinyl/preview.webp" alt="Vinyl packaging with a circular impression across the top edge" width="880" height="495"></div>
  <div class="ux-card-copy">
   <p class="eyebrow">Market research &amp; brand strategy</p>
   <h2>Vinyl</h2>
   <p>I turned research on pocket knife collectors and everyday users into a brand concept, two packaging studies and a 60-second film treatment.</p>
   <span class="ux-card-link">View project</span>
  </div>
 </a>
 <a class="ux-project-card" href="#ux/lantern"><div class="ux-project-image"><img src="assets/lantern-landing-page.jpg" alt="Revolving Lantern website opening screen" width="1440" height="900"></div><div class="ux-card-copy"><p class="eyebrow">Artist book to interactive website</p><h2>Revolving Lantern</h2><p>An exploration of how changing the medium—from printed pages to movement, sound, and interaction—changes the experience of a story.</p><span class="ux-card-link">View project</span></div></a><a class="ux-project-card" href="#ux/sketchbook"><div class="ux-project-image"><img src="projects/sketchbook/assets/book-all.jpg" alt="Sissi’s sketchbook with drawings, notes, and collected references" width="1550" height="1079"></div><div class="ux-card-copy"><p class="eyebrow">Thinking & design process</p><h2>Sissi’s Sketchbook</h2><p>An interactive sketchbook tracing connections between observations, memories, and references, inviting visitors to follow the branching paths of my thoughts.</p><span class="ux-card-link">View project</span></div></a></section>`}
function route(){
 if(!data)return;
 let parts=location.hash.slice(1).split('/');
 if(parts[0]==='featured')parts=['artwork','vinyl'];
 if(uxProjects.some(item=>item.id===parts[0])){parts=['ux',parts[0]];history.replaceState(null,'','#'+parts.join('/'))}
 // Keep older bookmarks to the inline biography working.
 if(parts[0]==='about'){location.replace('about/');return}
 let section=parts[0]||'artwork';
 if(section==='main'){window.scrollTo({top:0});return}
 if(!['artwork','photography','ux'].includes(section))section='artwork';
 const project=section==='ux' ? uxProjects.find(item=>item.id===parts[1]) : null;
 const gallery=section==='artwork' && parts[1]==='gallery';
 const photoFeature=section==='photography' && (!parts[1]||['index','featured'].includes(parts[1]));
 // Featured work, Artwork and Photography share one scrolling page.
 const pageKey=photoFeature?'artwork':gallery?'artwork/gallery':section+(project?'/'+project.id:'');
 const pageChanged=pageKey!==activePage;
 if(pageChanged){
  activeSection=project?.id==='vinyl'?'vinyl':photoFeature?'artwork':section;activePage=pageKey;
  main.innerHTML=gallery?galleryPage():pageKey==='artwork'?artPage():section==='photography'?photoPage():project?uxNavigation(project)+project.render():uxPage();
  watchName();
  if(pageKey==='artwork'){setupArtwork();setupPhotography();setupEntries()}
  if(gallery)setupGallery();
  document.title=`Sissi Zhang — ${gallery?'Artwork gallery':section==='artwork'?'Artwork':section==='photography'?'Photography':project?.title||'UX Projects'}`;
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
  document.title='Sissi Zhang — '+(photoFeature?'Photography':parts[1]==='vinyl'?'Vinyl':'Artwork');
  const target=photoFeature?'#photo-index':parts[1]==='vinyl'?'#vinyl-index':parts[1]==='index'?'#art-index':null;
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
 activeIndex=activeItems.findIndex(x=>x.id===item.id);document.querySelector('#viewer-kind').textContent=item.kind==='artwork'?'02 / Artwork':'03 / Photography';document.querySelector('#viewer-count').textContent=num(activeIndex+1)+' / '+num(activeItems.length);document.querySelector('#viewer-title').textContent=item.title;document.querySelector('#viewer-details').innerHTML=[['Medium',item.medium||(item.kind==='photography'?'Photography':'')],['Dimensions',item.dimensions],['Year',item.year],['Series','']].filter(([,v])=>v).map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');document.querySelector('#viewer-description').innerHTML=(item.kind==='photography'?[]:item.description.split(/\n\n/)).map(p=>`<p>${esc(p)}</p>`).join('');document.querySelector('#viewer-note').textContent=item.note||'';const media=document.querySelector('#viewer-media');media.querySelector('video')?.pause();media.innerHTML=item.type==='video'?`<video controls playsinline preload="metadata" poster="${item.thumb}" aria-label="${esc(item.title)}"><source src="${item.src}" type="video/mp4">Your browser does not support video playback.</video>`:item.kind==='photography'?photoImage(item):`<img src="${item.src}" alt="${esc(item.alt||item.title)}" width="${item.width}" height="${item.height}">`;document.querySelector('.viewer-info').scrollTop=0;if(!viewer.open)viewer.showModal();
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
 if(['#featured','#artwork','#artwork/index','#photography','#photography/gallery','#main'].includes(link.hash)){
  event.preventDefault();
  route();
 }
});
fetch('portfolio-data.json').then(r=>{if(!r.ok)throw Error('Could not load portfolio');return r.json()}).then(d=>{data=d;route()}).catch(()=>{main.innerHTML='<p class="loading">The collection could not load. Please refresh to try again.</p>'});
