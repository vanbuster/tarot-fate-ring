// Ink and gilt trails follow actual ring rotation, then stop drawing as the impulse settles.
const orbitMotion = (() => {
  const canvas = document.getElementById("orbitTrails");
  const ctx = canvas.getContext("2d");
  const audioButton = document.getElementById("orbitAudio");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let width = 0, height = 0, frame = 0, lastPaint = 0, phase = 0, angle = 0, power = 0, direction = 1;
  let sound = null, soundOn = false, lastTick = 0, stepAnimation = null, active = false;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1,Math.round(rect.width)); height = Math.max(1,Math.round(rect.height));
    const scale = Math.min(window.devicePixelRatio || 1,1.5);
    canvas.width = Math.round(width*scale); canvas.height = Math.round(height*scale);
    ctx?.setTransform(scale,0,0,scale,0,0);
  }
  function track(i,t) {
    const x = Math.cos(t), y = Math.sin(t);
    return [width*(.5+x*(.43-i*.019)),height*(.53+y*(.30-i*.016)-x*(.056+i*.014))];
  }
  function paint(now) {
    frame = 0;
    if (!active || reduce.matches || document.hidden || !ctx) return;
    const dt = lastPaint ? Math.min(now-lastPaint,48) : 16;
    lastPaint = now;
    power *= Math.exp(-dt/190);
    ctx.clearRect(0,0,width,height);
    if (power < .023) { lastPaint=0; return; }
    phase += direction*dt*(.0006+.0022*power);
    for(let lane=0;lane<3;lane++) {
      const head = angle*Math.PI/180+phase+lane*2.08;
      const length = .64+1.30*power;
      const [hx,hy]=track(lane,head), [tx,ty]=track(lane,head-direction*length);
      const ink = ctx.createLinearGradient(tx,ty,hx,hy);
      ink.addColorStop(0,"rgba(213,157,103,0)");
      ink.addColorStop(.62,lane===1?"rgba(221,202,252,.65)":"rgba(240,190,118,.76)");
      ink.addColorStop(1,"#fff3c9");
      ctx.globalAlpha=Math.min(.96,power*1.7); ctx.strokeStyle=ink; ctx.lineWidth=1.3+power*2.2;
      ctx.beginPath();
      for(let j=0;j<=22;j++) {
        const [x,y]=track(lane,head-direction*length*(1-j/22));
        if(j===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
      }
      ctx.stroke();
      const flare=ctx.createRadialGradient(hx,hy,0,hx,hy,11);
      flare.addColorStop(0,"#fff6d7"); flare.addColorStop(.2,"rgba(255,219,160,.9)"); flare.addColorStop(1,"rgba(255,207,151,0)");
      ctx.fillStyle=flare;ctx.fillRect(hx-11,hy-11,22,22);
      // Fine grains disperse off the orbit and disappear before the next gesture.
      for(let j=1;j<=7;j++) {
        const [x,y]=track(lane,head-direction*(.07*j+.03));
        ctx.globalAlpha=power*(1-j/9);ctx.fillStyle=lane===1?"#e3cfff":"#ffdc9b";
        ctx.beginPath();ctx.arc(x,y+Math.sin(phase+j*3.1)*j*1.2,.7+(7-j)*.12,0,Math.PI*2);ctx.fill();
      }
    }
    ctx.globalAlpha=1; frame=requestAnimationFrame(paint);
  }
  function wake() { if (!frame && ctx && !reduce.matches && active && !document.hidden) frame=requestAnimationFrame(paint); }
  function tone(frequency,duration,level,delay=0) {
    if (!soundOn || !sound || sound.state!=="running") return;
    const start=sound.currentTime+delay, end=start+duration;
    const voice=sound.createOscillator(), amp=sound.createGain();
    voice.type="sine"; voice.frequency.setValueAtTime(frequency,start);
    amp.gain.setValueAtTime(.0001,start); amp.gain.exponentialRampToValueAtTime(level,start+.012);
    amp.gain.exponentialRampToValueAtTime(.0001,end);
    voice.connect(amp);amp.connect(sound.destination);voice.start(start);voice.stop(end);
    voice.onended=()=>{voice.disconnect();amp.disconnect();};
  }
  audioButton.onclick=async()=>{
    try {
      if (!soundOn) {
        if (!sound) sound=new (window.AudioContext || window.webkitAudioContext)();
        await sound.resume();soundOn=true;tone(660,.18,.037);
      } else { soundOn=false;await sound.suspend(); }
      audioButton.setAttribute("aria-pressed",String(soundOn));
      audioButton.textContent=soundOn?"音效 · 开":"音效 · 关";
    } catch { soundOn=false;audioButton.disabled=true;audioButton.textContent="音效不可用"; }
  };
  function begin(elements) {
    active=true;angle=0;phase=-1.45;power=1;resize();wake();
    if (!reduce.matches) elements.forEach(({el},index)=>{
      const distance=Math.min(index,elements.length-index);
      el.animate([{translate:"0 30px",scale:".87"},{translate:"0 -3px",scale:"1.01",offset:.76},{translate:"0 0",scale:"1"}],
        {duration:430,delay:distance*15,easing:"cubic-bezier(.2,.74,.24,1)",fill:"backwards"});
    });
    tone(392,.28,.03);tone(587,.32,.019,.06);
  }
  function move(nextAngle) {
    if (!active || reduce.matches) return;
    const delta=nextAngle-angle;angle=nextAngle;
    if(Math.abs(delta)<.035) return;
    direction=Math.sign(delta);power=Math.min(1,Math.max(power,.13+Math.abs(delta)*.075));wake();
  }
  function tick() {
    const now=performance.now();
    if(now-lastTick>65){tone(840,.055,.018);lastTick=now;}
  }
  function step(el,from) {
    if(reduce.matches || !from || !el.animate) return;
    stepAnimation?.cancel();
    stepAnimation=el.animate([{transform:from},{transform:el.style.transform}],{duration:220,easing:"cubic-bezier(.19,.78,.23,1)"});
  }
  function interrupt() {stepAnimation?.cancel();stepAnimation=null;}
  function stop() {active=false;interrupt();cancelAnimationFrame(frame);frame=0;lastPaint=0;power=0;ctx?.clearRect(0,0,width,height);}
  function draw() {tone(523.25,.32,.034);tone(783.99,.54,.029,.09);tone(1046.5,.46,.013,.17);}
  window.addEventListener("resize",()=>{if(active) resize();});
  document.addEventListener("visibilitychange",()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;lastPaint=0;power=0;ctx?.clearRect(0,0,width,height);}});
  reduce.addEventListener("change",()=>{if(reduce.matches){interrupt();cancelAnimationFrame(frame);frame=0;power=0;ctx?.clearRect(0,0,width,height);}});
  return {begin,move,tick,step,interrupt,stop,draw};
})();
