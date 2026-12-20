/* =========================================================
   동작 애니메이션 — SVG 스틱 피겨 (옆모습, 오른쪽을 봄)
   좌표: x 오른쪽, y 위쪽(바닥 = 0). 몸통 각도 t: 0° = 오른쪽, 90° = 위.
   포즈: h 엉덩이, t 몸통 각도, H [가까운 손,먼 손], F [가까운 발, 먼 발]
         hd 머리 기울기, sp 척추 휨, fa [발 각도 지정]
   ========================================================= */
(function () {
  "use strict";
  const G = 222, W = 260, VH = 230;               // 화면 바닥 y, viewBox
  const L = { T: 50, UA: 27, FA: 27, TH: 40, SH: 40, NECK: 15, HEAD: 9, FOOT: 9 };
  const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
  const dir = a => [Math.cos(rad(a)), Math.sin(rad(a))];
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
  const pair = x => (typeof x[0] === "number" ? [x, [x[0] - 3, x[1]]] : x);

  /* ---------- 포즈 도우미 ---------- */
  const P = (h, t, H, F, o) => Object.assign({ h, t, H: pair(H), F: pair(F) }, o || {});
  // 발(fx,fy)에서 어깨 높이 sy까지 곧은 몸 (플랭크·푸시업류)
  function BF(fx, fy, sy, H, o) {
    const dy = sy - fy, dx = Math.sqrt(Math.max(0, 130 * 130 - dy * dy));
    const a = deg(Math.atan2(dy, dx));
    return P(add([fx, fy], dir(a), 80), a, H, [fx, fy], o);
  }
  // 발에서 각도 a로 곧은 몸
  function BL(fx, fy, a, H, o) { return P(add([fx, fy], dir(a), 80), a, H, [fx, fy], o); }
  const shoulderOf = p => add(p.h, dir(p.t), L.T);
  const STAND = (x = 120, H, o) => P([x, 80], 90, H || [[x + 3, 77], [x - 1, 77]], [[x + 3, 0], [x - 2, 0]], o);
  const SQUAT_BOT = (x = 92, H, o) => P([x, 36], 55, H || [[x + 84, 86], [x + 82, 86]], [[x + 24, 0], [x + 20, 0]], o);

  /* ---------- 동작 정의 ---------- */
  const PUSH_TOP = BF(36, 8, 54, [158, 0]), PUSH_BOT = BF(36, 8, 16, [158, 0]);
  const QUAD = P([90, 40], 15.6, [142, 0], [[52, 4], [49, 4]]);           // 네발 자세
  const SUP = { kb: [-1, -1] };                                             // 누운 자세: 무릎 위로
  const HS = P([44, 104], -94, [[42, 0], [39, 0]], [[26, 183], [23, 182]]); // 벽 물구나무

  const A = {
    /* ---- 밀기 ---- */
    wall_pushup: { props: [{ t: "wall", x: 190 }], frames: [BF(90, 0, 122, [190, 120]), BF(90, 0, 112, [190, 120])] },
    incline_pushup: { props: [{ t: "box", x: 150, w: 90, h: 45 }], frames: [BF(67, 8, 99, [172, 45]), BF(67, 8, 60, [176, 45])] },
    scap_pushup: { frames: [BF(36, 8, 57, [158, 0]), BF(36, 8, 50, [158, 0])], ms: 700 },
    pushup: { frames: [PUSH_TOP, PUSH_BOT] },
    diamond_pushup: { frames: [BF(36, 8, 54, [160, 0]), BF(36, 8, 17, [160, 0])] },
    decline_pushup: { props: [{ t: "box", x: 0, w: 62, h: 45 }], frames: [BF(45, 52, 56, [172, 0]), BF(45, 52, 20, [172, 0])] },
    archer_pushup: { frames: [BF(36, 8, 54, [[158, 0], [205, 0]]), BF(36, 8, 18, [[156, 0], [205, 0]])], ms: 1100 },
    pseudo_planche_pushup: { frames: [BF(36, 8, 52, [134, 0]), BF(36, 8, 20, [134, 0])], ms: 1100 },
    pike_pushup: { frames: [P([110, 72], -43.8, [185, 0], [70, 0]), P([125, 65], -41.7, [185, 0], [70, 0])] },
    elevated_pike_pushup: { props: [{ t: "box", x: 18, w: 58, h: 45 }],
      frames: [P([100, 102], -78, [121, 0], [45, 46]), P([110, 80], -55, [121, 0], [40, 46])] },
    wall_walk: { props: [{ t: "wall", x: 15 }], ms: 1300,
      frames: [BF(26, 8, 54, [148, 0]), P([82, 104], -78, [95, 0], [21, 54]), HS] },
    wall_hspu_negative: { props: [{ t: "wall", x: 15 }, { t: "cushion", x: 46, w: 24 }], ms: 1800,
      frames: [HS, P([66, 74], -100, [[42, 0], [39, 0]], [[36, 150], [33, 150]])] },
    wall_hspu: { props: [{ t: "wall", x: 15 }, { t: "cushion", x: 46, w: 24 }],
      frames: [HS, P([66, 74], -100, [[42, 0], [39, 0]], [[36, 150], [33, 150]])] },
    bench_dip_bent: { props: [{ t: "box", x: 58, w: 54, h: 45 }],
      frames: [P([118, 54], 88, [111, 45], [158, 0]), P([120, 24], 85, [111, 45], [158, 0])] },
    bench_dip_straight: { props: [{ t: "box", x: 58, w: 54, h: 45 }],
      frames: [P([118, 54], 88, [111, 45], [205, 4]), P([120, 24], 85, [111, 45], [205, 4])] },
    counter_dip: { props: [{ t: "rail", x1: 96, x2: 165, y: 95 }],
      frames: [P([111, 100], 80, [122, 95], [92, 45]), P([109, 75], 70, [122, 95], [86, 22])] },

    /* ---- 당기기 ---- */
    towel_door_row: { props: [{ t: "door", x: 210 }, { t: "rope", x: 210, y: 100 }],
      frames: [BL(185, 0, 116, [205, 100]), BL(185, 0, 101, [180, 118], { eb: [1, 1] })], eb: [1, 1] },
    table_row_bent: { props: [{ t: "table", x: 146, w: 100, h: 82 }], kb: [-1, -1],
      frames: [P([104, 20], 9.5, [150, 82], [62, 0]), P([104, 44], 21.4, [150, 82], [62, 0])] },
    table_row_straight: { props: [{ t: "table", x: 146, w: 100, h: 82 }], kb: [-1, -1],
      frames: [BF(20, 2, 28, [150, 82]), BF(20, 2, 64, [150, 82])] },
    elevated_table_row: { props: [{ t: "table", x: 146, w: 100, h: 82 }, { t: "box", x: 0, w: 42, h: 45 }], kb: [-1, -1],
      frames: [BF(25, 50, 28, [152, 82]), BF(25, 50, 66, [152, 82])] },
    archer_table_row: { props: [{ t: "table", x: 146, w: 100, h: 82 }], kb: [-1, -1], ms: 1100,
      frames: [BF(20, 2, 28, [[150, 82], [205, 82]]), BF(20, 2, 62, [[150, 82], [205, 82]])] },
    dead_hang: { props: [{ t: "bar", x: 122, y: 205 }], frames: [P([121, 101], 90, [[122, 205], [119, 205]], [[121, 22], [118, 22]])] },
    scap_pull: { props: [{ t: "bar", x: 122, y: 205 }], ms: 700,
      frames: [P([121, 101], 90, [[122, 205], [119, 205]], [[121, 22], [118, 22]]), P([121, 108], 90, [[122, 205], [119, 205]], [[121, 29], [118, 29]])] },
    negative_pullup: { props: [{ t: "bar", x: 122, y: 205 }, { t: "box", x: 160, w: 44, h: 45 }], ms: 2200,
      frames: [P([119, 136], 92, [[122, 205], [119, 205]], [[103, 66], [100, 66]]), P([121, 101], 90, [[122, 205], [119, 205]], [[105, 26], [102, 26]])] },
    pullup: { props: [{ t: "bar", x: 122, y: 205 }],
      frames: [P([121, 101], 90, [[122, 205], [119, 205]], [[105, 26], [102, 26]]), P([119, 136], 92, [[122, 205], [119, 205]], [[103, 61], [100, 61]])] },
    archer_pullup: { props: [{ t: "rail", x1: 100, x2: 205, y: 205 }], ms: 1100,
      frames: [P([128, 101], 92, [[122, 205], [190, 205]], [[112, 26], [109, 26]]), P([128, 134], 94, [[122, 205], [190, 205]], [[112, 59], [109, 59]])] },

    /* ---- 하체 ---- */
    box_squat: { props: [{ t: "box", x: 40, w: 46, h: 45 }], frames: [STAND(110, [[164, 128], [162, 128]]), SQUAT_BOT(86)] },
    air_squat: { frames: [STAND(110, [[164, 128], [162, 128]]), SQUAT_BOT(92)] },
    split_squat: { frames: [P([112, 76], 90, [[115, 23], [111, 23]], [[150, 0], [70, 4]]), P([110, 42], 88, [[113, -10], [109, -10]], [[150, 0], [70, 4]])] },
    bulgarian_split_squat: { props: [{ t: "box", x: 18, w: 46, h: 45 }],
      frames: [P([118, 76], 86, [[120, 24], [116, 24]], [[152, 0], [46, 49]]), P([112, 40], 78, [[122, -12], [118, -12]], [[152, 0], [46, 49]])], kb: [1, -1] },
    shrimp_squat: { props: [{ t: "cushion", x: 70, w: 30 }], kb: [1, 1],
      frames: [P([120, 80], 90, [[165, 115], [88, 58]], [[122, 0], [86, 56]]), P([105, 40], 62, [[170, 80], [60, 34]], [[124, 0], [58, 32]])] },
    pistol_squat: { ms: 1300,
      frames: [P([120, 80], 90, [[160, 120], [158, 120]], [[124, 0], [192, 44]]), P([108, 22], 62, [[178, 88], [176, 88]], [[126, 0], [188, 28]])] },
    glute_bridge: Object.assign({ frames: [P([130, 8], 0, [[115, 2], [112, 2]], [[100, 0], [97, 0]]), P([128, 40], -37, [[115, 2], [112, 2]], [[100, 0], [97, 0]])] }, SUP),
    single_leg_bridge: Object.assign({ frames: [P([130, 8], 0, [[115, 2], [112, 2]], [[100, 0], [58, 40]]), P([128, 40], -37, [[115, 2], [112, 2]], [[100, 0], [62, 82]])] }, SUP),
    sl_rdl: { frames: [P([120, 80], 90, [[123, 26], [119, 26]], [[122, 0], [116, 0]]), P([112, 76], 8, [[161, 28], [158, 28]], [[124, 0], [34, 84]])], ms: 1300 },
    slider_leg_curl: Object.assign({ props: [{ t: "cushion", x: 30, w: 70 }], frames: [P([123, 22], -15.6, [[115, 2], [112, 2]], [[45, 4], [42, 4]]), P([128, 40], -37, [[115, 2], [112, 2]], [[92, 4], [89, 4]])] }, SUP),
    nordic_negative: { props: [{ t: "cushion", x: 76, w: 30 }, { t: "box", x: 22, w: 34, h: 16 }], ms: 2200, kb: [-1, -1],
      frames: [P([90, 40], 90, [[93, 38], [90, 38]], [[50, 4], [47, 4]]), P([125, 20], 28, [[196, 8], [193, 8]], [[50, 4], [47, 4]])] },
    calf_raise: { props: [{ t: "box", x: 104, w: 44, h: 20 }, { t: "wall", x: 195 }], ms: 700,
      frames: [P([118, 100], 90, [[160, 130], [157, 130]], [[120, 21], [117, 21]], { fa: [-25, -25] }), P([118, 110], 90, [[160, 140], [157, 140]], [[120, 31], [117, 31]], { fa: [-55, -55] })] },
    tibialis_raise: { props: [{ t: "wall", x: 42 }], ms: 700,
      frames: [BL(100, 3, 112, [[60, 80], [57, 80]], { fa: [0, 0] }), BL(100, 3, 112, [[60, 80], [57, 80]], { fa: [35, 35] })] },

    wall_sit: { props: [{ t: "wall", x: 70 }], frames: [P([80, 40], 90, [[100, 104], [98, 104]], [[120, 0], [117, 0]])] },
    split_squat_hold: { frames: [P([110, 42], 88, [[113, -10], [109, -10]], [[150, 0], [70, 4]])] },
    glute_bridge_hold: Object.assign({ frames: [P([128, 40], -37, [[115, 2], [112, 2]], [[100, 0], [97, 0]])] }, SUP),
    superman_hold: { frames: [P([110, 8], 9, [[214, 24], [211, 24]], [[32, 18], [29, 18]], { hd: 4 })] },
    pushup_bottom_hold: { frames: [BF(36, 8, 20, [158, 0])] },
    chin_over_bar_hold: { props: [{ t: "bar", x: 122, y: 205 }], frames: [P([119, 136], 92, [[122, 205], [119, 205]], [[103, 61], [100, 61]])] },
    single_leg_calf_raise: { props: [{ t: "box", x: 104, w: 44, h: 20 }, { t: "wall", x: 195 }], ms: 800,
      frames: [P([118, 100], 90, [[160, 130], [157, 130]], [[120, 21], [88, 52]], { fa: [-25, null] }), P([118, 110], 90, [[160, 140], [157, 140]], [[120, 31], [88, 62]], { fa: [-55, null] })] },
    hip_thrust: Object.assign({ props: [{ t: "box", x: 150, w: 80, h: 40 }], ms: 1000, frames: [
      P([112, 14], 34, [[146, 64], [143, 64]], [[82, 0], [79, 0]]), P([112, 44], -2, [[150, 56], [147, 56]], [[82, 0], [79, 0]])] }, SUP),
    side_lying_abduction: { front: true, ms: 900, frames: [
      P([110, 10], 0, [[118, 30], [196, 10]], [[32, 12], [30, 5]]), P([110, 10], 0, [[118, 30], [196, 10]], [[44, 52], [30, 5]])] },
    reverse_nordic: { props: [{ t: "cushion", x: 76, w: 30 }], ms: 1600, kb: [-1, -1], frames: [
      P([90, 40], 90, [[130, 112], [127, 112]], [[50, 4], [47, 4]]), P([72, 36], 118, [[110, 104], [107, 104]], [[50, 4], [47, 4]])] },
    bird_dog: { ms: 1100, frames: [
      Object.assign({}, QUAD, { H: [[196, 58], [139, 0]], F: [[52, 4], [12, 46]] }),
      Object.assign({}, QUAD, { H: [[142, 0], [194, 58]], F: [[12, 46], [49, 4]] })] },
    copenhagen_plank: { props: [{ t: "box", x: 0, w: 52, h: 40 }], frames: [BF(30, 44, 32, [[178, 2], [150, 60]], { F: [[30, 44], [58, 8]] })] },
    prone_ytw: { ms: 900, frames: [
      P([110, 8], 6, [[212, 26], [209, 26]], [[30, 4], [27, 4]]),
      P([110, 8], 6, [[160, 64], [157, 64]], [[30, 4], [27, 4]]),
      P([110, 8], 6, [[146, 30], [143, 30]], [[30, 4], [27, 4]])] },
    deficit_pushup: { props: [{ t: "box", x: 148, w: 20, h: 10 }], frames: [BF(36, 8, 64, [158, 10]), BF(36, 8, 18, [158, 10])], ms: 1100 },
    bodyweight_triceps_ext: { props: [{ t: "table", x: 162, w: 90, h: 84 }], ms: 1100,
      frames: [BL(0, 6, 25, [167, 84]), BL(25, 6, 22, [167, 84])] },
    lateral_step_up: { front: true, props: [{ t: "box", x: 128, w: 54, h: 35 }], ms: 1100, frames: [
      P([128, 76], 90, [[146, 80], [110, 80]], [[152, 36], [112, 0]]),
      P([152, 114], 90, [[170, 118], [134, 118]], [[154, 36], [140, 48]])] },
    mcgill_curl_up: Object.assign({ ms: 1500, kb: [-1, 1], frames: [
      P([110, 6], 0, [[116, 4], [113, 4]], [[78, 2], [32, 6]]), P([110, 6], 9, [[116, 4], [113, 4]], [[78, 2], [32, 6]])] }),
    rkc_plank: { frames: [BF(30, 8, 30, [[200, 2], [197, 2]])] },
    side_plank_abduction: { front: true, ms: 900, eb: [1, -1], frames: [
      BF(30, 6, 32, [[178, 2], [150, 80]], { F: [[30, 6], [27, 10]] }), BF(30, 6, 32, [[178, 2], [150, 80]], { F: [[30, 6], [44, 52]] })] },
    norwegian_4x4: { ms: 300, frames: [
      P([120, 82], 90, [[98, 100], [150, 108]], [[150, 44], [120, 2]]),
      P([120, 82], 90, [[150, 108], [98, 100]], [[120, 2], [150, 44]])] },
    /* ---- 코어 ---- */
    dead_bug: Object.assign({ ms: 1200, frames: [
      P([110, 6], 0, [[162, 60], [214, 14]], [[74, 44], [32, 12]]),
      P([110, 6], 0, [[214, 14], [162, 60]], [[32, 12], [74, 44]])] }, SUP),
    plank: { frames: [BF(36, 8, 30, [[190, 2], [187, 2]])] },
    side_plank: { frames: [BF(30, 4, 32, [[178, 2], [165, 104]])], eb: [1, -1] },
    hollow_hold: Object.assign({ frames: [P([118, 6], 14, [[222, 34], [219, 34]], [[40, 26], [37, 26]])] }, SUP),
    lying_leg_raise: Object.assign({ frames: [P([120, 6], 0, [[112, 2], [109, 2]], [[42, 12], [39, 12]]), P([120, 6], 0, [[112, 2], [109, 2]], [[124, 86], [121, 86]])] }, SUP),
    tuck_l_sit: { props: [{ t: "box", x: 112, w: 24, h: 14 }], frames: [P([120, 22], 88, [124, 14], [[152, 24], [149, 24]])] },
    l_sit: { props: [{ t: "box", x: 112, w: 24, h: 14 }], frames: [P([120, 22], 88, [124, 14], [[200, 26], [197, 26]])] },

    /* ---- 스킬 ---- */
    frog_stand: { props: [{ t: "cushion", x: 168, w: 28 }], ms: 1200, frames: [
      P([104, 44], -18, [[150, 0], [147, 0]], [[118, 0], [115, 0]]),
      P([115, 60], -26, [[150, 0], [147, 0]], [[104, 36], [101, 36]])] },
    wall_handstand: { props: [{ t: "wall", x: 15 }], frames: [HS] },
    handstand_kickup: { ms: 1100, frames: [
      P([100, 72], 92, [[102, 182], [99, 182]], [[128, 0], [66, 2]]),
      P([158, 100], -80, [[170, 0], [167, 0]], [[138, 12], [108, 168]]),
      P([170, 104], -90, [[170, 0], [167, 0]], [[172, 184], [168, 184]])] },
    planche_lean: { ms: 1300, frames: [BF(36, 8, 54, [146, 0]), BF(44, 8, 50, [146, 0])] },

    /* ---- 심폐 ---- */
    jumping_jack: { front: true, ms: 380, frames: [
      P([130, 80], 90, [[142, 80], [118, 80]], [[134, 0], [126, 0]]),
      P([130, 88], 90, [[170, 182], [90, 182]], [[160, 6], [100, 6]])] },
    high_knees: { ms: 330, frames: [
      P([120, 82], 90, [[98, 100], [150, 108]], [[150, 44], [120, 2]]),
      P([120, 82], 90, [[150, 108], [98, 100]], [[120, 2], [150, 44]])] },
    mountain_climber: { ms: 380, frames: [
      BF(36, 8, 54, [158, 0], { F: [[112, 22], [33, 8]] }),
      BF(36, 8, 54, [158, 0], { F: [[36, 8], [110, 22]] })] },
    shadow_boxing: { ms: 380, frames: [
      P([118, 80], 88, [[192, 128], [146, 136]], [[140, 0], [98, 0]]),
      P([118, 80], 86, [[148, 136], [192, 128]], [[140, 0], [98, 0]])] },
    step_up: { props: [{ t: "box", x: 132, w: 62, h: 35 }], ms: 800, frames: [
      P([108, 80], 90, [[110, 26], [106, 26]], [[152, 36], [104, 0]]),
      P([152, 114], 90, [[154, 60], [150, 60]], [[154, 36], [150, 36]])] },
    squat_jump: { ms: 420, frames: [SQUAT_BOT(92, [[60, 52], [57, 52]]), P([118, 112], 92, [[126, 222], [123, 222]], [[120, 30], [116, 30]])] },
    skater_hop: { front: true, ms: 520, frames: [
      P([92, 72], 98, [[60, 80], [40, 110]], [[88, 0], [112, 24]]),
      P([168, 72], 82, [[220, 110], [200, 80]], [[148, 24], [172, 0]])] },
    burpee: { ms: 520, frames: [
      STAND(118),
      P([110, 36], 25, [[158, 0], [155, 0]], [[124, 0], [121, 0]]),
      PUSH_TOP,
      P([110, 36], 25, [[158, 0], [155, 0]], [[124, 0], [121, 0]]),
      P([118, 104], 92, [[122, 214], [119, 214]], [[120, 24], [116, 24]])] },
    jump_rope_air: { ms: 260, frames: [
      P([120, 80], 90, [[142, 82], [140, 82]], [[122, 0], [118, 0]]),
      P([120, 88], 90, [[144, 90], [142, 90]], [[122, 8], [118, 8]])] },

    /* ---- 가동성 ---- */
    joint_circles: { ms: 450, frames: [
      STAND(120, [[174, 130], [172, 130]]), STAND(120, [[122, 184], [120, 184]]),
      STAND(120, [[66, 130], [64, 130]]), STAND(120, [[123, 76], [119, 76]])] },
    wrist_prep: { ms: 900, frames: [QUAD, P([102, 40], 15.6, [142, 0], [[52, 4], [49, 4]])] },
    cat_cow: { ms: 1300, frames: [
      Object.assign({}, QUAD, { sp: -9, hd: 30 }),
      Object.assign({}, QUAD, { sp: 12, hd: -40 })] },
    worlds_greatest: { ms: 1100, frames: [
      P([105, 36], 20, [[132, 0], [129, 0]], [[150, 0], [40, 6]]),
      P([105, 36], 20, [[132, 0], [150, 112]], [[150, 0], [40, 6]]),
      P([84, 50], -10, [[150, 2], [147, 2]], [[152, 0], [40, 6]])] },
    deep_squat_hold: { frames: [P([100, 22], 68, [[134, 78], [131, 78]], [[120, 0], [117, 0]])] },
    hip_9090: { ms: 1400, kb: [-1, 1], frames: [
      P([110, 6], 92, [[106, 30], [104, 30]], [[150, 4], [72, 4]]),
      P([110, 6], 48, [[172, 30], [170, 30]], [[150, 4], [72, 4]])] },
    couch_stretch: { props: [{ t: "wall", x: 42 }, { t: "cushion", x: 64, w: 26 }], kb: [1, 1], ms: 1600, frames: [
      P([108, 42], 92, [[148, 46], [146, 46]], [[150, 0], [46, 46]]),
      P([112, 40], 98, [[150, 50], [148, 50]], [[150, 0], [46, 46]])] },
    pigeon: { ms: 1600, kb: [1, 1], frames: [
      P([95, 14], 86, [[118, 2], [115, 2]], [[110, 3], [18, 4]]),
      P([95, 14], 18, [[170, 2], [167, 2]], [[110, 3], [18, 4]])] },
    pike_fold: { ms: 1600, frames: [
      P([90, 8], 88, [[118, 20], [115, 20]], [[170, 6], [167, 6]]),
      P([90, 8], 22, [[176, 10], [173, 10]], [[170, 6], [167, 6]])] },
    pancake: { front: true, ms: 1600, frames: [
      P([130, 8], 90, [[150, 10], [110, 10]], [[208, 6], [52, 6]]),
      P([130, 8], 90, [[200, 10], [60, 10]], [[208, 6], [52, 6]], { lean: 26 })] },
    open_book: Object.assign({ ms: 1300, frames: [
      P([90, 10], 0, [[195, 18], [192, 14]], [[62, 30], [60, 26]]),
      P([90, 10], 0, [[142, 70], [192, 14]], [[62, 30], [60, 26]]),
      P([90, 10], 0, [[96, 24], [192, 14]], [[62, 30], [60, 26]])] }, SUP),
    towel_dislocate: { ms: 900, frames: [
      STAND(120, [[168, 82], [166, 82]]), STAND(120, [[126, 184], [123, 184]]), STAND(120, [[72, 86], [70, 86]])] },
    wall_slide: { props: [{ t: "wall", x: 100 }], ms: 1100, frames: [
      P([110, 80], 90, [[108, 142], [105, 142]], [[124, 0], [120, 0]], { eb: [-1, -1] }),
      P([110, 80], 90, [[108, 182], [105, 182]], [[124, 0], [120, 0]])], eb: [1, 1] },
    doorway_chest: { props: [{ t: "door", x: 140, open: true }], ms: 1500, frames: [
      P([122, 80], 90, [[140, 160], [118, 77]], [[132, 0], [118, 0]]),
      P([130, 80], 84, [[140, 160], [128, 77]], [[146, 0], [118, 0]])], eb: [1, 1] },
    lat_stretch: { frames: [P([70, 40], -8, [[176, 4], [173, 4]], [[40, 6], [37, 6]])] },
    sphinx: { ms: 1600, eb: [1, 1], frames: [
      P([110, 6], 20, [[176, 2], [173, 2]], [[30, 4], [27, 4]]),
      P([110, 6], 46, [[150, 0], [147, 0]], [[30, 4], [27, 4]])] },
    knee_to_wall: { props: [{ t: "wall", x: 196 }, { t: "cushion", x: 80, w: 24 }], ms: 900, kb: [1, 1], frames: [
      P([112, 44], 90, [[150, 60], [148, 60]], [[168, 0], [58, 4]]),
      P([124, 44], 88, [[160, 60], [158, 60]], [[168, 0], [58, 4]])] },
    calf_stretch: { props: [{ t: "wall", x: 204 }], ms: 1600, frames: [
      P([120, 76], 58, [[204, 128], [201, 128]], [[152, 0], [58, 0]]),
      P([124, 74], 54, [[204, 128], [201, 128]], [[154, 0], [58, 0]])] },
    childs_pose: { frames: [P([70, 40], -14, [[172, 4], [169, 4]], [[40, 6], [37, 6]], { hd: -20 })] },
    neck_stretch: { front: true, props: [{ t: "box", x: 100, w: 60, h: 45 }], ms: 1500, frames: [
      P([130, 50], 90, [[150, 50], [110, 50]], [[150, 0], [110, 0]]),
      P([130, 50], 90, [[150, 50], [118, 124]], [[150, 0], [110, 0]], { hd: 28 })] },
    hamstring_floss: Object.assign({ ms: 800, frames: [
      P([110, 6], 0, [[118, 62], [115, 62]], [[118, 86], [32, 4]], { fa: [-10, null] }),
      P([110, 6], 0, [[118, 62], [115, 62]], [[118, 86], [32, 4]], { fa: [-60, null] })] }, SUP)
  };
  // 다른 이름으로 같은 동작 재사용
  A.counter_dip.kb = [1, 1];

  /* ---------- 렌더링 ---------- */
  function ik(a, b, l1, l2, s) {
    let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 0.001;
    const ux = dx / d, uy = dy / d;
    d = Math.min(Math.max(d, Math.abs(l1 - l2) + 0.5), l1 + l2 - 0.01);
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const j = [a[0] + ux * x - uy * hh * s, a[1] + uy * x + ux * hh * s];
    return [j, [a[0] + ux * d, a[1] + uy * d]];
  }
  const S = p => (p[0]).toFixed(1) + " " + (G - p[1]).toFixed(1);
  const lerp = (a, b, k) => a + (b - a) * k;
  const lp = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
  function mix(a, b, k) {
    const fa = [0, 1].map(i => {
      const x = a.fa && a.fa[i], y = b.fa && b.fa[i];
      return x == null && y == null ? null : lerp(x == null ? y : x, y == null ? x : y, k);
    });
    return {
      h: lp(a.h, b.h, k), t: lerp(a.t, b.t, k), H: [lp(a.H[0], b.H[0], k), lp(a.H[1], b.H[1], k)],
      F: [lp(a.F[0], b.F[0], k), lp(a.F[1], b.F[1], k)], hd: lerp(a.hd || 0, b.hd || 0, k), sp: lerp(a.sp || 0, b.sp || 0, k),
      lean: lerp(a.lean || 0, b.lean || 0, k), fa
    };
  }
  function geom(spec, p) {
    const eb = spec.eb || [-1, -1], kb = spec.kb || [1, 1];
    const tl = L.T * (1 - (p.lean || 0) / 60);                 // 앞으로 숙임(정면 뷰) → 몸통 짧게
    const sh = add(p.h, dir(p.t), tl);
    const nrm = [-Math.sin(rad(p.t)), Math.cos(rad(p.t))];
    const ctrl = add(lp(p.h, sh, 0.5), nrm, p.sp || 0);
    const head = add(sh, dir(p.t + (p.hd || 0)), L.NECK);
    const arms = [0, 1].map(i => { const [e, w] = ik(sh, p.H[i], L.UA, L.FA, eb[i]); return [sh, e, w]; });
    const legs = [0, 1].map(i => {
      const [k, an] = ik(p.h, p.F[i], L.TH, L.SH, kb[i]);
      const sd = Math.atan2(an[1] - k[1], an[0] - k[0]);
      const fa = p.fa && p.fa[i] != null ? rad(p.fa[i]) : sd + Math.PI / 2 * (spec.front ? 0 : 1);
      const toe = spec.front ? [an[0] + (i ? -6 : 6), an[1]] : add(an, [Math.cos(fa), Math.sin(fa)], L.FOOT);
      return [p.h, k, an, toe];
    });
    return { sh, ctrl, head, arms, legs };
  }
  function propSvg(pr) {
    switch (pr.t) {
      case "box": return `<rect class="pr" x="${pr.x}" y="${G - pr.h}" width="${pr.w}" height="${pr.h}" rx="3"/>`;
      case "wall": { const x = pr.x < 130 ? pr.x - 9 : pr.x; return `<rect class="pr" x="${x}" y="0" width="9" height="${G}"/>`; }
      case "bar": return `<line class="prl" x1="${pr.x - 26}" y1="${G - pr.y}" x2="${pr.x + 26}" y2="${G - pr.y}"/><circle class="prd" cx="${pr.x}" cy="${G - pr.y}" r="3.5"/>`;
      case "rail": return `<line class="prl" x1="${pr.x1}" y1="${G - pr.y}" x2="${pr.x2}" y2="${G - pr.y}"/>`;
      case "table": return `<rect class="pr" x="${pr.x}" y="${G - pr.h - 6}" width="${pr.w}" height="6" rx="2"/><rect class="pr" x="${pr.x + pr.w - 8}" y="${G - pr.h}" width="6" height="${pr.h}"/>`;
      case "door": return pr.open ? `<rect class="pr" x="${pr.x}" y="${G - 200}" width="6" height="200"/>`
        : `<rect class="pr" x="${pr.x}" y="${G - 200}" width="34" height="200" rx="2"/><circle class="prd" cx="${pr.x + 4}" cy="${G - pr.y || G - 100}" r="3"/>`;
      case "cushion": return `<rect class="pr" x="${pr.x}" y="${G - 5}" width="${pr.w}" height="5" rx="2.5"/>`;
      default: return "";
    }
  }
  const NS = "http://www.w3.org/2000/svg";
  function build(el, id) {
    const spec = A[id];
    el.innerHTML = `<svg class="fig" viewBox="0 0 ${W} ${VH}" role="img" aria-label="동작 그림">
      <line class="gr" x1="0" y1="${G}" x2="${W}" y2="${G}"/>
      ${(spec.props || []).map(propSvg).join("")}
      <line class="rope" style="display:none"/>
      <g class="${spec.front ? "near" : "far"}"><path class="lg1"/><path class="ar1"/></g>
      <g class="near"><path class="tor"/><circle class="hd" r="${L.HEAD}"/><path class="lg0"/><path class="ar0"/></g>
    </svg>`;
    const svg = el.firstElementChild, q = c => svg.querySelector("." + c);
    const rope = (spec.props || []).find(p => p.t === "rope");
    const parts = { tor: q("tor"), hd: q("hd"), lg: [q("lg0"), q("lg1")], ar: [q("ar0"), q("ar1")], rope: rope ? q("rope") : null };
    if (rope) parts.rope.style.display = "";
    return { el, svg, spec, parts, rope };
  }
  function draw(st, p) {
    const g = geom(st.spec, p), P = st.parts;
    P.tor.setAttribute("d", `M${S(p.h)} Q${S(g.ctrl)} ${S(g.sh)}`);
    P.hd.setAttribute("cx", g.head[0].toFixed(1)); P.hd.setAttribute("cy", (G - g.head[1]).toFixed(1));
    for (let i = 0; i < 2; i++) {
      const a = g.arms[i], l = g.legs[i];
      P.ar[i].setAttribute("d", `M${S(a[0])} L${S(a[1])} L${S(a[2])}`);
      P.lg[i].setAttribute("d", `M${S(l[0])} L${S(l[1])} L${S(l[2])} L${S(l[3])}`);
    }
    if (P.rope) {
      const w = g.arms[0][2];
      P.rope.setAttribute("x1", st.rope.x); P.rope.setAttribute("y1", G - st.rope.y);
      P.rope.setAttribute("x2", w[0].toFixed(1)); P.rope.setAttribute("y2", (G - w[1]).toFixed(1));
    }
  }
  const ease = k => 0.5 - 0.5 * Math.cos(Math.PI * k);
  function poseAt(spec, ms) {
    const fr = spec.frames;
    if (fr.length === 1) return fr[0];
    const seg = spec.ms || 900, hold = Math.min(350, seg * 0.4), per = seg + hold;
    const cyc = per * fr.length, tt = ((ms % cyc) + cyc) % cyc, i = Math.min(fr.length - 1, Math.floor(tt / per)), r = tt - i * per;
    const k = r < hold ? 0 : ease((r - hold) / seg);
    return mix(fr[i], fr[(i + 1) % fr.length], k);
  }

  /* ---------- 재생 관리 ---------- */
  const live = new Set();
  const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const io = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => {
    const st = e.target.__anim; if (st) st.vis = e.isIntersecting;
  })) : null;
  let running = false, t0 = performance.now();
  function loop(now) {
    running = live.size > 0;
    live.forEach(st => {
      if (!st.el.isConnected) { live.delete(st); if (io) io.unobserve(st.el); return; }
      if (st.vis === false || st.spec.frames.length === 1) return;
      draw(st, poseAt(st.spec, now - t0 + st.off));
    });
    if (running) requestAnimationFrame(loop);
  }
  function mount(el, id, opt) {
    if (!A[id]) return false;
    const st = build(el, id); el.__anim = st; st.off = (opt && opt.offset) || 0;
    const f = st.spec.frames;
    draw(st, f.length > 1 && reduce ? f[1] : f[0]);
    if (opt && opt.frame != null) { draw(st, f[opt.frame % f.length]); return true; }
    if (reduce || f.length === 1) return true;
    live.add(st); if (io) io.observe(el);
    if (!running) { running = true; requestAnimationFrame(loop); }
    return true;
  }
  window.Anim = { mount, has: id => !!A[id], frames: id => (A[id] ? A[id].frames.length : 0), ids: () => Object.keys(A) };
})();
