/* -------------------------
   Advanced Weather App JS
   - Desktop-first animated backgrounds
   - Canvas particles for rain/snow/fog
   - SVG layers for sun/cloud elements
   ------------------------- */

const API_KEY = "088477e80ff397f8b9dae21a131f4d9e"; // <-- replace if desired
const $ = id => document.getElementById(id);

const app = $("app"), sky = $("sky"), panel = $("panel"), viz = $("viz");
const particlesCanvas = $("particles"), ctx = particlesCanvas.getContext("2d");
const svgLayer = $("svgLayer");
const unitToggle = $("unitToggle");

let unitC = true; // true: C, false: F
unitToggle.addEventListener('click', () => {
  unitC = !unitC;
  unitToggle.style.background = unitC ? "linear-gradient(180deg,#ffd166,#ffb703)" : "rgba(255,255,255,0.06)";
  updateDisplayedTemp();
});

/* UI elements */
const cityInput = $("cityInput"), searchBtn = $("searchBtn");
const conditionText = $("conditionText"), tempValue = $("tempValue"), place = $("place"), timeLocal = $("timeLocal");
const feels = $("feels"), wind = $("wind"), humidity = $("humidity"), pressure = $("pressure"), sunrise = $("sunrise"), sunset = $("sunset");

searchBtn.addEventListener('click', fetchWeather);
cityInput.addEventListener('keydown', (e)=>{ if(e.key === 'Enter') fetchWeather(); });

/* ---------- Particle system (rain/snow/fog) ---------- */
let particles = [];
let particleMode = null; // "rain", "snow", "fog", null

function resizeCanvas(){
  particlesCanvas.width = viz.clientWidth * devicePixelRatio;
  particlesCanvas.height = viz.clientHeight * devicePixelRatio;
  particlesCanvas.style.width = viz.clientWidth + 'px';
  particlesCanvas.style.height = viz.clientHeight + 'px';
  ctx.scale(devicePixelRatio, devicePixelRatio);
}
window.addEventListener('resize', ()=>{ resizeCanvas(); });

function spawnParticles(mode){
  particleMode = mode;
  particles = [];
  const w = viz.clientWidth, h = viz.clientHeight;
  if(mode === 'rain'){
    for(let i=0;i<180;i++){
      particles.push({
        x: Math.random()*w,
        y: Math.random()*-h,
        len: 10 + Math.random()*18,
        speed: 800 + Math.random()*800,
        sway: Math.random()*0.6 - 0.3
      });
    }
  } else if(mode === 'snow'){
    for(let i=0;i<120;i++){
      particles.push({
        x: Math.random()*w,
        y: Math.random()*-h,
        r: 2 + Math.random()*4,
        speed: 60 + Math.random()*60,
        drift: Math.random()*0.6 - 0.3
      });
    }
  } else if(mode === 'fog'){
    for(let i=0;i<40;i++){
      particles.push({
        x: Math.random()*w,
        y: Math.random()*h,
        r: 60 + Math.random()*140,
        alpha: 0.02 + Math.random()*0.06,
        drift: Math.random()*0.2 - 0.1,
      });
    }
  } else {
    particles = [];
  }
}

let lastTime=0;
function particleTick(ts){
  const dt = (ts - lastTime)/1000 || 0;
  lastTime = ts;
  ctx.clearRect(0,0,particlesCanvas.width,particlesCanvas.height);
  const w = viz.clientWidth, h = viz.clientHeight;

  if(particleMode === 'rain'){
    ctx.strokeStyle = 'rgba(200,220,255,0.35)';
    ctx.lineWidth = 1;
    particles.forEach(p=>{
      p.x += p.sway * dt * 60;
      p.y += (p.speed * dt)/10;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.sway*10, p.y + p.len);
      ctx.stroke();
      if(p.y > h + 20){ p.y = -10 - Math.random()*h; p.x = Math.random()*w; }
    });
  } else if(particleMode === 'snow'){
    particles.forEach(p=>{
      p.x += p.drift * dt * 50;
      p.y += (p.speed * dt);
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI*2); ctx.fill();
      if(p.y > h + 10){ p.y = -10 - Math.random()*h; p.x = Math.random()*w; }
    });
  } else if(particleMode === 'fog'){
    particles.forEach(p=>{
      p.x += p.drift * dt * 10;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      g.addColorStop(0, `rgba(255,255,255,${p.alpha})`);
      g.addColorStop(1, `rgba(255,255,255,0)`);
      ctx.fillStyle = g;
      ctx.fillRect(0,0,w,h);
    });
  }
  requestAnimationFrame(particleTick);
}

/* ---------- SVG layers for sun/cloud icons ---------- */
function showSunny(){
  svgLayer.innerHTML = `
    <svg width="240" height="240" viewBox="0 0 240 240" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="glow"><feGaussianBlur stdDeviation="8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <g transform="translate(120,120)">
        <g class="rays" style="transform-origin:50% 50%;">
          ${Array.from({length:12}).map((_,i)=>`<rect x="-2" y="-70" width="4" height="28" fill="#ffd166" opacity="0.95" transform="rotate(${i*30})"></rect>`).join('')}
        </g>
        <circle r="46" fill="#ffd166" filter="url(#glow)"></circle>
      </g>
    </svg>
  `;
  svgLayer.querySelector('g.rays').style.animation = 'spin 20s linear infinite';
  addGlobalStyle(`
    @keyframes spin{100%{transform:rotate(360deg)}}
    @keyframes pulse{0%,100%{r:46}50%{r:50}}
    circle{animation:pulse 5s ease-in-out infinite;}
  `);
}

function showCloudy(speedBoost=false){
  svgLayer.innerHTML = `
    <svg width="360" height="200" viewBox="0 0 360 200" xmlns="http://www.w3.org/2000/svg">
      <g fill="#fff" opacity="0.92" class="clouds">
        <ellipse cx="120" cy="100" rx="70" ry="40" />
        <ellipse cx="190" cy="95" rx="55" ry="36" />
        <ellipse cx="150" cy="75" rx="55" ry="38" />
      </g>
    </svg>`;
  const speed = speedBoost ? 'cloudMove 12s ease-in-out infinite alternate' : 'cloudMove 20s ease-in-out infinite alternate';
  svgLayer.querySelector('.clouds').style.animation = speed;
  addGlobalStyle(`
    @keyframes cloudMove{
      0%{transform:translateX(0px)}
      50%{transform:translateX(-15px)}
      100%{transform:translateX(0px)}
    }
  `);
}

function showStorm(){
  svgLayer.innerHTML = `
    <svg width="320" height="220" viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg">
      <g fill="#fff" opacity="0.95">
        <ellipse cx="120" cy="80" rx="70" ry="40" />
        <ellipse cx="190" cy="75" rx="55" ry="36" />
      </g>
      <polygon points="150,120 170,160 140,156 155,192 125,156 140,156" fill="#ffd166"/>
    </svg>`;
}

function showSnow(){
  svgLayer.innerHTML = `
    <svg width="260" height="220" viewBox="0 0 260 220" xmlns="http://www.w3.org/2000/svg">
      <g fill="#fff">
        <ellipse cx="120" cy="90" rx="60" ry="34"></ellipse>
      </g>
      <g id="flakes"></g>
    </svg>`;
  const flakes = svgLayer.querySelector('#flakes');
  for(let i=0;i<6;i++){
    const cx = 30 + Math.random()*200, cy = 120 + Math.random()*40;
    const c = document.createElementNS('http://www.w3.org/2000/svg','circle');
    c.setAttribute('cx',cx); c.setAttribute('cy',cy); c.setAttribute('r',2+Math.random()*3);
    c.setAttribute('fill','#fff'); flakes.appendChild(c);
  }
}

function showFog(){
  svgLayer.innerHTML = `
    <svg width="360" height="140" viewBox="0 0 360 140" xmlns="http://www.w3.org/2000/svg">
      <g fill="#fff" opacity="0.9">
        <ellipse cx="90" cy="60" rx="50" ry="24"></ellipse>
        <ellipse cx="180" cy="70" rx="70" ry="30"></ellipse>
        <ellipse cx="260" cy="60" rx="50" ry="24"></ellipse>
      </g>
    </svg>`;
}

function clearViz(){ svgLayer.innerHTML = ''; }

function addGlobalStyle(css){
  if(!document._addedCSS){ document._addedCSS = document.createElement('style'); document.head.appendChild(document._addedCSS); }
  document._addedCSS.textContent += css;
}

/* ---------- Helpers ---------- */
function toLocalTime(ts, tzOffsetSeconds){
  const d = new Date((ts + tzOffsetSeconds) * 1000);
  return d.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
}

function setBackgroundFor(type, isNight=false, tempC=0){
  panel.className = panel.className.replace(/\b(sunny-bg|cloudy-bg|rainy-bg|snowy-bg|fog-bg|night-bg)\b/g, '').trim();
  sky.className = 'sky';
  clearViz();

  if(tempC >= 30){ 
    panel.classList.add('sunny-bg'); 
    showSunny(); 
    spawnParticles(null);
    return;
  }

  if(type === 'Clear'){
    if(isNight){ panel.classList.add('night-bg'); showSunny(); } 
    else { panel.classList.add('sunny-bg'); showSunny(); }
    spawnParticles(null);
  } else if(type === 'Clouds'){
    panel.classList.add('cloudy-bg');
    showCloudy(tempC >= 30); 
    spawnParticles(null);
  } else if(type === 'Rain' || type === 'Drizzle'){
    panel.classList.add('rainy-bg');
    showCloudy(); spawnParticles('rain');
  } else if(type === 'Thunderstorm'){
    panel.classList.add('rainy-bg');
    showStorm(); spawnParticles('rain');
  } else if(type === 'Snow'){
    panel.classList.add('snowy-bg');
    showSnow(); spawnParticles('snow');
  } else if(type === 'Fog' || type === 'Mist' || type === 'Haze'){
    panel.classList.add('fog-bg');
    showFog(); spawnParticles('fog');
  } else {
    panel.classList.add('sunny-bg'); showCloudy(); spawnParticles(null);
  }
}

/* ---------- Temp display conversion ---------- */
let currentData = null;
function formatTemp(t){ return unitC ? `${Math.round(t)}°C` : `${Math.round(t*9/5 + 32)}°F`; }
function updateDisplayedTemp(){
  if(!currentData) return;
  tempValue.textContent = formatTemp(currentData.main.temp);
  feels.textContent = formatTemp(currentData.main.feels_like);
  wind.textContent = `${currentData.wind.speed} m/s`;
  humidity.textContent = `${currentData.main.humidity} %`;
  pressure.textContent = `${currentData.main.pressure} hPa`;
}

/* ---------- Core: fetch weather ---------- */
async function fetchWeather(){
  const city = cityInput.value.trim();
  if(!city) return alert('Type a city name — e.g. "New Delhi" or "San Francisco"');

  conditionText.textContent = 'Loading...';
  tempValue.textContent = '--°';
  place.textContent = city;
  try {
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`;
    const res = await fetch(url);
    if(!res.ok) throw new Error('City not found or API error');
    const data = await res.json();
    currentData = data;

    const main = data.weather[0].main;
    const desc = data.weather[0].description;
    const localTs = Math.floor(Date.now()/1000) + data.timezone;
    const isNight = (localTs < data.sys.sunrise) || (localTs > data.sys.sunset);
    const tempC = data.main.temp;

    conditionText.textContent = capitalize(desc);
    place.textContent = `${data.name}, ${data.sys.country}`;
    timeLocal.textContent = new Date().toLocaleString();
    updateDisplayedTemp();

    wind.textContent = `${data.wind.speed} m/s`;
    humidity.textContent = `${data.main.humidity} %`;
    pressure.textContent = `${data.main.pressure} hPa`;
    sunrise.textContent = toLocalTime(data.sys.sunrise, data.timezone);
    sunset.textContent = toLocalTime(data.sys.sunset, data.timezone);

    setBackgroundFor(main, isNight, tempC);

  } catch(err){
    console.error(err);
    alert('Error: ' + err.message);
    conditionText.textContent = '—';
  }
}

function capitalize(s){ return s.charAt(0).toUpperCase() + s.slice(1); }

resizeCanvas();
requestAnimationFrame(particleTick);

cityInput.value = "Bengaluru";
fetchWeather();
