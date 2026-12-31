import { crew, labels, sitting } from '../engine/page/driving/cabin.ts';
import { profile, takeVehicle } from '../engine/page/driving/garage.ts';
import { vehicles } from '../engine/shared/driving/vehicles.ts';
import { wrapAngle } from '../shared/angles.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { CarPose, Occupant } from '../engine/page/driving/cabin.ts';

type Driver = CarPose & {id:number};
type CabinGame = Pick<Game,'player'|'playerCar'|'mode'|'say'|'cabinMode'>;
export function createCrew(game:CabinGame,send:(driver:number,seat:number,model:number)=>void){
  const panel=document.createElement('aside');
  panel.className='crew-seat';
  panel.hidden=true;
  const css=document.createElement('style');
  css.textContent=`
    .crew-seat{position:fixed;z-index:9;left:50%;bottom:max(86px,env(safe-area-inset-bottom));transform:translateX(-50%);pointer-events:auto;
      background:#101a24ed;color:#eef6fa;border:1px solid #fff3;border-radius:16px;padding:10px;width:max-content;max-width:92vw;font:600 14px/1.35 system-ui}
    .crew-seat button{font:inherit;background:#253643;color:inherit;border:0;border-radius:10px;min-height:40px;padding:8px 12px;cursor:pointer}
    .crew-seat button:disabled{opacity:.55;cursor:default}
    .crew-seat button.selected,.crew-seat button:first-child{color:#10212c;background:#c3f598}
    .crew-seat div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin-top:8px}
    .crew-seat strong{display:block;max-width:75vw;margin:4px 2px}
    .menu .crew-seat,body:not(.play) .crew-seat{display:none}
    @media(pointer:coarse){.crew-seat{bottom:32%;font-size:12px;max-width:78vw}.crew-seat button{padding:7px}}
  `;
  document.head.append(css);
  document.body.append(panel);
  for(const name of ['pointerdown','click','touchstart'])panel.addEventListener(name,e=>e.stopPropagation());
  const player=game.player;
  let enabled=false,open=false,prior='',attempt=-Infinity,previous:Driver|undefined;
  let nearest:Driver|undefined;
  let pending:number|undefined;
  const localPose=():Driver=>{
    const car=game.playerCar.carState;
    return {id:crew.me,x:car.x,y:car.y,height:car.g,yaw:car.a,vx:car.speed,vy:car.sideSpeed};
  };
  const stationary=(p:Driver|undefined)=>p && Math.hypot(p.vx??0,p.vy??0)<=1.5;
  function choose(owner:Occupant,seat:number){
    const me=crew.own;
    const pose=owner.id===crew.me ? localPose() : previous ?? nearest;
    if((!me || !seat || !me.seat) && !stationary(pose)){
      game.say('Дождитесь остановки машины');return;
    }
    if (seat===0 && game.playerCar.prep && !game.playerCar.prep()) {
      game.say('Салон загружается. Попробуйте ещё раз');return;
    }
    pending=seat;
    open=false;
    send(owner.id,seat,owner.model);
    menu();
  }
  function release(){
    if (game.playerCar.on && previous?.id===crew.me) game.playerCar.leave();
    if(previous && game.mode==='walk'){
      const [x,y,g]=game.playerCar.stand({x:previous.x,y:previous.y,a:previous.yaw,g:previous.height});
      Object.assign(player,{x,y,g,eyeHeight:g+1.72,cameraHeight:g+1.72,verticalSpeed:0});
    }
    previous=undefined;open=false;
  }
  function exit(){
    const me=crew.own;
    if(!me?.seat)return;
    if(previous && Math.hypot(previous.vx??0,previous.vy??0)>1.5){
      game.say('Дождитесь остановки машины');return;
    }
    send(me.driver,255,me.model);
  }
  function button(title:string,act:()=>void,disabled=false){
    const b=document.createElement('button');
    b.type='button'; b.textContent=title;b.disabled=disabled;b.onclick=act;
    return b;
  }
  function menu(){
    const me=crew.own;
    const owner=me?.driver ?? nearest?.id;
    const rows=crew.seats(owner??-1);
    const driver=rows.find(p=>p.id===owner);
    if(!enabled || !driver || (!me && !nearest)){
      panel.hidden=true;open=false;prior='';return;
    }
    const key=[open,owner,driver.model,...rows.map(p=>p.id+'-'+p.seat)].join('/');
    if(key===prior)return;
    prior=key;panel.hidden=false;
    const caption=me?.seat ? labels[me.seat] : me ? 'Сменить место · '+rows.length+'/5' : 'Сесть в '+vehicles[driver.model].model;
    const hint = matchMedia('(pointer:coarse)').matches ? '' : ' · Shift+F';
    panel.replaceChildren(button((open?'Закрыть':caption)+hint,()=>{open=!open;menu();}));
    if(me?.seat)panel.append(button('Выйти · F',exit));
    if(!open)return;
    const seats=document.createElement('div');
    for(const i of [1,2,3,4,0]){
      if (i===0 && !me) continue;
      const taken=rows.find(p=>p.seat===i);
      const text=(hint?i+' · ':'')+labels[i]+(taken ? taken.id===crew.me?' · вы':' · занято' : me?.seat===0?' · свободно':'');
      const b=button(text,()=>choose(driver,i),!!taken);
      b.dataset.seat=String(i);
      if(taken?.id===crew.me)b.className='selected';
      seats.append(b);
    }
    panel.append(seats);
  }
  // A locked mouse cannot click the HUD. Only claim number keys while this
  // seat picker is open. F by itself keeps the game's normal car action.
  window.addEventListener('keydown',e=>{
    if(panel.hidden || !document.body.classList.contains('play') || document.body.classList.contains('menu')
      || (e.target instanceof Element && e.target.closest('input,textarea,[contenteditable=true]')))return;
    const toggle=e.code==='KeyF' && e.shiftKey;
    if(crew.riding && e.code==='KeyF' && !e.shiftKey){
      e.preventDefault();
      e.stopImmediatePropagation();
      if(!e.repeat) exit();
      return;
    }
    const seat=open && /^(Digit|Numpad)[0-4]$/.test(e.code) ? Number(e.code.at(-1)) : null;
    if(!toggle && seat===null && !(open && e.code==='Escape'))return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if(e.repeat)return;
    if(seat!==null) panel.querySelector<HTMLButtonElement>('[data-seat="'+seat+'"]')?.click();
    else {open=toggle && !open;menu();}
  },true);
  function update(rows:readonly Occupant[]){
    const before=crew.own;
    crew.rows=rows.filter(p=>p.seat>=0 && p.seat<labels.length && vehicles[p.model]);
    enabled=true;
    const after=crew.own;
    if (pending!==undefined && after?.seat!==pending) game.say('Место уже занято или машина движется');
    pending=undefined;
    if (before?.seat && !after) release();
    if (after?.seat) {
      if (!before?.seat) {
        open=false;player.pitch=-.04;
        if (after.driver===crew.me) {
          previous=localPose();
          Object.assign(game.playerCar.carState,{speed:0,sideSpeed:0,w:0,throttle:0});
          game.cabinMode(false);
        } else previous=undefined;
      } else if (before.driver===crew.me && after.driver!==crew.me) {
        // Another occupant took the wheel. The remote shell replaces ours.
        game.playerCar.drop();
        if (previous) previous={...previous,id:after.driver};
      }
    } else if (before?.seat && after?.seat===0) {
      const pose=before.driver===crew.me ? localPose() : previous ?? crew.cars.get(before.driver);
      if (pose && takeVehicle(game.playerCar,after.model,pose)) game.cabinMode(true);
      previous=undefined;open=false;
    }
    crew.exit=exit;
    menu();
  }
  function frame(drivers: Driver[],now:number) {
    const driving=game.playerCar.on && (game.mode==='car' || crew.own?.driver===crew.me);
    const model=vehicles.indexOf(profile);
    if(enabled && driving && !crew.riding && crew.own?.model!==model && now-attempt>=600){
      attempt=now;send(crew.me,0,model);
    }
    if(!driving)attempt=-Infinity;
    const self=localPose();
    crew.project(driving ? [...drivers,self] : drivers);
    if(driving && !crew.own)crew.bodies.push(sitting({id:crew.me,driver:crew.me,seat:0,model},self));
    const own=crew.own;
    nearest=undefined;
    if(own?.seat){
      const car=own.driver===crew.me ? self : drivers.find(p=>p.id===own.driver);
      if(car && game.mode==='walk') {
        const {head}=sitting(own,car);
        player.yaw=previous ? wrapAngle(player.yaw+wrapAngle(car.yaw-previous.yaw)) : car.yaw;
        Object.assign(player,{x:head.x,y:head.y,g:car.height,eyeHeight:head.height,cameraHeight:head.height,verticalSpeed:0});
        previous=car;
      } else if(game.mode!=='walk')send(own.driver,255,own.model);
    }else if(!own && game.mode==='walk'){
      let closest=3.8;
      for(const driver of drivers){
        const d=Math.hypot(driver.x-player.x,driver.y-player.y);
        if(d>closest || Math.abs(driver.height-player.g)>1.6 || Math.hypot(driver.vx??0,driver.vy??0)>1.5)continue;
        if(!crew.rows.some(p=>p.id===driver.id && p.driver===driver.id))continue;
        nearest=driver;closest=d;
      }
    }
    crew.eye={x:player.x,y:player.y};
    menu();
  }
  function drop(){
    if(crew.riding)release();
    enabled=false;panel.hidden=true;crew.clear();prior='';attempt=-Infinity;pending=nearest=previous=undefined;open=false;
  }
  // The stationary car is still sent under its former driver's ID while
  // seat zero is free. Hide the occupant's walking proxy, never that shell.
  function visible<T extends {id:number;mode:string}>(peers:T[]) {
    return peers.filter(peer=>{
      if(peer.mode==='plane') return false;
      const row=crew.rows.find(p=>p.id===peer.id);
      return !row || (row.driver===peer.id && peer.mode==='car');
    });
  }
  return {update,frame,drop,visible,welcome(id:number){drop();crew.me=id;},panel};
}

// The offline city has no room task. Use the same picker and camera, and
// keep the sole local car as the stationary anchor while the wheel is empty.
export function offlineCrew(game:CabinGame) {
  const local=-2;
  const net=createCrew(game,(_,seat,model)=>{
    net.update(seat===255 ? [] : [{id:local,driver:local,seat,model}]);
  });
  net.welcome(local);
  net.update([]);
  return (now:number)=>{
    if (!game.playerCar?.carState) return;
    if (!game.playerCar.on && crew.own) net.update([]);
    net.frame([],now);
  };
}
