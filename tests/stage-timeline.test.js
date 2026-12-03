// Tests for stage-timeline.js. Run from the repository root: node --test "tests/*.test.js"
const test = require('node:test');
const assert = require('node:assert/strict');
const TL = require('../stage-timeline.js');

const [HERO, S2, S3, S4] = TL.REST;
const near = (a, b, eps) => Math.abs(a - b) <= (eps === undefined ? 1e-9 : eps);
// Scroll position at share m (0 to 1) of the change that follows section k (0: 2-to-3, 1: 3-to-4).
function inSwap(k, m) {
  let edge = TL.HERO_STEP;
  for (let i = 0; i <= k; i++) edge += TL.HOLD[i];
  return edge - TL.SWAP / 2 + TL.SWAP * m;
}
// A scroll position where section 2 rests: just before its change to section 3 begins.
const REST2_Y = inSwap(0, 0) - 0.1;

test('resting points line up with the section progress they are defined by', () => {
  assert.equal(HERO, 0);
  [S2, S3, S4].forEach((r, i) => assert.ok(near(TL.sectionProgress(r), TL.REST_AT[i])));
  assert.equal(TL.heroProgress(S2), 1);
});

test('the hero holds until the short scroll threshold, then section 2 is asked for outright', () => {
  const goal = TL.createScrollGoal();
  assert.equal(goal.at(0, false), HERO);
  assert.equal(goal.at(TL.HERO_STEP - 0.001, false), HERO);
  assert.equal(goal.at(TL.HERO_STEP, false), S2);
});

test('a section rests outside its change zones', () => {
  const goal = TL.createScrollGoal();
  assert.equal(goal.at(REST2_Y, false), S2);
  assert.equal(goal.at(inSwap(0, 0), false), S2);
  assert.equal(goal.at(inSwap(0, 1) + 0.01, false), S3);
  assert.equal(goal.at(inSwap(1, 0), false), S3);
  assert.equal(goal.at(inSwap(1, 1) + 0.01, false), S4);
  assert.equal(goal.at(99, false), S4);
});

test('inside a change zone the goal follows the scroll and never runs backward', () => {
  const goal = TL.createScrollGoal();
  assert.ok(near(goal.at(inSwap(0, 0.5), false), (S2 + S3) / 2));
  assert.ok(near(goal.at(inSwap(1, 0.25), false), S3 + (S4 - S3) * 0.25));
  let last = -1;
  for (let y = 0; y <= 5.5; y += 0.01) {
    const g = goal.at(y, false);
    assert.ok(g >= last, 'goal fell from ' + last + ' to ' + g + ' at scroll ' + y.toFixed(2));
    last = g;
  }
});

test('a scroll that stops part-way finishes to the nearer section', () => {
  assert.equal(TL.createScrollGoal().at(inSwap(0, 0.30), true), S2);
  assert.equal(TL.createScrollGoal().at(inSwap(0, 0.63), true), S3);
  assert.equal(TL.createScrollGoal().at(inSwap(1, 0.49), true), S3);
  assert.equal(TL.createScrollGoal().at(inSwap(1, 0.51), true), S4);   // not 0.50: the exact midpoint depends on rounding
});

test('stopping outside a change zone changes nothing', () => {
  const goal = TL.createScrollGoal();
  assert.equal(goal.at(REST2_Y, true), S2);
  assert.ok(near(goal.at(inSwap(0, 0.5), false), (S2 + S3) / 2));
});

test('after finishing early, a small nudge does not pull the change back into the middle', () => {
  const back = TL.createScrollGoal();
  back.at(inSwap(0, 0.30), true);                      // finished back to section 2
  assert.equal(back.at(inSwap(0, 0.41), false), S2);
  assert.equal(back.at(inSwap(0, 0.60), false), S2);
  const on = back.at(inSwap(0, 0.74), false);          // clearly heading for section 3: released
  assert.ok(on > S2 && on < S3);

  const fwd = TL.createScrollGoal();
  fwd.at(inSwap(0, 0.63), true);                       // finished forward to section 3
  assert.equal(fwd.at(inSwap(0, 0.52), false), S3);
  assert.equal(fwd.at(inSwap(0, 0.40), false), S3);
  const off = fwd.at(inSwap(0, 0.19), false);          // clearly heading back: released
  assert.ok(off > S2 && off < S3);
});

test('the hold ends once the scroll leaves the change zone, and reset() clears it', () => {
  const goal = TL.createScrollGoal();
  goal.at(inSwap(0, 0.30), true);
  goal.at(REST2_Y, false);                                 // out of the zone
  assert.ok(goal.at(inSwap(0, 0.41), false) > S2);     // follows the scroll again

  goal.at(inSwap(0, 0.30), true);
  goal.reset();
  assert.ok(goal.at(inSwap(0, 0.41), false) > S2);
});

test('stepped: the goal is always a resting point, and each change is asked for at the end of a hold', () => {
  const goal = TL.createStepGoal();
  const e1 = TL.HERO_STEP + TL.HOLD[0], e2 = e1 + TL.HOLD[1], pad = TL.STEP_SLACK + 0.01;
  for (let y = 0; y <= 6; y += 0.01) assert.ok(TL.REST.includes(goal.at(y)), 'part-way goal at scroll ' + y.toFixed(2));
  goal.reset();
  assert.equal(goal.at(0), HERO);
  assert.equal(goal.at(TL.HERO_STEP), S2);
  assert.equal(goal.at(e1 - pad), S2);
  assert.equal(goal.at(e1 + pad), S3);
  assert.equal(goal.at(e2 - pad), S3);
  assert.equal(goal.at(e2 + pad), S4);
  assert.equal(goal.at(99), S4);
  assert.equal(goal.at(e2 - pad), S3);
  assert.equal(goal.at(e1 - pad), S2);
  assert.equal(goal.at(0), HERO);
});

test('stepped: a scroll resting on the line between two sections does not flip back and forth', () => {
  const goal = TL.createStepGoal();
  const e1 = TL.HERO_STEP + TL.HOLD[0], nudge = TL.STEP_SLACK / 2;
  goal.at(e1 - 0.3);
  assert.equal(goal.at(e1 + nudge), S2);               // not yet clearly past
  assert.equal(goal.at(e1 + TL.STEP_SLACK + 0.01), S3);
  assert.equal(goal.at(e1 - nudge), S3);               // not yet clearly back
  assert.equal(goal.at(e1 - TL.STEP_SLACK - 0.01), S2);
});

test('section 3 rests between its two changes when they follow the scroll', () => {
  assert.ok(TL.HOLD[1] - TL.SWAP >= 0.25);
});

test('the chase starts gently, never exceeds its top speed, never overshoots, and arrives', () => {
  for (const [from, to] of [[HERO, S2], [S2, S4], [S4, S2], [S3, S3 + 0.01]]) {
    const top = 1.1, dt = 1 / 60, dir = Math.sign(to - from);
    let s = { shown: from, vel: 0, done: false }, frames = 0;
    while (!s.done) {
      const before = s.shown;
      s = TL.chaseStep(s.shown, s.vel, to, dt, top);
      const step = (s.shown - before) * dir;
      assert.ok(step >= 0, 'moved away from the goal');
      assert.ok(step / dt <= top + 1e-9, 'faster than the top speed');
      assert.ok((to - s.shown) * dir >= -1e-9, 'overshot the goal');
      if (frames === 0) assert.ok(Math.abs(s.vel) <= 4 * dt + 1e-9, 'jumped to speed from rest');
      assert.ok(++frames < 60 * 10, 'did not arrive within 10 seconds');
    }
    assert.equal(s.shown, to);
    assert.equal(s.vel, 0);
  }
});

test('the chase tolerates a stalled or zero-length frame', () => {
  const stalled = TL.chaseStep(0, 0, 1, 5, 1.1);       // a 5 second gap counts as 0.05s
  assert.ok(stalled.shown > 0 && stalled.shown <= 1.1 * 0.05 + 1e-9);
  assert.ok(Number.isFinite(TL.chaseStep(0, 0, 1, 0, 1.1).shown));
});

test('an arriving sheet starts above and invisible, and settles on the gap fully visible', () => {
  const gap = 200;
  const start = TL.arrive(0, gap), end = TL.arrive(1, gap);
  assert.equal(start.o, 0);
  assert.ok(start.z > gap);
  assert.equal(TL.arrive(0.6, gap).o, 0);              // still waiting while the frame crosses
  assert.ok(near(end.z, gap));
  assert.equal(end.o, 1);
  let last = Infinity;
  for (let k = 0; k <= 1.0001; k += 0.02) { const z = TL.arrive(k, gap).z; assert.ok(z <= last + 1e-9); last = z; }
});

test('a leaving sheet falls through the shade and the video and is gone by the end of its fall', () => {
  const gap = 200;
  const start = TL.leave(0, gap), end = TL.leave(0.4, gap);
  assert.ok(near(start.z, gap));
  assert.equal(start.o, 1);
  assert.ok(end.z < 0, 'ends below the video');
  assert.equal(end.o, 0);
  assert.deepEqual(TL.leave(1, gap), end);             // nothing more happens after the fall
  let last = Infinity, peakVideo = 0, peakShade = 0;
  for (let k = 0; k <= 0.4001; k += 0.002) {
    const p = TL.leave(k, gap);
    assert.ok(p.z <= last + 1e-9, 'rose while falling');
    if (p.z >= 0) assert.equal(p.o, 1, 'faded before reaching the video');
    last = p.z; peakVideo = Math.max(peakVideo, p.hit); peakShade = Math.max(peakShade, p.hitShade);
  }
  assert.ok(peakVideo > 0.95 && peakShade > 0.95, 'both sheets light up as it passes');
  assert.ok(start.hit < 0.01 && end.hit < 0.01 && start.hitShade < 0.01 && end.hitShade < 0.01);
});

test('at each resting point exactly one top sheet shows, at rest on the gap', () => {
  const gap = 200;
  [S2, S3, S4].forEach((rest, i) => {
    const w = TL.swaps(TL.sectionProgress(rest));
    const r = TL.topSheets(TL.heroProgress(rest), w.t1, w.t2, gap);
    r.tops.forEach((p, j) => {
      if (j === i) { assert.equal(p.o, 1); assert.ok(near(p.z, gap)); }
      else assert.equal(p.o, 0);
    });
    assert.ok(r.hit < 0.01 && r.hitShade < 0.01);
  });
});

test('a change runs in order: fall, then the frame crosses, then the next sheet drops', () => {
  const gap = 200;
  // Section progress at share t of the 2-to-3 change.
  const at = t => { const w = TL.swaps(0.45 + 0.95 * t); return Object.assign(w, TL.topSheets(1, w.t1, w.t2, gap)); };
  assert.equal(at(0).r1, 0);
  assert.equal(at(0.25).r1, 0);                        // frame has not started
  assert.ok(at(0.25).tops[0].z < gap);                 // old sheet already falling
  assert.equal(at(0.4).tops[0].o, 0);                  // old sheet gone
  assert.ok(at(0.4).r1 > 0 && at(0.4).r1 < 1);         // frame crossing, with no top sheet showing
  assert.equal(at(0.5).tops[1].o, 0);
  assert.equal(at(0.75).r1, 1);                        // frame has landed
  assert.ok(at(0.75).tops[1].o > 0 && at(0.75).tops[1].o < 1);   // new sheet on its way down
  assert.equal(at(1).tops[1].o, 1);
  assert.equal(at(1).t2, 0);                           // the next change has not begun
});

test('the hero opens onto section 2 only: its sheet drops late in the hero transition', () => {
  const gap = 200;
  assert.equal(TL.topSheets(0, 0, 0, gap).tops[0].o, 0);
  assert.equal(TL.topSheets(0.7, 0, 0, gap).tops[0].o, 0);
  assert.equal(TL.topSheets(1, 0, 0, gap).tops[0].o, 1);
});
