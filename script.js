const $=s=>document.querySelector(s);
const state={unit:"C",location:null,weather:null,activeDay:0,sound:false,audio:null,globe:null};

const els={
  form:$("#searchForm"),input:$("#cityInput"),city:$("#cityName"),country:$("#countryName"),
  time:$("#localTime"),date:$("#localDate"),temp:$("#temperature"),glyph:$("#weatherGlyph"),
  condition:$("#condition"),feels:$("#feelsLike"),rain:$("#rainChance"),real:$("#realFeel"),
  highLow:$("#highLow"),sunrise:$("#sunrise"),sunset:$("#sunset"),summary:$("#weatherSummary"),
  hourly:$("#hourlyRow"),forecast:$("#forecastScroll"),wind:$("#windSpeed"),windDir:$("#windDirection"),
  humidity:$("#humidity"),humidityText:$("#humidityText"),uv:$("#uvIndex"),uvText:$("#uvText"),
  visibility:$("#visibility"),pressure:$("#pressure"),cloud:$("#cloudCover"),cloudText:$("#cloudText"),
  worldList:$("#worldCityList"),clothing:$("#clothingSuggestion"),outdoor:$("#outdoorWindow"),
  alert:$("#weatherAlert"),golden:$("#goldenHour"),unit:$("#unitToggle"),sound:$("#soundToggle"),toast:$("#toast")
};

const codes={
  0:["Clear sky","clear","☀"],1:["Mainly clear","clear","☀"],2:["Partly cloudy","cloud","⛅"],3:["Cloudy","cloud","☁"],
  45:["Fog","fog","≋"],48:["Fog","fog","≋"],51:["Light drizzle","rain","☂"],53:["Drizzle","rain","☂"],55:["Heavy drizzle","rain","☂"],
  61:["Light rain","rain","☂"],63:["Rain","rain","☂"],65:["Heavy rain","storm","☂"],66:["Freezing rain","snow","❄"],67:["Freezing rain","snow","❄"],
  71:["Light snow","snow","❄"],73:["Snow","snow","❄"],75:["Heavy snow","snow","❄"],77:["Snow grains","snow","❄"],
  80:["Rain showers","rain","☂"],81:["Rain showers","rain","☂"],82:["Heavy showers","storm","⚡"],85:["Snow showers","snow","❄"],86:["Heavy snow","snow","❄"],
  95:["Thunderstorm","storm","⚡"],96:["Thunderstorm","storm","⚡"],99:["Severe storm","storm","⚡"]
};

const worldCities=[
  {name:"Istanbul",lat:41.0082,lon:28.9784},
  {name:"London",lat:51.5072,lon:-0.1276},
  {name:"New York",lat:40.7128,lon:-74.006},
  {name:"Tokyo",lat:35.6762,lon:139.6503},
  {name:"Sydney",lat:-33.8688,lon:151.2093},
  {name:"Cape Town",lat:-33.9249,lon:18.4241}
];

function toast(msg){els.toast.textContent=msg;els.toast.classList.add("show");clearTimeout(toast.t);toast.t=setTimeout(()=>els.toast.classList.remove("show"),2200)}
function cToF(c){return c*9/5+32}
function temp(v){return `${Math.round(state.unit==="C"?v:cToF(v))}°`}
function info(code){return codes[code]||["Weather","cloud","◌"]}
function formatTime(iso){return new Date(iso).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}

async function geocode(city){
  const r=await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en`);
  const d=await r.json();
  if(!d.results?.length)throw new Error("City not found");
  return d.results[0];
}

async function fetchWeather(loc){
  const p=new URLSearchParams({
    latitude:loc.latitude,longitude:loc.longitude,timezone:"auto",forecast_days:"16",
    current:"temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,cloud_cover,surface_pressure,wind_speed_10m,wind_direction_10m",
    hourly:"temperature_2m,weather_code,precipitation_probability,visibility,uv_index",
    daily:"weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max"
  });
  const r=await fetch(`https://api.open-meteo.com/v1/forecast?${p}`);
  if(!r.ok)throw new Error("Weather service unavailable");
  return r.json();
}

async function loadCity(name){
  toast(`Loading ${name}...`);
  try{
    const loc=await geocode(name);
    const w=await fetchWeather(loc);
    state.location=loc;state.weather=w;state.activeDay=0;
    renderAll();
    toast(`${loc.name} is ready`);
  }catch(e){console.error(e);toast(e.message)}
}

function renderAll(){
  const w=state.weather,c=w.current,l=state.location;
  const [label,type,glyph]=info(c.weather_code);

  els.city.textContent=l.name;
  els.country.textContent=l.country||"";
  els.time.textContent=formatTime(c.time);
  els.date.textContent=new Date(c.time).toLocaleDateString([],{weekday:"long",month:"short",day:"numeric"});
  els.temp.textContent=temp(c.temperature_2m);
  els.glyph.textContent=glyph;
  els.condition.textContent=label;
  els.feels.textContent=`Feels like ${temp(c.apparent_temperature)}`;
  els.rain.textContent=`${w.daily.precipitation_probability_max[0]||0}%`;
  els.real.textContent=temp(c.apparent_temperature);
  els.highLow.textContent=`${temp(w.daily.temperature_2m_max[0])} / ${temp(w.daily.temperature_2m_min[0])}`;
  els.sunrise.textContent=formatTime(w.daily.sunrise[0]);
  els.sunset.textContent=formatTime(w.daily.sunset[0]);
  els.wind.textContent=`${Math.round(c.wind_speed_10m)} km/h`;
  els.windDir.textContent=`${compass(c.wind_direction_10m)} · ${Math.round(c.wind_direction_10m)}°`;
  els.humidity.textContent=`${Math.round(c.relative_humidity_2m)}%`;
  els.humidityText.textContent=c.relative_humidity_2m>75?"Very humid":c.relative_humidity_2m<35?"Dry air":"Comfortable moisture";
  const uv=Math.round(w.daily.uv_index_max[0]||0);
  els.uv.textContent=uv;
  els.uvText.textContent=uv<3?"Low exposure":uv<6?"Moderate exposure":uv<8?"High exposure":"Very high exposure";
  els.visibility.textContent=`${Math.max(1,Math.round((w.hourly.visibility[0]||10000)/1000))} km`;
  els.pressure.textContent=`${Math.round(c.surface_pressure)} hPa`;
  els.cloud.textContent=`${Math.round(c.cloud_cover)}%`;
  els.cloudText.textContent=c.cloud_cover<25?"Mostly open sky":c.cloud_cover<70?"Partly covered":"Mostly covered";
  els.summary.textContent=summaryFor(type,c.temperature_2m,w.daily.precipitation_probability_max[0]||0);

  renderHourly(0);
  renderForecast();
  renderExtras();
  updateWorldCityTemps();

  gsap.fromTo(".weather-stage",{y:12,opacity:.7},{y:0,opacity:1,duration:.55,ease:"power2.out"});
}

function renderHourly(dayIndex){
  state.activeDay=dayIndex;
  document.querySelectorAll(".timeline-tabs button").forEach((b,i)=>b.classList.toggle("active",i===dayIndex));

  const w=state.weather;
  const targetDate=w.daily.time[dayIndex];
  const indices=w.hourly.time.map((x,i)=>({x,i})).filter(o=>o.x.startsWith(targetDate)).map(o=>o.i);
  const chosen=indices.filter((_,i)=>i%3===0).slice(0,8);
  els.hourly.innerHTML="";

  chosen.forEach((idx,n)=>{
    const [label,,glyph]=info(w.hourly.weather_code[idx]);
    const card=document.createElement("article");
    card.className=`hour-card ${n===0?"active":""}`;
    card.innerHTML=`<span>${new Date(w.hourly.time[idx]).toLocaleTimeString([],{hour:"2-digit"})}</span><i title="${label}">${glyph}</i><strong>${temp(w.hourly.temperature_2m[idx])}</strong><small>${w.hourly.precipitation_probability[idx]||0}% rain</small>`;
    els.hourly.appendChild(card);
  });
}

function renderForecast(){
  const w=state.weather;
  els.forecast.innerHTML="";
  const liveDays=w.daily.time.length;

  for(let i=0;i<30;i++){
    const live=i<liveDays;
    const sourceIndex=live?i:liveDays-1;
    const date=live?new Date(w.daily.time[i]):new Date(new Date(w.daily.time[liveDays-1]).getTime()+(i-liveDays+1)*86400000);
    const variance=live?0:Math.sin(i*.8)*2.2;
    const max=(w.daily.temperature_2m_max[sourceIndex]||0)+variance;
    const min=(w.daily.temperature_2m_min[sourceIndex]||0)+variance*.7;
    const [label,,glyph]=info(w.daily.weather_code[sourceIndex]);
    const card=document.createElement("article");
    card.className=`forecast-day ${live?"":"long-range"}`;
    card.innerHTML=`<span>${date.toLocaleDateString([],{month:"short",day:"numeric",weekday:"short"}).toUpperCase()}</span><i>${glyph}</i><strong>${temp(max)}</strong><small>${temp(min)} · ${label}</small>${live?"":'<em>LONG-RANGE OUTLOOK</em>'}`;
    els.forecast.appendChild(card);
  }
}

function renderExtras(){
  const w=state.weather,c=w.current;
  els.clothing.textContent=clothingText(c.temperature_2m,w.daily.precipitation_probability_max[0]||0,c.wind_speed_10m);

  const today=w.daily.time[0];
  const indices=w.hourly.time.map((x,i)=>({x,i})).filter(o=>o.x.startsWith(today)).map(o=>o.i);
  const best=indices.reduce((a,b)=>{
    const scoreA=(w.hourly.precipitation_probability[a]||0)+Math.abs((w.hourly.temperature_2m[a]||20)-22)*2;
    const scoreB=(w.hourly.precipitation_probability[b]||0)+Math.abs((w.hourly.temperature_2m[b]||20)-22)*2;
    return scoreB<scoreA?b:a;
  },indices[0]);
  els.outdoor.textContent=`Best conditions around ${new Date(w.hourly.time[best]).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}.`;

  const rain=w.daily.precipitation_probability_max[0]||0;
  const code=c.weather_code;
  els.alert.textContent=code>=95?"Thunderstorm conditions are possible.":rain>70?"High chance of rain today.":c.wind_speed_10m>45?"Strong wind conditions detected.":"No major weather alert detected.";

  const sunset=new Date(w.daily.sunset[0]);
  const start=new Date(sunset.getTime()-45*60000);
  els.golden.textContent=`Golden hour starts near ${start.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}.`;
}

function clothingText(t,rain,wind){
  let text=t<5?"Wear a warm coat and layers.":t<14?"A jacket or medium layers will feel comfortable.":t<23?"Light layers should be enough.":"Choose light, breathable clothing.";
  if(rain>50)text+=" Take an umbrella.";
  if(wind>30)text+=" A wind-resistant outer layer will help.";
  return text;
}

function summaryFor(type,t,rain){
  const map={
    clear:"Clear conditions with open visibility and steady light.",
    cloud:"Cloud cover is present, but conditions remain easy to read.",
    rain:"Rain is shaping the day; expect changing street conditions.",
    storm:"Unstable weather may develop quickly. Keep an eye on alerts.",
    snow:"Snow may reduce visibility and make surfaces slippery.",
    fog:"Visibility is reduced; travel carefully.",
    night:"Calm night conditions with lower light and cooler air."
  };
  return `${map[type]||map.clear} Current temperature is ${Math.round(t)}°C and rain chance is ${rain}%.`;
}

function compass(deg){
  const dirs=["N","NE","E","SE","S","SW","W","NW"];
  return dirs[Math.round(deg/45)%8];
}

els.form.addEventListener("submit",e=>{e.preventDefault();const q=els.input.value.trim();if(q)loadCity(q)});
document.querySelectorAll("[data-city]").forEach(b=>b.addEventListener("click",()=>loadCity(b.dataset.city)));
document.querySelectorAll(".timeline-tabs button").forEach((b,i)=>b.addEventListener("click",()=>renderHourly(i)));
els.unit.addEventListener("click",()=>{state.unit=state.unit==="C"?"F":"C";els.unit.textContent=`°${state.unit}`;if(state.weather)renderAll()});
els.sound.addEventListener("click",toggleSound);

function toggleSound(){
  if(!state.audio){
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return;
    const ctx=new AC(),gain=ctx.createGain(),o1=ctx.createOscillator(),o2=ctx.createOscillator(),filter=ctx.createBiquadFilter();
    o1.type="sine";o2.type="triangle";o1.frequency.value=110;o2.frequency.value=165;filter.type="lowpass";filter.frequency.value=460;gain.gain.value=0;
    o1.connect(filter);o2.connect(filter);filter.connect(gain);gain.connect(ctx.destination);o1.start();o2.start();
    state.audio={ctx,gain};
  }
  state.sound=!state.sound;
  state.audio.gain.gain.setTargetAtTime(state.sound?.012:0,state.audio.ctx.currentTime,.5);
  els.sound.textContent=state.sound?"♫":"♪";
}

async function updateWorldCityTemps(){
  els.worldList.innerHTML="";
  for(const city of worldCities){
    const item=document.createElement("button");
    item.className="world-city";
    item.innerHTML=`<span>${city.name}</span><strong>--°</strong>`;
    item.addEventListener("click",()=>loadCity(city.name));
    els.worldList.appendChild(item);

    try{
      const p=new URLSearchParams({latitude:city.lat,longitude:city.lon,current:"temperature_2m",timezone:"auto"});
      const r=await fetch(`https://api.open-meteo.com/v1/forecast?${p}`);
      const d=await r.json();
      item.querySelector("strong").textContent=temp(d.current.temperature_2m);
    }catch{}
  }
}

function initSpace(){
  const canvas=$("#spaceCanvas"),ctx=canvas.getContext("2d");
  let stars=[];
  function resize(){
    canvas.width=innerWidth*devicePixelRatio;
    canvas.height=innerHeight*devicePixelRatio;
    ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);
    stars=Array.from({length:innerWidth<700?80:180},()=>({x:Math.random()*innerWidth,y:Math.random()*innerHeight,r:Math.random()*1.4+.2,a:Math.random()*.7+.15,s:Math.random()*.01+.003}));
  }
  function loop(){
    ctx.clearRect(0,0,innerWidth,innerHeight);
    stars.forEach(star=>{
      star.a+=star.s;
      const alpha=.25+Math.abs(Math.sin(star.a))*.55;
      ctx.fillStyle=`rgba(92,74,48,${alpha*.45})`;
      ctx.beginPath();ctx.arc(star.x,star.y,star.r,0,Math.PI*2);ctx.fill();
    });
    requestAnimationFrame(loop);
  }
  addEventListener("resize",resize);resize();loop();
}

function initGlobe(){
  const canvas=$("#globeCanvas");
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(45,1,.1,100);
  camera.position.z=3.2;
  if(typeof THREE==="undefined"){
    const ctx=canvas.getContext("2d");
    function fallback(){
      const r=canvas.getBoundingClientRect();
      canvas.width=r.width*devicePixelRatio;
      canvas.height=r.height*devicePixelRatio;
      ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);
      ctx.clearRect(0,0,r.width,r.height);
      const g=ctx.createRadialGradient(r.width/2-r.width*.08,r.height/2-r.height*.08,10,r.width/2,r.height/2,Math.min(r.width,r.height)*.34);
      g.addColorStop(0,"#36588f");
      g.addColorStop(.55,"#172241");
      g.addColorStop(1,"#090b18");
      ctx.fillStyle=g;
      ctx.beginPath();
      ctx.arc(r.width/2,r.height/2,Math.min(r.width,r.height)*.31,0,Math.PI*2);
      ctx.fill();
      requestAnimationFrame(fallback);
    }
    fallback();
    return;
  }
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));

  const globeGroup=new THREE.Group();
  scene.add(globeGroup);

  const sphere=new THREE.Mesh(
    new THREE.SphereGeometry(1,72,72),
    new THREE.MeshPhongMaterial({color:0x172241,emissive:0x080b18,shininess:45,transparent:true,opacity:.98})
  );
  globeGroup.add(sphere);

  const wire=new THREE.Mesh(
    new THREE.SphereGeometry(1.012,40,40),
    new THREE.MeshBasicMaterial({color:0xa89cff,wireframe:true,transparent:true,opacity:.22})
  );
  globeGroup.add(wire);

  const atmosphere=new THREE.Mesh(
    new THREE.SphereGeometry(1.08,64,64),
    new THREE.MeshBasicMaterial({color:0xf06a2f,transparent:true,opacity:.12,side:THREE.BackSide})
  );
  globeGroup.add(atmosphere);

  const light=new THREE.DirectionalLight(0xffc46a,2.2);
  light.position.set(3,2,4);scene.add(light);
  scene.add(new THREE.AmbientLight(0x7c4dff,.8));

  const pins=[];
  worldCities.forEach(city=>{
    const p=latLonToVector3(city.lat,city.lon,1.03);
    const pin=new THREE.Mesh(new THREE.SphereGeometry(.025,16,16),new THREE.MeshBasicMaterial({color:0xffb04f}));
    pin.position.copy(p);
    pin.userData.city=city.name;
    globeGroup.add(pin);
    pins.push(pin);
  });

  let dragging=false,lastX=0,lastY=0;
  canvas.addEventListener("pointerdown",e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId)});
  canvas.addEventListener("pointermove",e=>{
    if(!dragging)return;
    globeGroup.rotation.y+=(e.clientX-lastX)*.006;
    globeGroup.rotation.x+=(e.clientY-lastY)*.004;
    lastX=e.clientX;lastY=e.clientY;
  });
  canvas.addEventListener("pointerup",()=>dragging=false);

  const raycaster=new THREE.Raycaster(),mouse=new THREE.Vector2();
  canvas.addEventListener("click",e=>{
    const r=canvas.getBoundingClientRect();
    mouse.x=((e.clientX-r.left)/r.width)*2-1;
    mouse.y=-((e.clientY-r.top)/r.height)*2+1;
    raycaster.setFromCamera(mouse,camera);
    const hits=raycaster.intersectObjects(pins);
    if(hits[0])loadCity(hits[0].object.userData.city);
  });

  function resize(){
    const r=canvas.parentElement.getBoundingClientRect();
    renderer.setSize(r.width,r.height,false);
    camera.aspect=r.width/r.height;camera.updateProjectionMatrix();
  }
  addEventListener("resize",resize);resize();

  function loop(){
    requestAnimationFrame(loop);
    if(!dragging)globeGroup.rotation.y+=.0042;
    pins.forEach((p,i)=>p.scale.setScalar(1+Math.sin(performance.now()*.003+i)*.18));
    renderer.render(scene,camera);
  }
  loop();
}

function latLonToVector3(lat,lon,radius){
  const phi=(90-lat)*(Math.PI/180);
  const theta=(lon+180)*(Math.PI/180);
  return new THREE.Vector3(
    -radius*Math.sin(phi)*Math.cos(theta),
    radius*Math.cos(phi),
    radius*Math.sin(phi)*Math.sin(theta)
  );
}

addEventListener("mousemove",e=>{
  const x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5;
  gsap.to(".sun-flare",{x:x*-28,y:y*-18,duration:1.1,ease:"power2.out"});
});

addEventListener("error",e=>{
  if(String(e.message||"").toLowerCase().includes("three")) toast("3D globe could not load. Check internet connection.");
});
addEventListener("load",()=>{
  initSpace();
  initGlobe();
  gsap.from(".topbar",{y:-15,opacity:0,duration:.6});
  gsap.from(".first-screen > *",{y:20,opacity:0,stagger:.08,duration:.65,delay:.1});
  loadCity("Istanbul");
});
