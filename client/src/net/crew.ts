import { crew, labels, sitting } from '../engine/page/driving/cabin.ts';
import { profile } from '../engine/page/driving/garage.ts';
import { vehicles } from '../engine/shared/driving/vehicles.ts';
import { wrapAngle } from '../shared/angles.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { CarPose, Occupant } from '../engine/page/driving/cabin.ts';

type Driver = CarPose & {id:number};
type CabinGame = Pick<Game,'player'|'playerCar'|'mode'|'say'>;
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
  function release(){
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
    const driver=rows.find(p=>p.seat===0);
    if(!enabled || !driver || (!me && !nearest)){
      panel.hidden=true;open=false;prior='';return;
    }
    const key=[open,owner,driver.model,...rows.map(p=>p.id+'-'+p.seat)].join('/');
    if(key===prior)return;
    prior=key;panel.hidden=false;
    const caption=me?.seat ? labels[me.seat] : me ? 'В машине · '+rows.length+'/5' : 'Сесть в '+vehicles[driver.model].model;
    const hint = matchMedia('(pointer:coarse)').matches ? '' : ' · Shift+F';
    panel.replaceChildren(button((open?'Закрыть':caption)+hint,()=>{open=!open;menu();}));
    if(me?.seat)panel.append(button('Выйти · F',exit));
    if(!open)return;
    const seats=document.createElement('div');
    for(let i=1;i<labels.length;i++){
      const taken=rows.find(p=>p.seat===i);
      const text=(hint?i+' · ':'')+labels[i]+(taken ? taken.id===crew.me?' · вы':' · занято' : me?.seat===0?' · свободно':'');
      const b=button(text,()=>{open=false;send(driver.id,i,driver.model);menu();},!!taken || me?.seat===0);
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
    const seat=open && /^(Digit|Numpad)[1-4]$/.test(e.code) ? Number(e.code.at(-1)) : 0;
    if(!toggle && !seat && !(open && e.code==='Escape'))return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if(e.repeat)return;
    if(seat) panel.querySelectorAll<HTMLButtonElement>('div button').item(seat-1)?.click();
    else {open=toggle && !open;menu();}
  },true);
  function update(rows:readonly Occupant[]){
    const was=crew.riding;
    crew.rows=rows.filter(p=>p.seat>=0 && p.seat<labels.length && vehicles[p.model]);
    enabled=true;
    if(was && !crew.riding)release();
    if(!was && crew.riding){open=false;player.pitch=-.04;}
    crew.exit=exit;
    menu();
  }
  function frame(drivers: Driver[],now:number) {
    const car=game.playerCar.carState;
    const driving=game.mode==='car' && game.playerCar.on;
    const model=vehicles.indexOf(profile);
    if(enabled && driving && !crew.riding && crew.own?.model!==model && now-attempt>=600){
      attempt=now;send(crew.me,0,model);
    }
    if(!driving)attempt=-Infinity;
    const self={id:crew.me,x:car.x,y:car.y,height:car.g,yaw:car.a};
    crew.project(driving ? [...drivers,self] : drivers);
    if(driving && !crew.own)crew.bodies.push(sitting({id:crew.me,driver:crew.me,seat:0,model},self));
    const own=crew.own;
    nearest=undefined;
    if(own?.seat){
      const car=drivers.find(p=>p.id===own.driver);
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
        if(!crew.rows.some(p=>!p.seat && p.id===driver.id))continue;
        nearest=driver;closest=d;
      }
    }
    crew.eye={x:player.x,y:player.y};
    menu();
  }
  function drop(){
    if(crew.riding)release();
    enabled=false;panel.hidden=true;crew.clear();prior='';attempt=-Infinity;
  }
  return {update,frame,drop,welcome(id:number){drop();crew.me=id;},panel};
}
