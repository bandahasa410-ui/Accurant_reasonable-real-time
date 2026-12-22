/* ============================================
   ACCURANT STAGE - BIDIK (tombol SERANG & tombol skill)
   Satu cara membidik untuk semua tombol, seperti game MOBA:
   - ketuk                       -> onTap  (bidikan otomatis ke lawan terdekat)
   - tahan lalu geser            -> onAim  (penanda di tanah ikut jari)
   - lepas di arah yang dipilih  -> onFire
   - geser ke tombol BATAL lalu lepas -> batal: MP dan cooldown tidak terpakai
   Tombol BATAL (#aimCancel) hanya muncul selama jari sedang membidik.
   ============================================ */
const DRAG_PX = 14;        // geser sejauh ini = mulai membidik
const FULL_PX = 80;        // geser sejauh ini = jarak penuh (skill area)
const HOLD_MS = 220;       // tahan tanpa geser (SERANG: menembak terus)
const CANCEL_PAD = 16;     // tombol BATAL terasa sedikit lebih besar dari gambarnya

const cancelEl = document.getElementById("aimCancel");
let active = 0;            // jumlah tombol yang sedang membidik

/** true selama pemain membidik dengan menggeser: kamera ditahan supaya arah bidikan tidak bergeser. */
export const isAiming = () => active > 0;

function overCancel(x, y) {
  const r = cancelEl.getBoundingClientRect();
  return Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2)) <= r.width / 2 + CANCEL_PAD;
}
function showCancel() { cancelEl.classList.toggle("on", active > 0); if (!active) cancelEl.classList.remove("hot"); }

/**
 * h: { camYaw(), onTap(), onAim(aim), onFire(aim), onEnd(), onCancel(), onHold?(), onHoldEnd?() }
 * aim: { yaw, dist (0..1), cancel (jari di atas tombol BATAL) }
 */
export function aimButton(el, h) {
  let ptr = null;
  const finish = () => {
    clearTimeout(ptr.timer);
    if (ptr.holding && h.onHoldEnd) h.onHoldEnd();
    if (ptr.aim) { active--; showCancel(); }
    ptr = null; el.classList.remove("down"); h.onEnd();
  };
  el.addEventListener("pointerdown", e => {
    e.preventDefault(); e.stopPropagation();
    if (ptr) return;
    try { el.setPointerCapture(e.pointerId); } catch (_) { }
    const p = ptr = { id: e.pointerId, x0: e.clientX, y0: e.clientY, aim: null, holding: false, timer: 0 };
    el.classList.add("down");
    if (h.onHold) p.timer = setTimeout(() => { if (ptr === p && !p.aim) { p.holding = true; h.onHold(); } }, HOLD_MS);
  });
  el.addEventListener("pointermove", e => {
    if (!ptr || e.pointerId !== ptr.id) return;
    const dx = e.clientX - ptr.x0, dy = e.clientY - ptr.y0, l = Math.hypot(dx, dy);
    if (!ptr.aim) {
      if (l < DRAG_PX) return;
      clearTimeout(ptr.timer);
      if (ptr.holding) { ptr.holding = false; if (h.onHoldEnd) h.onHoldEnd(); }
      active++; showCancel();
    }
    // arah geser di layar -> arah di tanah, menurut kamera
    const cy = h.camYaw(), sx = Math.sin(cy), cz = Math.cos(cy);
    const cancel = overCancel(e.clientX, e.clientY);
    ptr.aim = { yaw: Math.atan2(sx * dy + cz * dx, cz * dy - sx * dx), dist: Math.min(1, l / FULL_PX), cancel };
    cancelEl.classList.toggle("hot", cancel);
    h.onAim(ptr.aim);
  });
  const up = e => {
    if (!ptr || e.pointerId !== ptr.id) return;
    const { aim, holding } = ptr;
    finish();
    if (e.type === "pointercancel") return;
    if (aim && aim.cancel) h.onCancel();
    else if (aim) h.onFire(aim);
    else if (!holding) h.onTap();
  };
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);
}
