// ================================================================ THE SCREEN (docs/areas/hud.md)
// The plain in-between screen while the new one waits for Colin's word: health, gun, sack, map and pause on glass. The old tech frames, POWER, VOLTS and the
// gun's name are off the screen for good; this file shrinks to nothing when the milk bottle and the string of lights arrive.
{ const st = document.createElement('style'), glass = 'background: linear-gradient(160deg, rgba(255,255,255,.26), rgba(255,255,255,.08) 48%, rgba(20,24,60,.24)); box-shadow: inset 0 0 0 1px rgba(255,255,255,.4), 0 2px 7px rgba(8,8,30,.3);';
  st.textContent = '#hudstack > *:not(#hp):not(.scmenu) { display: none !important; }'
    + ' #hudstack > #hp { left: 2% !important; top: 3% !important; width: 74% !important; height: 17% !important; border-radius: 99px; padding: 0 3px; box-sizing: border-box; ' + glass + ' }'
    + ' #hudstack > .scmenu { left: 2% !important; top: 30% !important; width: 30px !important; height: 30px !important; border-radius: 50%; display: flex !important; align-items: center; justify-content: center; ' + glass + ' }'
    + ' #hudstack > .scmenu::after { content: ""; position: absolute; inset: -7px; }'
    + ' #thudmap > img { opacity: 0 !important; } #thudmap > #minimap { clip-path: none !important; border-radius: 12px; box-shadow: 0 0 0 1px rgba(255,255,255,.4), 0 2px 7px rgba(8,8,30,.3); }'
    + ' #thudmap > img[src*="expand_btn"] { opacity: 1 !important; }'
    + ' #cycall, #wpnlabel { display: none !important; }';
  document.head.appendChild(st);
  const m = THUD.els.menu; if (m) { m.classList.add('scmenu'); m.setAttribute('aria-label', 'pause'); m.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15"><path d="M8 5v14M16 5v14" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>'; }
  LIT.on = false; }
// the pink pool of light under him (04 HLGROUND) came with the other game's heroes: gone, his own moon and lamps light the snow
HLUM.ground = 0;
