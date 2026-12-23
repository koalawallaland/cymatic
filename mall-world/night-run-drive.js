// Street physics for the two boulevard acts. Metres, seconds, local +z behind KT.
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const follow = (a, b, rate, dt) => a + (b-a) * -Math.expm1(-rate*dt);
export function resetDrive(s) {
  Object.assign(s, {pedal:0, vx:0, slip:0, pitch:0, lean:0, clean:0, passes:0, close:0});
}

// Squeeze the brake to buy aiming time. It overrides boost, so it never eats fuel.
export function pace(s, dt, brake, boost, cruise, top) {
  const old = s.speed;
  s.pedal = follow(s.pedal, clamp(brake,0,1), brake ? 10 : 14, dt);
  s.boost = !!boost && s.pedal < .08 && !brake && s.fuel > 0;
  const target = s.boost ? top : cruise - 14*s.pedal;
  s.speed = follow(old, target, s.boost ? 2.2 : 1.2 + 1.3*s.pedal, dt);
  const transfer = clamp((old-s.speed)/Math.max(dt,.001)/31,-.65,1);
  s.pitch = follow(s.pitch, transfer, 8, dt);
  return target;
}

// A heavy car on wet asphalt (KT, 23 Dec: "GTA: weighty"). It takes a beat to lean in, carries its speed across the lanes and
// takes a beat to come back, so a lane change is something you commit to. Substeps keep flicks consistent on low-end phones.
export function steer(s, dt, limit) {
  const count = Math.max(1, Math.ceil(dt*120)), h = dt/count;
  const wet = clamp((s.speed-18)/30,0,1);
  for (let i=0; i<count; i++) {
    const wanted = clamp((s.tx-s.x)*6.2,-12.5,12.5);
    const accel = (wanted-s.vx)*(15-4*wet);
    s.vx += clamp(accel,-74,74)*h;
    s.x = clamp(s.x+s.vx*h, -limit, limit);
    if (s.x*s.vx>0 && Math.abs(s.x)===limit) s.vx=0;
    const slip = clamp((Math.abs(accel)-34)/90,0,1)*(.4+.6*wet);
    s.slip = follow(s.slip, slip, 8, h);
    s.lean = follow(s.lean, clamp(accel/74,-1,1), 9, h);
  }
}

export function startTraffic(t, x, z, speed) {
  Object.assign(t, {on:true, x, lane:x, goal:x, z, v:speed, cruise:speed,
    signal:0, slide:0, stopping:false, decided:false, spin:0, vx:0,
    crashed:false, passed:false, clearance:Infinity});
}

function freeLane(t, lane, cars) {
  return !cars.some(o => o!==t && o.on && !o.crashed && Math.abs(o.z-t.z)<31 &&
    (Math.abs(o.x-lane)<2.5 || o.goal===lane));
}

// A driver may change one lane. Reserve the destination through the signal and merge.
// If the car ahead slows, the queue behind it responds before it is bumper to bumper.
export function advanceDriver(t, dt, cars, allowMerge, random = Math.random) {
  if (!t.decided && t.z>-104) {
    t.decided=true;
    const dest=t.lane+(Math.abs(t.lane)>3 ? -Math.sign(t.lane) : random()<.5 ? -1 : 1)*3;
    if (allowMerge && t.z<-86 && random()<.54 && freeLane(t,dest,cars)) {
      t.goal=dest;
      t.signal=1.05;
    }
  }
  if (t.signal>0) {
    t.signal=Math.max(0,t.signal-dt);
    if (t.z>-57 || !freeLane(t,t.goal,cars)) {
      t.signal=0;
      t.goal=t.lane;
    }
  } else if (t.goal!==t.lane) {
    t.slide=Math.min(1,t.slide+dt/1.3);
    t.x=t.lane+(t.goal-t.lane)*t.slide*t.slide*(3-2*t.slide);
    if (t.slide===1) t.lane=t.goal;
  }
  let target=t.cruise;
  for(const o of cars) {
    const gap=t.z-o.z;
    if (!o.on || o.crashed || gap<=0 || gap>20 || (Math.abs(o.x-t.x)>2.3 && t.goal!==o.goal)) continue;
    target=Math.min(target, o.v+Math.max(-o.v,(gap-12)*.8));
  }
  if (t.signal>0) target*=.84;
  t.stopping=t.v>target+.35;
  t.v=follow(t.v,target,t.stopping ? 4 : 1,dt);
}

// Count only once the rear bumper clears the nose of the other car.
// Two clean passes and a third bank a bonus even if none was a near miss.
export function bankPass(s, t) {
  if(t.crashed || t.passed || t.z<=4.4 || !Number.isFinite(t.clearance)) return;
  t.passed=true;
  const near=t.clearance<3.1;
  s.passes++;
  if (near) s.close++;
  const bank=++s.clean===3;
  if (bank) s.clean=0;
  if (s.act===1) {
    const sec=(near ? 1 : 0)+(bank ? 4 : 0);
    s.eta+=sec;
    return {near, bank, text:sec ? '+'+sec+'s' : ''};
  }
  const pct=(near ? 20 : 0)+(bank ? 35 : 0);
  const gain=Math.round(Math.min(1-s.fuel,pct/100)*100);
  s.fuel=Math.min(1,s.fuel+pct/100);
  if(bank) s.gap=Math.min(1,s.gap+.12);
  return {near,bank,text:[gain ? '+'+gain+'% fuel' : '',bank ? 'Lead up' : ''].filter(Boolean).join(' · ')};
}
