'use strict';
const about=document.querySelector('#about');
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
if('IntersectionObserver' in window && !reducedMotion.matches){
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
   if(!entry.isIntersecting)continue;
   entry.target.classList.add('is-visible');
   observer.unobserve(entry.target);
  }
 },{rootMargin:'0px 0px -6% 0px'});
 about.classList.add('will-reveal');
 about.querySelectorAll('.about-layout > *').forEach(el=>observer.observe(el));
 reducedMotion.addEventListener('change',()=>{
  about.classList.remove('will-reveal');
  observer.disconnect();
 },{once:true});
}
