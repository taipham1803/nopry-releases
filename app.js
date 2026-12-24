import { room } from './room.js';
const STORE = ''; // App Store link, once NoPry is out
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

if (STORE) $$('[data-store]').forEach(a => { a.href = STORE; a.textContent = 'Get NoPry on the App Store'; });

const hero = $('#room'), counter = $('#eyes'), big = $('#big'), small = $('#small');
fetch('assets/scene.json').then(r => r.json()).then(scene => {
  const r = room($('canvas', hero), scene, {
    onCatch(n, all) { counter.innerHTML = Array.from({ length: all }, (_, i) => `<i${i < n ? ' class="shut"' : ''}></i>`).join('') + `<span>${n} of ${all}</span>`; },
    onEnd() { big.innerHTML = 'All <br>asleep.'; small.textContent = 'In a real room it takes five steps. NoPry goes through them with you.'; setTimeout(() => { r.light(false); big.innerHTML = 'No <br>prying <br>eyes.'; small.textContent = 'NoPry walks you through a room in five short steps and shows you what might be watching.'; hint(); }, 9000); }
  });
  const hint = () => { counter.innerHTML = '<i></i><span>Move the light. Catch whatever stares at you.</span>'; };
  hint();
});

// little films of the app play only while they are on the screen
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, seen = new IntersectionObserver(l => l.forEach(({ target: v, isIntersecting: on }) => { if (on && !calm) v.play().catch(() => {}); else v.pause(); }), { threshold: .3 });
$$('.pic[data-scene]').forEach(p => { const v = Object.assign(document.createElement('video'), { src: `assets/film/${p.dataset.scene}.mp4`, poster: `assets/film/${p.dataset.scene}.jpg`, muted: true, loop: true, playsInline: true, preload: 'metadata' }); v.setAttribute('aria-hidden', 'true'); p.append(v); seen.observe(v); });

const movie = $('#movie'), sound = $('#sound');
fetch('assets/film/landing.mp4', { method: 'HEAD' }).then(r => { if (!r.ok) return; movie.poster = 'assets/poster.jpg'; movie.src = 'assets/film/landing.mp4'; $('#film').hidden = false; seen.observe(movie); }).catch(() => {});
sound.onclick = () => { const on = movie.muted; movie.muted = !on; if (on) { movie.currentTime = 0; movie.play(); } sound.textContent = on ? 'Turn the sound off' : 'Play with sound'; sound.setAttribute('aria-pressed', on); };
