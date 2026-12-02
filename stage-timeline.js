/* ==========================================================================
   Stage timeline: the arithmetic behind the pinned sequence on the home page
   (hero, then sections 2, 3 and 4). It has no access to the page, so it can be
   tested by itself: `node --test "tests/*.test.js"`. index.html loads this file with a
   plain <script src> and reads it as window.StageTimeline; initStage() there
   does everything that touches the page.

   The timeline is one number, in screen heights. REST holds where the hero and
   sections 2, 3 and 4 sit on it.
   ========================================================================== */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.StageTimeline = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const clamp = v => Math.max(0, Math.min(1, v));
  const lerp = (a, b, m) => a + (b - a) * m;
  const smooth = x => x * x * (3 - 2 * x);

  const LEAD = 1.3;          // length of the hero transition on the timeline
  const UNIT = 1.1;          // timeline length of one unit of section progress
  // Section progress (see sectionProgress) at which sections 2, 3 and 4 rest.
  const REST_AT = [0.3, 1.5, 2.5];
  const REST = [0].concat(REST_AT.map(u => LEAD + UNIT * u));   // hero, section 2, section 3, section 4
  const HERO_STEP = 0.08;    // scroll, in screen heights, before the hero gives way to section 2
  /* Scroll, in screen heights, that sections 2, 3 and 4 each hold for. Section 2 holds longest:
     it has to absorb the scroll that carried the visitor out of the hero, or one flick passes
     it. Section 3 must hold for more than SWAP, or it gets no rest between its two changes.
     Section 4 keeps the stage pinned until its change has played out. */
  const HOLD = [1.5, 1.0, 1.6];
  const SWAP = 0.7;          // scroll, in screen heights, that one change of section is spread over
  /* Section 4's hold when changes are stepped (touch and small screens). Shorter than HOLD[2]:
     a stepped change starts at the end of section 3's hold, not half a SWAP before it, and plays
     in about a second, so less scroll is needed to keep the stage pinned while it lands. */
  const STEP_LAST_HOLD = 0.9;
  const STEP_SLACK = 0.05;   // scroll, in screen heights, a stepped change needs past its edge before it turns back

  // Hero transition, 0 to 1, at a point of the timeline.
  const heroProgress = shown => clamp(shown / LEAD);
  // Section progress at a point of the timeline: REST_AT lists where each section rests on it.
  const sectionProgress = shown => (shown - LEAD) / UNIT;

  /* Progress of the 2-to-3 and 3-to-4 changes (t1, t2), each from the old text leaving to the
     new text arriving. Inside one: the sheet falls over 0 to 0.4, the frame crosses over 0.25
     to 0.75 (r1, r2) and the next sheet drops over 0.6 to 1. */
  function swaps(u) {
    const t1 = clamp((u - 0.45) / 0.95), t2 = clamp((u - 1.6) / 0.8);
    return { t1: t1, t2: t2, r1: smooth(clamp((t1 - 0.25) / 0.5)), r2: smooth(clamp((t2 - 0.25) / 0.5)) };
  }

  /* Where on the timeline a scroll position asks to be. y is the scroll past the top of the
     sequence, in screen heights. The hero holds until HERO_STEP, then section 2 is asked for
     outright. Each later change is centred on the scroll position where one section's hold
     ends and is spread over SWAP screen heights; between changes the section rests.
     Call at(y, true) when the scroll has stopped: a change caught part-way then finishes to
     the nearer section, and holds there until the scroll clearly heads for the other one. */
  function createScrollGoal() {
    let latch = null;
    return {
      reset: function () { latch = null; },
      at: function (y, settle) {
        if (y < HERO_STEP) return REST[0];
        let edge = HERO_STEP;
        for (let k = 0; k < HOLD.length - 1; k++) {
          edge += HOLD[k];
          const m = clamp((y - (edge - SWAP / 2)) / SWAP);
          if (m <= 0 || m >= 1) { if (latch && latch.k === k) latch = null; }
          else if (settle) latch = { k: k, next: m >= 0.5 };
          if (latch && latch.k === k) {
            if (latch.next ? m > 0.35 : m < 0.65) return REST[k + (latch.next ? 2 : 1)];
            latch = null;
          }
          if (m < 1) return lerp(REST[k + 1], REST[k + 2], m);
        }
        return REST[REST.length - 1];
      }
    };
  }

  /* The same question answered in whole steps, for touch and small screens: the goal is always
     a resting point, never part-way, so a change once begun plays to its end whatever the finger
     does. A change is asked for when the scroll passes the position where one section's hold
     ends; STEP_SLACK either side of that keeps a finger resting on the line from flipping it. */
  function createStepGoal() {
    let at = null;             // index into REST of the step last asked for
    return {
      reset: function () { at = null; },
      at: function (y) {
        let n = 0;
        if (y >= HERO_STEP) {
          n = 1;
          let edge = HERO_STEP;
          for (let k = 0; k < HOLD.length - 1; k++) {
            edge += HOLD[k];
            const slack = at === null ? 0 : (at >= k + 2 ? -STEP_SLACK : STEP_SLACK);
            if (y < edge + slack) break;
            n = k + 2;
          }
        }
        at = n;
        return REST[n];
      }
    };
  }

  /* One frame of easing what is on screen (shown, moving at vel) toward goal: quick to follow
     a slow scroll, never faster than top (screen heights a second), with a gentle start from
     rest. dt is in seconds. Returns the new shown and vel, and done once it has arrived. */
  function chaseStep(shown, vel, goal, dt, top) {
    dt = Math.min(0.05, Math.max(0.001, dt));
    const d = goal - shown;
    if (Math.abs(d) < 0.0005) return { shown: goal, vel: 0, done: true };
    const want = Math.max(-top, Math.min(top, d * 6));
    if (Math.abs(want) > Math.abs(vel) && want * vel >= 0) vel += Math.max(-4 * dt, Math.min(4 * dt, want - vel));
    else vel = want;
    return { shown: shown + vel * dt, vel: vel, done: false };
  }

  /* The top sheet. Depths are measured up from the video: video 0, shade half the gap, top
     sheet at rest the whole gap. Each returns the sheet's depth z and opacity o. */
  // Arriving (k from 0 to 1): drops from above and settles.
  function arrive(k, gap) {
    const m = clamp((k - 0.6) / 0.4), e = 1 - Math.pow(1 - m, 3);
    return { z: gap * (1 + 1.8 * (1 - e)), o: clamp(m / 0.55) };
  }
  // Leaving (k from 0 to 1): accelerates down through the shade and the video, fading once below
  // it. hit and hitShade (0 to 1) peak as it passes through the video and the shade.
  function leave(k, gap) {
    const m = clamp(k / 0.4), z = gap * (1 - 2.4 * m * m);
    return {
      z: z, o: z >= 0 ? 1 : clamp(1 + z / (gap * 0.8)),
      hit: Math.exp(-Math.pow(z / (gap * 0.3), 2)),
      hitShade: Math.exp(-Math.pow((z - gap / 2) / (gap * 0.2), 2))
    };
  }
  // The three sections' top sheets at once. t0: hero progress; t1, t2: from swaps().
  function topSheets(t0, t1, t2, gap) {
    const a = t1 > 0 ? leave(t1, gap) : null, b = t2 > 0 ? leave(t2, gap) : null;
    return {
      tops: [a || arrive(clamp((t0 - 0.4) / 0.6), gap), b || arrive(t1, gap), arrive(t2, gap)],
      hit: Math.max(a ? a.hit : 0, b ? b.hit : 0),
      hitShade: Math.max(a ? a.hitShade : 0, b ? b.hitShade : 0)
    };
  }

  return {
    LEAD: LEAD, UNIT: UNIT, REST_AT: REST_AT, REST: REST, HERO_STEP: HERO_STEP, HOLD: HOLD, SWAP: SWAP, STEP_SLACK: STEP_SLACK, STEP_LAST_HOLD: STEP_LAST_HOLD,
    clamp: clamp, lerp: lerp, smooth: smooth,
    heroProgress: heroProgress, sectionProgress: sectionProgress, swaps: swaps,
    createScrollGoal: createScrollGoal, createStepGoal: createStepGoal, chaseStep: chaseStep,
    arrive: arrive, leave: leave, topSheets: topSheets
  };
});
