const icons = {
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  map:'<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Z M9 3v15 M15 6v15"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6 M12 7v1"/>',
  reset:'<path d="M4 11a8 8 0 1 1 2 7 M4 4v7h7"/>',
  plus:'<path d="M12 5v14 M5 12h14"/>',
  move:'<path d="M12 2v20 M2 12h20 M8 6l4-4 4 4 M8 18l4 4 4-4 M6 8l-4 4 4 4 M18 8l4 4-4 4"/>',
  send:'<path d="m3 11 18-8-6 18-4-7-8-3Z M11 14 21 3"/>',
  layers:'<path d="m12 3 9 5-9 5-9-5 9-5Z M3 12l9 5 9-5 M3 16l9 5 9-5"/>',
  route:'<circle cx="5" cy="18" r="2"/><circle cx="19" cy="5" r="2"/><path d="M7 18h8a4 4 0 0 0 0-8H9a3 3 0 0 1 0-6h7"/>',
  award:'<circle cx="12" cy="9" r="6"/><path d="m8 14-2 8 6-3 6 3-2-8"/>'
};
document.querySelectorAll('[data-icon]').forEach(el=>{
  el.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[el.dataset.icon]+'</svg>';
});
const $=id=>document.getElementById(id);
document.querySelectorAll('[data-page]').forEach(button=>button.onclick=()=>{
  const page=button.dataset.page;
  document.querySelectorAll('.page').forEach(el=>el.hidden=el.id!==page);
  document.querySelectorAll('[data-page]').forEach(el=>el.classList.toggle('active',el===button));
  $('crumb').textContent=button.textContent.trim();
  $('modeLabel').textContent=page==='dashboard'?'HARDWARE MODE':page==='about'?'PROJECT INFO':'SIMULATION MODE';
});

const scenarios={
  mountain:{desc:'A mountain blocks the direct signal. Position relays around its southern edge.',source:[130,410],gcs:[850,165],hills:[[510,200,145,105],[835,510,120,78]],nodes:[[380,440,'Glider Relay'],[635,360,'Relay 02']]},
  distance:{desc:'The search team is far from GCS. Build a chain of relay nodes across the valley.',source:[105,440],gcs:[895,135],hills:[[480,130,120,72],[680,510,125,70]],nodes:[[360,400,'Glider Relay']]},
  failure:{desc:'A relay has failed. Move or add an active node to restore the route.',source:[130,410],gcs:[850,165],hills:[[510,200,145,105],[835,510,120,78]],nodes:[[380,440,'Glider Relay'],[635,360,'Relay 02',false]]}
};
let nodes=[], scenario, tool='add', route=[], resultState='ready', score=0, nextId=3, drag=null, timer=null, terrain='';
let hadLoss=false;
const range=300;
function reset(){
  clearInterval(timer);timer=null;
  scenario=scenarios[$('scenario').value];
  nodes=scenario.nodes.map((n,i)=>({id:i+1,x:n[0],y:n[1],name:n[2],on:n[3]!==false}));
  nextId=3;route=[];resultState='ready';score=0;hadLoss=false;
  $('scenarioDesc').textContent=scenario.desc;
  $('briefingText').textContent=scenario.desc+' Place or move relays, then send an SOS to reach GCS.';
  terrain=makeTerrain();render();
}
function elevation(x,y){
  let v=.13*Math.sin(x/103+y/170)+.11*Math.cos(y/83-x/140)+.05*Math.sin(x/34+y/53);
  for(const [cx,cy,rx,ry] of scenario.hills){
    v+=1.35*Math.exp(-(((x-cx)/rx)**2+((y-cy)/ry)**2)*1.25);
  }
  v+=.36*Math.exp(-(((x-130)/175)**2+((y-90)/130)**2));
  return v;
}
function makeTerrain(){
  const step=10, cols=101, rows=61, vals=[];
  for(let j=0;j<rows;j++){vals[j]=[];for(let i=0;i<cols;i++)vals[j][i]=elevation(i*step,j*step);}
  let out='<defs><pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="#83b7c4" stroke-opacity=".13" stroke-width="1"/></pattern><pattern id="forest" width="24" height="22" patternUnits="userSpaceOnUse"><path d="m6 2-4 9h8Z m12 10-4 8h8Z" fill="#78ab8a" fill-opacity=".48"/></pattern><radialGradient id="ground"><stop stop-color="#20434a"/><stop offset="1" stop-color="#10272f"/></radialGradient></defs><rect width="1000" height="600" fill="url(#ground)"/>';
  for(let level=-.2;level<1.55;level+=.055){
    let d='';
    for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++){
      const p=[[i*step,j*step],[(i+1)*step,j*step],[(i+1)*step,(j+1)*step],[i*step,(j+1)*step]];
      const v=[vals[j][i],vals[j][i+1],vals[j+1][i+1],vals[j+1][i]];
      const cross=[];
      for(let k=0;k<4;k++){
        const l=(k+1)%4;
        if((v[k]<level)!==(v[l]<level)){
          const t=(level-v[k])/(v[l]-v[k]);
          cross.push([p[k][0]+t*(p[l][0]-p[k][0]),p[k][1]+t*(p[l][1]-p[k][1])]);
        }
      }
      for(let k=0;k+1<cross.length;k+=2)d+='M'+cross[k][0].toFixed(1)+' '+cross[k][1].toFixed(1)+'L'+cross[k+1][0].toFixed(1)+' '+cross[k+1][1].toFixed(1);
    }
    out+='<path d="'+d+'" fill="none" stroke="#76a5a3" stroke-opacity="'+(level>.7?'.43':'.26')+'" stroke-width="'+(Math.round((level+.2)/.055)%4===0?'1.8':'1')+'"/>';
  }
  out+='<rect width="1000" height="600" fill="url(#grid)"/>';
  out+='<ellipse cx="220" cy="185" rx="100" ry="65" fill="#245940" fill-opacity=".45" stroke="#65957a" stroke-dasharray="5 5"/><ellipse cx="220" cy="185" rx="100" ry="65" fill="url(#forest)"/><text x="220" y="190" text-anchor="middle" fill="#c5e5cf" font-size="16" letter-spacing="2">FOREST</text>';
  for(const [x,y,rx,ry] of scenario.hills){
    out+='<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="#b88b4d" fill-opacity=".10" stroke="#ce9d60" stroke-opacity=".55" stroke-width="2" stroke-dasharray="7 7"/>';
    out+='<text x="'+x+'" y="'+(y+5)+'" text-anchor="middle" fill="#d1a976" font-size="16" letter-spacing="3">RIDGE</text>';
  }
  return out;
}
function blocked(a,b){
  return scenario.hills.some(([x,y,rx,ry])=>{
    const ax=(a.x-x)/rx,ay=(a.y-y)/ry,dx=(b.x-a.x)/rx,dy=(b.y-a.y)/ry;
    const t=Math.max(0,Math.min(1,-(ax*dx+ay*dy)/(dx*dx+dy*dy||1)));
    return (ax+t*dx)**2+(ay+t*dy)**2<1;
  });
}
function signalRange(a,b){
  const ax=(a.x-220)/100,ay=(a.y-185)/65,dx=(b.x-a.x)/100,dy=(b.y-a.y)/65;
  const t=Math.max(0,Math.min(1,-(ax*dx+ay*dy)/(dx*dx+dy*dy||1)));
  return (ax+t*dx)**2+(ay+t*dy)**2<1?range*.8:range;
}
function points(){
  return [{id:'source',x:scenario.source[0],y:scenario.source[1],name:'Rescue Team'},...nodes.filter(n=>n.on),{id:'gcs',x:scenario.gcs[0],y:scenario.gcs[1],name:'GCS'}];
}
function links(p){
  const edges=[];
  for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++){
    if(Math.hypot(p[i].x-p[j].x,p[i].y-p[j].y)<=signalRange(p[i],p[j])&&!blocked(p[i],p[j]))edges.push([p[i],p[j]]);
  }
  return edges;
}
function bfs(){
  const p=points(),edges=links(p),queue=[[p[0]]],seen=new Set(['source']);
  while(queue.length){
    const path=queue.shift(),last=path[path.length-1];
    if(last.id==='gcs')return path;
    for(const edge of edges){
      const n=edge[0].id===last.id?edge[1]:edge[1].id===last.id?edge[0]:null;
      if(n&&!seen.has(n.id)){seen.add(n.id);queue.push([...path,n]);}
    }
  }
  return [];
}
function marker(n){
  const color=n.id==='source'?'#ffbb67':n.id==='gcs'?'#54dda5':n.on===false?'#71808d':'#48dcf4';
  let symbol=n.id==='source'?'<path d="M-8 5 0-8 8 5Z" fill="none" stroke="currentColor" stroke-width="2"/>':n.id==='gcs'?'<rect x="-8" y="-7" width="16" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M-5 9H5" stroke="currentColor" stroke-width="2"/>':'<path d="M0 7V-3 M-5 2l5-5 5 5 M-8-5q8-8 16 0" fill="none" stroke="currentColor" stroke-width="2"/>';
  return '<g transform="translate('+n.x+' '+n.y+')" '+(typeof n.id==='number'?'data-node="'+n.id+'"':'')+' style="color:'+color+'"><circle r="26" fill="'+color+'" fill-opacity=".12" stroke="'+color+'" stroke-opacity=".45"/><circle r="18" fill="#10212b" stroke="'+color+'" stroke-width="2"/>'+symbol+'<rect x="'+(-n.name.length*4.5-9)+'" y="32" width="'+(n.name.length*9+18)+'" height="25" rx="5" fill="#0a1822" stroke="'+color+'" stroke-opacity=".5"/><text y="49" text-anchor="middle" fill="'+color+'" font-size="15" font-weight="600">'+n.name+'</text></g>';
}
function render(){
  const p=points(),edges=links(p);
  let svg=terrain;
  for(const [a,b] of edges)svg+='<line x1="'+a.x+'" y1="'+a.y+'" x2="'+b.x+'" y2="'+b.y+'" stroke="#61cddd" stroke-opacity=".55" stroke-width="2" stroke-dasharray="7 7"/>';
  if(route.length>1)svg+='<polyline points="'+route.map(n=>n.x+','+n.y).join(' ')+'" fill="none" stroke="#55e7ab" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>';
  if(resultState==='sending'&&route.length>1){
    const a=route[route.length-2],b=route[route.length-1];
    svg+='<circle r="9" fill="#d5fff0" stroke="#54dda5" stroke-width="3"><animateMotion dur=".4s" fill="freeze" path="M'+a.x+' '+a.y+'L'+b.x+' '+b.y+'"/></circle>';
  }
  const source=p[0],gcs=p[p.length-1];
  svg+=marker(source)+nodes.map(marker).join('')+marker(gcs);
  for(const n of nodes){
    svg+='<g class="map-remove" data-remove="'+n.id+'" transform="translate('+(n.x+21)+' '+(n.y-21)+')" role="button" tabindex="0" aria-label="Remove '+n.name+'"><title>Remove '+n.name+'</title><circle r="12" fill="#a52d42" stroke="#ff91a0" stroke-width="2"/><path d="M-4-4 4 4 M4-4-4 4" stroke="white" stroke-width="2.5" stroke-linecap="round"/></g>';
  }
  $('map').innerHTML=svg;
  $('relayCount').textContent=nodes.filter(n=>n.on).length;
  $('hopCount').textContent=route.length?route.length-1:'—';
  $('score').textContent=resultState==='delivered'?score:'—';
  $('result').textContent=resultState==='delivered'?'SOS DELIVERED · '+(route.length-1)+' hops. Route confirmed.':resultState==='lost'?'COMMUNICATION LOST · '+routeFailureReason():resultState==='sending'?'Sending SOS through the relay route…':'Ready to test the communication route.';
  $('completion').hidden=resultState!=='delivered';
  if(resultState==='delivered'){
    $('completionText').textContent='SOS delivered in '+(route.length-1)+' hops. Score: '+score+' / 1000. '+(hadLoss?'Network restored after a failed attempt. ':'')+'Relays can connect points that cannot communicate directly.';
  }
  $('statusDot').className='dot '+(resultState==='delivered'?'green':resultState==='lost'?'red':'orange');
  $('nodeList').innerHTML='';
  for(const n of nodes){
    const row=document.createElement('div');row.className='node-row';
    const dot=document.createElement('span');dot.className='dot '+(n.on?'cyan':'red');
    const name=document.createElement('b');name.textContent=n.name;
    const toggle=document.createElement('button');toggle.textContent=n.name==='Glider Relay'?(n.on?'RELAY':'GLIDE'):(n.on?'Off':'On');toggle.title='Toggle '+n.name;toggle.onclick=()=>{n.on=!n.on;changed();};
    const del=document.createElement('button');del.textContent='×';del.title='Remove '+n.name;del.onclick=()=>{nodes=nodes.filter(x=>x!==n);changed();};
    row.append(dot,name,toggle,del);$('nodeList').append(row);
  }
}
function routeFailureReason(){
  const p=points(),edges=links(p),seen=new Set(['source']),queue=['source'];
  while(queue.length){
    const id=queue.shift();
    for(const [a,b] of edges){
      const next=a.id===id?b.id:b.id===id?a.id:null;
      if(next!=null&&!seen.has(next)){seen.add(next);queue.push(next);}
    }
  }
  const near=p.some(a=>seen.has(a.id)&&p.some(b=>!seen.has(b.id)&&Math.hypot(a.x-b.x,a.y-b.y)<=range&&blocked(a,b)));
  return near?'A ridge blocks a nearby link. Move or add a relay around it.':'The connected nodes are too far apart for the available signal range. Add or move a relay between them.';
}
function changed(){clearInterval(timer);timer=null;route=[];resultState='ready';render();}
function selectTool(t){tool=t;$('add').classList.toggle('active',t==='add');$('move').classList.toggle('active',t==='move');}
$('add').onclick=()=>selectTool('add');$('move').onclick=()=>selectTool('move');
function coords(e){
  const svg=$('map'),pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;
  return pt.matrixTransform(svg.getScreenCTM().inverse());
}
$('map').addEventListener('pointerdown',e=>{
  if(e.target.closest('[data-remove]'))return;
  const p=coords(e),id=Number(e.target.closest('[data-node]')?.dataset.node);
  if(tool==='move'&&id){drag=nodes.find(n=>n.id===id);$('map').setPointerCapture(e.pointerId);return;}
  if(tool==='add'&&!id&&nodes.length<12){
    const i=nextId++;nodes.push({id:i,x:Math.max(30,Math.min(970,p.x)),y:Math.max(30,Math.min(550,p.y)),name:'Relay '+String(i).padStart(2,'0'),on:true});changed();
  }
});
$('map').addEventListener('click',e=>{
  const badge=e.target.closest('[data-remove]');
  if(!badge)return;
  nodes=nodes.filter(n=>n.id!==Number(badge.dataset.remove));changed();
});
$('map').addEventListener('keydown',e=>{
  if(e.key!=='Enter'&&e.key!==' ')return;
  const badge=e.target.closest('[data-remove]');
  if(!badge)return;
  e.preventDefault();nodes=nodes.filter(n=>n.id!==Number(badge.dataset.remove));changed();
});
$('map').addEventListener('pointermove',e=>{
  if(!drag)return;
  const p=coords(e);drag.x=Math.max(30,Math.min(970,p.x));drag.y=Math.max(30,Math.min(550,p.y));changed();
});
for(const event of ['pointerup','pointercancel'])$('map').addEventListener(event,()=>drag=null);
$('send').onclick=()=>{
  clearInterval(timer);const path=bfs();route=[];resultState=path.length?'sending':'lost';
  if(!path.length){hadLoss=true;render();return;}
  let i=1;route=path.slice(0,1);render();
  timer=setInterval(()=>{
    route=path.slice(0,++i);
    if(i>=path.length){clearInterval(timer);timer=null;resultState='delivered';score=Math.min(1000,Math.max(100,1000-(path.length-2)*100-Math.max(0,nodes.length-(path.length-2))*50)+(hadLoss?100:0));}
    render();
  },450);
};
$('reset').onclick=reset;$('scenario').onchange=reset;
$('retry').onclick=reset;

// Hardware events are kept separate from the simulator.
let port=null,reader=null,reading=false,events=[];
let currentMission={},currentPacket=null;
let hardwareConnected=false,reportedPath=[];
const reportedNodes=new Map();
const staleAfter=15000;
function nodeState(node){
  if(!hardwareConnected)return 'Disconnected';
  if(/^(offline|disconnected|failed|error)$/i.test(node.status))return node.status;
  return Date.now()-node.lastSeen>staleAfter?'Stale':'Online';
}
function observeNode(data){
  const id=data.node_id??data.nodeId;
  if(id==null)return;
  const key=String(id),old=reportedNodes.get(key)||{};
  reportedNodes.set(key,{
    id:key,role:String(data.node_role??data.role??data.node_type??old.role??'Unknown'),
    status:String(data.node_status??data.nodeStatus??old.status??'Reported'),
    mode:String(data.operating_mode??data.operatingMode??old.mode??'Unknown'),
    lastSeen:Date.now()
  });
}
function renderHardware(){
  const list=$('nodeStatusList'),items=[...reportedNodes.values()];
  const online=items.filter(n=>nodeState(n)==='Online');
  const relays=online.filter(n=>/relay/i.test(n.mode)||(/relay/i.test(n.role)&&n.mode==='Unknown'));
  const gliders=items.filter(n=>/glider/i.test(n.role));
  $('hardwareStats').replaceChildren();
  const metrics=[
    ['Online nodes',online.length],['Active relays',relays.length],
    ['Mission status',currentMission.infoStatus??'Waiting'],
    ['Glider mode',gliders.length?gliders.map(n=>n.mode).join(', '):'Unknown']
  ];
  for(const [label,value] of metrics){
    const box=document.createElement('div');box.className='mission-field';
    const small=document.createElement('small');small.textContent=label;
    const strong=document.createElement('strong');strong.textContent=String(value);
    box.append(small,strong);$('hardwareStats').append(box);
  }
  list.replaceChildren();
  if(!items.length)list.textContent='No nodes reported.';
  for(const n of items){
    const row=document.createElement('div');row.className='telemetry-row';
    const title=document.createElement('b');title.textContent=n.id+' · '+n.role;
    const detail=document.createElement('span');detail.textContent=n.mode+' · '+nodeState(n);
    row.append(title,detail);list.append(row);
  }
}
function drawHardwareGraph(){
  const svg=$('hardwareGraph'),ns='http://www.w3.org/2000/svg';
  svg.replaceChildren();
  function shape(tag,attrs,text){
    const el=document.createElementNS(ns,tag);
    for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));
    if(text!=null)el.textContent=text;
    svg.append(el);return el;
  }
  const ids=[...new Set([...reportedPath,...reportedNodes.keys()])];
  const cols=6,rows=Math.max(1,Math.ceil(ids.length/cols)),height=rows*110+20;
  svg.setAttribute('viewBox','0 0 800 '+height);
  if(!ids.length){shape('text',{x:400,y:60,'text-anchor':'middle',fill:'#8b9db2','font-size':16},'Waiting for reported nodes and routes');return;}
  const positions=new Map(ids.map((id,i)=>[id,{x:70+(i%cols)*132,y:40+Math.floor(i/cols)*110}]));
  for(let i=1;i<reportedPath.length;i++){
    const a=positions.get(reportedPath[i-1]),b=positions.get(reportedPath[i]);
    if(a&&b)shape('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke:'#48dcf4','stroke-width':3,'stroke-dasharray':'7 5'});
  }
  for(const [id,p] of positions){
    const n=reportedNodes.get(id),color=n&&nodeState(n)==='Online'?'#54dda5':'#48dcf4';
    shape('circle',{cx:p.x,cy:p.y,r:17,fill:'#102b37',stroke:color,'stroke-width':2});
    shape('text',{x:p.x,y:p.y+36,'text-anchor':'middle',fill:'#dce9f4','font-size':13},id.length>17?id.slice(0,16)+'…':id);
  }
}
function eventTime(data){
  const t=data.event_timestamp??data.eventTimestamp;
  if(t==null)return 'Received '+new Date().toLocaleTimeString();
  if(typeof t==='string'&&!Number.isNaN(Date.parse(t)))return new Date(t).toLocaleString();
  return 'Device time: '+String(t);
}
function renderEventList(){
  const list=$('eventList');list.replaceChildren();
  for(const data of events.slice(0,30)){
    const row=document.createElement('div');row.className='telemetry-row';
    const title=document.createElement('b');
    title.textContent='Packet '+String(data.packet_id??data.packetId??'—')+' · '+String(data.delivery_status??data.deliveryStatus??data.node_status??'Event');
    const time=document.createElement('span');time.textContent=eventTime(data);
    row.append(title,time);list.append(row);
  }
}
function updateMission(data){
  const packet=data.packet_id??data.packetId;
  if(packet!=null&&String(packet)!==String(currentPacket)){
    currentMission={};currentPacket=packet;
  }
  const fields={
    infoMessage:data.sos_message??data.sosMessage??data.message??data.payload,
    infoPacket:packet,
    infoSource:data.source,
    infoDestination:data.destination,
    infoPath:data.transmission_path??data.transmissionPath,
    infoHops:data.hop_count??data.hopCount,
    infoStatus:data.delivery_status??data.deliveryStatus
  };
  for(const [id,value] of Object.entries(fields)){
    if(value!=null)currentMission[id]=value;
  }
  for(const id of Object.keys(fields)){
    const value=currentMission[id];
    $(id).textContent=value==null?(id==='infoStatus'?'Waiting for hardware data':'—'):
      Array.isArray(value)?value.join(' → '):typeof value==='object'?JSON.stringify(value):String(value);
  }
}
function hardwareEvent(line){
  let data;try{data=JSON.parse(line);}catch{return;}
  if(!data||typeof data!=='object'||Array.isArray(data))return;
  observeNode(data);
  updateMission(data);
  events.unshift(data);events=events.slice(0,100);
  $('log').textContent=events.map(x=>JSON.stringify(x,null,2)).join('\n\n');
  const ids=new Set(events.map(x=>x.node_id??x.nodeId).filter(x=>x!=null));
  $('hardwareStats').textContent=ids.size+' reported nodes · '+events.length+' received events · Latest status: '+String(data.delivery_status??data.deliveryStatus??data.node_status??'received');
  const path=data.transmission_path??data.transmissionPath;
  if(Array.isArray(path))reportedPath=path.map(String);
  else if(typeof path==='string')reportedPath=path.split(/\s*(?:→|->)\s*/).filter(Boolean);
  renderHardware();drawHardwareGraph();renderEventList();
  if(Array.isArray(path)){
    $('hardwareRoute').replaceChildren();
    path.forEach((id,i)=>{
      if(i){const arrow=document.createElement('span');arrow.textContent='→';$('hardwareRoute').append(arrow);}
      const chip=document.createElement('b');chip.textContent=String(id);$('hardwareRoute').append(chip);
    });
  }else if(typeof path==='string')$('hardwareRoute').textContent=path;
  if(data.packet_id!=null||data.packetId!=null){
    $('packetInfo').textContent=JSON.stringify({
      packet_id:data.packet_id??data.packetId,source:data.source,destination:data.destination,
      hop_count:data.hop_count??data.hopCount,delivery_status:data.delivery_status??data.deliveryStatus,
      event_timestamp:data.event_timestamp??data.eventTimestamp
    },null,2);
  }
}
function connectionState(on){
  hardwareConnected=on;renderHardware();drawHardwareGraph();
  $('connection').textContent=on?'CONNECTED':'DISCONNECTED';
  $('connect').textContent=on?'Disconnect':'Connect GCS';
}
async function disconnect(){
  reading=false;
  if(reader){try{await reader.cancel();}catch{}}
}
$('connect').onclick=async()=>{
  if(port){await disconnect();return;}
  if(!('serial' in navigator)){$('serialHelp').textContent='Web Serial is unavailable. Open this page in Chrome or Edge on localhost.';return;}
  try{
    const selected=await navigator.serial.requestPort();await selected.open({baudRate:115200});port=selected;reading=true;connectionState(true);
    $('serialHelp').textContent='Connected at 115200 baud. Waiting for JSON lines.';
    const decoder=new TextDecoder();let buffer='';
    reader=port.readable.getReader();
    try{
      while(reading){
        const {value,done}=await reader.read();if(done)break;
        buffer+=decoder.decode(value,{stream:true});const lines=buffer.split('\n');buffer=lines.pop()||'';
        for(const line of lines)hardwareEvent(line.trim());
        if(buffer.length>65536)buffer='';
      }
    }finally{
      reader.releaseLock();reader=null;await port.close();port=null;reading=false;connectionState(false);
    }
  }catch(err){
    port=null;reader=null;reading=false;connectionState(false);
    $('serialHelp').textContent='Connection closed or unavailable: '+err.message;
  }
};
setInterval(renderHardware,3000);
renderHardware();drawHardwareGraph();
reset();
