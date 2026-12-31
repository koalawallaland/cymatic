// A small, public culture note on the desk's existing bulletin board.
export function mountBulletinNote(board, dialog) {
  if (!board || !dialog || dialog.querySelector('[data-moca-note]')) return;

  const note = document.createElement('a');
  note.dataset.mocaNote = '';
  note.href = 'https://moca.ticketapp.org/portal/product/55/events';
  note.target = '_blank';
  note.rel = 'noopener noreferrer';
  note.innerHTML = '<span class="moca-pin" aria-hidden="true"></span><span class="moca-kicker">FIELD TRIP · MOCA GRAND AVENUE</span><strong>The Dream of Water</strong><span>Cecilia Vicuña · sound, wool &amp; moving image</span><span>Through June 6, 2027</span><span class="moca-ticket">Free timed tickets ↗</span>';
  dialog.prepend(note);

  const marker = document.createElement('span');
  marker.className = 'moca-mini-pin';
  marker.setAttribute('aria-hidden', 'true');
  marker.textContent = 'MOCA ↗';
  board.append(marker);
  board.setAttribute('aria-label', board.getAttribute('aria-label') + ' Includes a MOCA exhibition note with ticket link.');

  const style = document.createElement('style');
  style.textContent = `
    .stage .pins .moca-mini-pin {
      position: absolute; z-index: 21; top: 4%; right: 5%;
      display: block; padding: 2px 4px; border-radius: 1px;
      background: #ffebad; color: #533a44; font: 700 clamp(5px,.75vw,10px)/1.1 Georgia,serif;
      box-shadow: 0 1px 3px #251a3355; transform: rotate(3deg); pointer-events: none;
    }
    [data-moca-note] {
      box-sizing: border-box; position: relative; display: flex; flex-direction: column;
      gap: 4px; width: min(282px,calc(100% - 24px)); margin: 12px auto 14px;
      padding: 18px 16px 12px; background: #fff0bc; color: #513846;
      border: 1px solid #e8c985; box-shadow: 0 3px 9px #170f2466;
      text-decoration: none; text-align: center; font: 14px/1.35 Georgia,serif;
      border-radius: 2px; transform: rotate(-1deg);
    }
    [data-moca-note] strong { font-size: 20px; font-weight: 700; }
    [data-moca-note] .moca-kicker { font: 700 10px/1.3 monospace; letter-spacing: .06em; }
    [data-moca-note] .moca-pin {
      position: absolute; top: -5px; left: calc(50% - 5px); width: 10px; height: 10px;
      border-radius: 50%; background: radial-gradient(circle at 35% 25%,#fff,#ff7ab8 45%,#b5206f);
      box-shadow: 0 2px 3px #49213f66;
    }
    [data-moca-note] .moca-ticket { font-weight: 700; text-decoration: underline; text-underline-offset: 3px; }
    [data-moca-note]:hover { background: #fff6d9; }
    [data-moca-note]:focus-visible { outline: 3px solid #ff93cd; outline-offset: 4px; }
  `;
  document.head.append(style);
}
