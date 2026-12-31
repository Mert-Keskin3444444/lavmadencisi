// small helpers for the pose functions; b = bones by name, a = channels of moves.js plus time, breath, look, hurt, rage
export const rot = (o, x, y = 0, z = 0) => o.rotation.set(x, y, z);
export const mov = (o, x, y, z = 0) => { o.position.x += x; o.position.y += y; o.position.z += z; };
// an arm that hangs down at rest: u lifts it over the head, f strikes forward, o spreads it to its side (s = -1 left of the picture, 1 right)
export const arm = (sh, el, s, u, f, o, bend = 0, out = .3) => { sh.rotation.set(-(u * 2.55 + f * 1.3), 0, s * (o * 1.05 + u * out)); el.rotation.set(-(bend + u * .45 + f * .25), 0, -s * u * .25); };
// a wave that runs along a chain of bones: base bend, size and speed grow toward the tip
export const wave = (list, t, amp, freq, lag, bx = 0, bz = 0, axis = 0) => { for (let i = 0; i < list.length; i++) { const k = (i + 1) / list.length, w = Math.sin(t * freq - i * lag) * amp * (.35 + k); if (axis) list[i].rotation.set(bx, 0, bz + w); else list[i].rotation.set(bx + w, 0, bz); } };
