// Standard browser gamepads. Sample once per frame; keep keyboard and touch independent.
export function stick(axes, offset, dead = .18) {
  const x = Number(axes?.[offset]) || 0, y = Number(axes?.[offset + 1]) || 0;
  const radius = Math.hypot(x, y);
  if (radius <= dead) return [0, 0];
  const scale = Math.min(1, (radius - dead) / (1 - dead)) / radius;
  return [x * scale, y * scale];
}

export function createPadReader(getPads = () => navigator.getGamepads?.() ?? []) {
  let index = -1, previous = [];
  return () => {
    let pads;
    try { pads = getPads(); } catch { pads = []; }
    const pad = Array.from(pads ?? []).find(p => p?.connected && p.index === index && p.mapping === 'standard')
      ?? Array.from(pads ?? []).find(p => p?.connected && p.mapping === 'standard');
    if (!pad) { index = -1; previous = []; return null; }
    if (pad.index !== index) { index = pad.index; previous = []; }
    const pressed = pad.buttons.map(b => b.pressed);
    const edge = pressed.map((down, i) => down && !previous[i]);
    previous = pressed;
    const [side, y] = stick(pad.axes, 0), [lookX, lookY] = stick(pad.axes, 2);
    return {side, forward:y ? -y : 0, lookX, lookY, pressed, edge,
      used: pressed.some(Boolean) || Math.hypot(side,y,lookX,lookY) > 0};
  };
}

export function navigatePadMenu(scope, edge) {
  const nodes = Array.from(scope.querySelectorAll('button:not(:disabled), select:not(:disabled), summary, a[href], input:is([type=checkbox],[type=range]):not(:disabled)'))
    .filter(el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && !el.closest('[hidden],[inert]'));
  if (!nodes.length) return;
  let el = document.activeElement, i = nodes.indexOf(el);
  if (el?.type === 'range' && (edge[14] || edge[15])) {
    if(edge[15])el.stepUp();else el.stepDown();
    el.dispatchEvent(new Event('input',{bubbles:true}));
    el.dispatchEvent(new Event('change',{bubbles:true}));return;
  }
  if (el?.tagName === 'SELECT' && (edge[14] || edge[15])) {
    el.selectedIndex = Math.max(0, Math.min(el.options.length - 1, el.selectedIndex + (edge[15] ? 1 : -1)));
    el.dispatchEvent(new Event('change', {bubbles:true})); return;
  }
  if (edge[12] || edge[13] || edge[14] || edge[15]) {
    const back = edge[12] || edge[14];
    el = nodes[i < 0 ? (back ? nodes.length - 1 : 0) : (i + (back ? -1 : 1) + nodes.length) % nodes.length];
    el.focus({preventScroll:true});
    el.scrollIntoView({block:'nearest'});
  } else if (edge[0]) {
    if (i < 0) nodes[0].focus();
    else if (el.tagName !== 'SELECT') el.click();
  }
}
