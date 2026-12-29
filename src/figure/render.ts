// Turning a pose into SVG path data: the figure, props, face, and outfits.

import {
  standingHipHeight,
  cameraElevation,
  clamp01,
  smoothStep,
  vec,
  plus,
  minus,
  times,
  dot,
  length,
  mixVec,
  rotateX,
  rotateY,
  rotateZ
} from "./core";
import type { Pose, Vec } from "./core";

// ---------------------------------------------------------------------------
// Drawing

// Two-bone IK in 3D: the middle joint bends towards `hint`.
export function solveJoint(start: Vec, end: Vec, upper: number, lower: number, hint: Vec): Vec {
  const span = minus(end, start);
  const spanLength = length(span) || 1;
  const along = span.x === 0 && span.y === 0 && span.z === 0 ? vec(0, -1, 0) : times(span, 1 / spanLength);
  const reach = Math.min(spanLength, upper + lower - 0.5);
  const alongDistance = (upper * upper - lower * lower + reach * reach) / (2 * reach);
  const across = Math.sqrt(Math.max(0, upper * upper - alongDistance * alongDistance));
  const bend = minus(hint, times(along, dot(hint, along)));
  const bendLength = length(bend) || 1;
  return plus(plus(start, times(along, alongDistance)), times(bend, across / bendLength));
}

// Arm direction in the body frame: frontal-plane angle, then swung forwards around the shoulder axis.
export function armDirection(angle: number, swing: number, side: -1 | 1) {
  return rotateX(vec(side * Math.sin(angle), -Math.cos(angle), 0), swing);
}

/**
 * Builds the figure's outline in screen units (feet on y = 0, up is negative).
 * `headphones` runs from 0 (around the neck) to 1 (on the ears); `reachForCups` pulls
 * both hands onto the ear cups while they are being moved.
 */
export function getStickDrawing(pose: Pose, headphones: number, reachForCups: number) {
  const rollPivot = vec(0, 62, 0);
  const project = (point: Vec, withRoll = true) => {
    const tipped = withRoll && pose.tilt ? rotateX(point, -pose.tilt) : point;
    const rolled = withRoll && pose.bodyRoll ? plus(rotateZ(minus(tipped, rollPivot), pose.bodyRoll), rollPivot) : tipped;
    const turned = rotateY(rolled, pose.yaw);
    return {
      x: turned.x,
      y: -turned.y * Math.cos(cameraElevation) + turned.z * Math.sin(cameraElevation)
    };
  };
  const format = (point: Vec) => {
    const projected = project(point);
    return `${projected.x.toFixed(1)} ${projected.y.toFixed(1)}`;
  };
  const line = (points: Vec[]) => `M${points.map(format).join(" L")}`;

  const hip = vec(pose.hipX, standingHipHeight - pose.hipDrop + pose.airY, 0);
  const spine = rotateX(rotateZ(vec(0, 38, 0), -pose.lean), -pose.pitch);
  const neck = plus(hip, spine);
  const headTurn = (point: Vec) =>
    rotateX(rotateZ(rotateY(point, pose.headYaw), -(pose.lean * 1.5 + pose.headTilt)), -(pose.pitch + pose.headNod * 0.25));
  const head = plus(neck, headTurn(vec(0, 16 - pose.headNod * 3, 0)));
  const shoulder = plus(neck, vec(0, -3, 0));

  const worn = smoothStep(headphones);
  const cup = (side: -1 | 1) =>
    mixVec(plus(neck, vec(side * 8, -6, 2)), plus(head, headTurn(vec(side * 12, -1, 0))), worn);
  const leftCup = cup(-1);
  const rightCup = cup(1);
  const bandTop = mixVec(plus(neck, vec(0, 4, -2)), plus(head, headTurn(vec(0, 28, 0))), worn);
  const cupAxis = mixVec(vec(0, 1, 0), headTurn(vec(0, 1, 0)), worn);
  const cupStroke = (center: Vec) => line([plus(center, times(cupAxis, 3.5)), minus(center, times(cupAxis, 3.5))]);

  const guitar = pose.guitarShow > 0.3 ? getGuitar(pose, hip) : null;
  const ballIsLoose = pose.ballFrame >= 0.5;
  // The ball in the body frame, for the hands to hold it.
  const ballInBody = ballIsLoose
    ? rotateY(vec(pose.ballX - pose.shiftX, pose.ballY, pose.ballZ), -pose.yaw)
    : vec(pose.ballX, pose.ballY, pose.ballZ);

  function arm(side: -1 | 1, angle: number, bend: number, swing: number, foreSwing: number, onCup: number, cupAt: Vec) {
    const elbow = plus(shoulder, times(armDirection(angle, swing, side), 21));
    const hand = plus(elbow, times(armDirection(angle + bend, swing + foreSwing, side), 19));
    const grip = Math.max(onCup * worn, reachForCups);
    let arm = { elbow, hand };
    if (grip > 0) {
      const target = plus(cupAt, vec(side * 2.5, 0, 0));
      const reachedElbow = solveJoint(shoulder, target, 21, 19, vec(side, -0.4, 0.3));
      arm = { elbow: mixVec(elbow, reachedElbow, grip), hand: mixVec(hand, target, grip) };
    }

    // Holding on to something in the world (monkey bars).
    const hold = side === -1 ? pose.leftGrip : pose.rightGrip;
    if (hold > 0) {
      const target = side === -1
        ? vec(pose.leftGripX, pose.leftGripY, pose.leftGripZ)
        : vec(pose.rightGripX, pose.rightGripY, pose.rightGripZ);
      const reachedElbow = solveJoint(shoulder, target, 21, 19, vec(side * 0.6, -0.3, -0.5));
      arm = { elbow: mixVec(arm.elbow, reachedElbow, hold), hand: mixVec(arm.hand, target, hold) };
    }

    // Holding a ball: both hands either side of it, or just the throwing hand on a football.
    const onBall = pose.ballShow >= 0.5 ? (side === -1 ? pose.leftOnBall : pose.rightOnBall) : 0;
    if (onBall > 0) {
      const target = plus(ballInBody, vec(side * (Math.round(pose.ballKind) === 2 ? 1.5 : 5), 0, 0));
      const reachedElbow = solveJoint(shoulder, target, 21, 19, vec(side * 0.6, -0.6, 0.2));
      arm = { elbow: mixVec(arm.elbow, reachedElbow, onBall), hand: mixVec(arm.hand, target, onBall) };
    }

    // Playing guitar: fretting hand on the neck, strumming hand over the strings.
    if (guitar) {
      const play = side === -1 ? guitar.show : guitar.show * pose.strumHold;
      if (play > 0) {
        const target = side === -1 ? guitar.fretHand : guitar.strumHand;
        const hint = side === -1 ? vec(-0.5, -0.8, 0.3) : vec(0.7, -0.5, -0.3);
        const reachedElbow = solveJoint(shoulder, target, 21, 19, hint);
        arm = { elbow: mixVec(arm.elbow, reachedElbow, play), hand: mixVec(arm.hand, target, play) };
      }
    }
    return arm;
  }

  const left = arm(-1, pose.leftArm, pose.leftElbow, pose.leftSwing, pose.leftForeSwing, pose.leftHandOnCup, leftCup);
  const right = arm(1, pose.rightArm, pose.rightElbow, pose.rightSwing, pose.rightForeSwing, pose.rightHandOnCup, rightCup);

  const leftHip = plus(hip, vec(-3, 0, 0));
  const rightHip = plus(hip, vec(3, 0, 0));
  // Feet on the board sit on the deck's surface, following its height and tilt.
  const onDeck = (x: number, z: number) => placeOnBoard(pose, vec(x - pose.boardX, 1, z * 0.4));
  const freeLeft = vec(pose.leftFootX, pose.leftFootLift + pose.airY, pose.leftFootZ);
  const freeRight = vec(pose.rightFootX, pose.rightFootLift + pose.airY, pose.rightFootZ);
  const leftFoot = pose.leftFootOnBoard > 0
    ? mixVec(freeLeft, onDeck(pose.leftFootX, pose.leftFootZ), pose.leftFootOnBoard)
    : freeLeft;
  const rightFoot = pose.rightFootOnBoard > 0
    ? mixVec(freeRight, onDeck(pose.rightFootX, pose.rightFootZ), pose.rightFootOnBoard)
    : freeRight;
  // Knees bend forwards, splaying a little outwards so they still read from the front.
  const leftKnee = solveJoint(leftHip, leftFoot, 26, 26, vec(-0.45, 0, 0.9));
  const rightKnee = solveJoint(rightHip, rightFoot, 26, 26, vec(0.45, 0, 0.9));
  const toe = (foot: Vec) => plus(foot, vec(0, 0, 5));

  const headCenter = project(head);
  const radius = 11;
  const thin = [
    line([toe(leftFoot), leftFoot, leftKnee, leftHip, rightHip, rightKnee, rightFoot, toe(rightFoot)]),
    line([hip, neck]),
    line([left.hand, left.elbow, shoulder, right.elbow, right.hand]),
    `M${(headCenter.x + radius).toFixed(1)} ${headCenter.y.toFixed(1)} ` +
      `a${radius} ${radius} 0 1 0 ${-radius * 2} 0 a${radius} ${radius} 0 1 0 ${radius * 2} 0`,
    `M${format(leftCup)} Q${format(bandTop)} ${format(rightCup)}`
  ];

  const thick = [cupStroke(leftCup), cupStroke(rightCup)];
  if (guitar) thin.push(...guitar.outlines.map((outline) => line(outline)));

  // Activity props: rope through his hands, the ball, a hoop.
  const projectWorld = (point: Vec) => ({
    x: point.x - pose.shiftX,
    y: -point.y * Math.cos(cameraElevation) + point.z * Math.sin(cameraElevation)
  });
  const flat = (point: { x: number; y: number }) => `${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
  if (pose.ropeShow >= 0.5) {
    // The rope's loop turns around his middle: over the head at the top, slapping the floor at
    // the bottom. It bellies out round between the hands, with a little lag at the tips.
    const turn = 2 * Math.PI * pose.ropePhase;
    const radius = 66;
    const middle = 63 + pose.airY * 0.3;
    const far = vec(0, middle + radius * Math.cos(turn), radius * Math.sin(turn));
    const rope = Array.from({ length: 15 }, (_, step) => {
      const along = step / 14;
      const reach = Math.sin(Math.PI * along) ** 0.4;
      const between = mixVec(left.hand, right.hand, along);
      const point = mixVec(between, vec(between.x, far.y, far.z), reach);
      return vec(point.x, Math.max(0, point.y), point.z);
    });
    thin.push(line(rope));
  }
  // Face and outfit, in the head's own frame so they turn with it.
  const onHead = (x: number, y: number, z: number) => plus(head, headTurn(vec(x, y, z)));
  const facesCamera = (x: number, y: number, z: number) =>
    rotateY(headTurn(vec(x, y, z)), pose.yaw).z > 2;
  if (pose.mouthShow > 0.3 && facesCamera(0, -5.5, 9.6)) {
    const mouth = project(onHead(0, -5.5, 9.6));
    const open = 0.5 + 3.2 * clamp01(pose.mouthOpen);
    thin.push(
      `M${(mouth.x - 2.2).toFixed(1)} ${mouth.y.toFixed(1)} A2.2 ${(open / 2).toFixed(2)} 0 1 0 ${(mouth.x + 2.2).toFixed(1)} ${mouth.y.toFixed(1)} ` +
      `A2.2 ${(open / 2).toFixed(2)} 0 1 0 ${(mouth.x - 2.2).toFixed(1)} ${mouth.y.toFixed(1)}`
    );
  }
  if (pose.glasses >= 0.5) {
    for (const side of [-1, 1]) {
      if (!facesCamera(side * 4.2, 1.5, 10)) continue;
      thick.push(line([onHead(side * 2.4, 1.5, 10.6), onHead(side * 6, 1.5, 9.2)]));
    }
    if (facesCamera(0, 1.5, 11)) thin.push(line([onHead(-2.4, 2, 10.8), onHead(2.4, 2, 10.8)]));
  }
  const hat = Math.round(pose.hatKind);
  if (hat > 0) {
    const ring = (y: number, radius: number, steps = 14) =>
      Array.from({ length: steps + 1 }, (_, step) => {
        const angle = (Math.PI * 2 * step) / steps;
        return onHead(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      });
    const dome = (height: number, radius = 11.6, base = 3) =>
      Array.from({ length: 11 }, (_, step) => {
        const angle = (Math.PI * step) / 10;
        return onHead(Math.cos(angle) * radius, base + Math.sin(angle) * height, 0);
      });
    if (hat === 1 || hat === 2) {
      const forward = hat === 1 ? 1 : -1;
      thin.push(line(dome(9.5)));
      thick.push(line([onHead(-7, 3.5, forward * 7), onHead(0, 3, forward * 17), onHead(7, 3.5, forward * 7)]));
    } else if (hat === 3) {
      thin.push(line(dome(11)), line([onHead(-11.6, 3, 0), onHead(11.6, 3, 0)]));
      const pom = project(onHead(0, 15.5, 0));
      thin.push(`M${(pom.x + 2.6).toFixed(1)} ${pom.y.toFixed(1)} a2.6 2.6 0 1 0 -5.2 0 a2.6 2.6 0 1 0 5.2 0`);
    } else if (hat === 4) {
      thin.push(line(ring(6, 19)));
      thin.push(line([onHead(-8, 6, 0), onHead(-7.5, 16, 0), onHead(0, 13.5, 0), onHead(7.5, 16, 0), onHead(8, 6, 0)]));
    } else if (hat === 5) {
      thin.push(line(ring(4.5, 15)));
      thin.push(line([onHead(-9.5, 5, 0), onHead(-8, 13, 0), onHead(8, 13, 0), onHead(9.5, 5, 0)]));
    }
  }
  if (pose.zzz > 0.05) {
    // Little z's floating up from his head while he sleeps.
    const from = project(plus(head, vec(6, 8, 0)));
    for (let letter = 0; letter < 3; letter += 1) {
      const rise = ((pose.zzzPhase * 0.5 + letter / 3) % 1);
      const size = (2.5 + rise * 4) * pose.zzz;
      const x = from.x + 6 + rise * 14 + Math.sin((pose.zzzPhase + letter) * 2) * 2;
      const y = from.y - rise * 30;
      thin.push(
        `M${(x - size).toFixed(1)} ${(y - size).toFixed(1)} L${(x + size).toFixed(1)} ${(y - size).toFixed(1)} ` +
        `L${(x - size).toFixed(1)} ${(y + size).toFixed(1)} L${(x + size).toFixed(1)} ${(y + size).toFixed(1)}`
      );
    }
  }
  if (pose.dizzy > 0.05) {
    // Cartoon stars orbiting above his head.
    const orbit = project(plus(head, vec(0, radius + 4, 0)));
    for (let star = 0; star < 3; star += 1) {
      const angle = pose.dizzySpin + (Math.PI * 2 * star) / 3;
      const cx = orbit.x + Math.cos(angle) * 15;
      const cy = orbit.y + Math.sin(angle) * 4;
      const size = 3 * pose.dizzy;
      thin.push(
        `M${(cx - size).toFixed(1)} ${cy.toFixed(1)} L${(cx + size).toFixed(1)} ${cy.toFixed(1)} ` +
        `M${cx.toFixed(1)} ${(cy - size).toFixed(1)} L${cx.toFixed(1)} ${(cy + size).toFixed(1)}`
      );
    }
  }
  if (pose.ballShow >= 0.5) {
    thin.push(drawBall(
      ballIsLoose ? projectWorld(vec(pose.ballX, pose.ballY, pose.ballZ)) : project(ballInBody),
      Math.round(pose.ballKind),
      pose.ballSpin
    ));
  }
  if (pose.hoopShow >= 0.5) {
    const side = Math.sign(pose.hoopX) || 1;
    const rimAt = vec(pose.hoopX, pose.hoopY, 0);
    const board = pose.hoopX + side * 9.5;
    const rim = Array.from({ length: 13 }, (_, step) => {
      const angle = (Math.PI * 2 * step) / 12;
      return projectWorld(plus(rimAt, vec(Math.cos(angle) * 7.5, 0, Math.sin(angle) * 7.5)));
    });
    const flare = 0.55 + 0.3 * pose.hoopSwish;
    const net = Array.from({ length: 6 }, (_, step) => {
      const angle = (Math.PI * 2 * step) / 6 + 0.3;
      const top = plus(rimAt, vec(Math.cos(angle) * 7.5, 0, Math.sin(angle) * 7.5));
      const wiggle = Math.sin(step * 2 + pose.hoopSwish * 12) * 2 * pose.hoopSwish;
      const bottom = plus(rimAt, vec(Math.cos(angle) * 7.5 * flare + wiggle, -14, Math.sin(angle) * 7.5 * flare));
      return `M${flat(projectWorld(top))} L${flat(projectWorld(bottom))}`;
    });
    thin.push(
      `M${rim.map(flat).join(" L")}`,
      ...net,
      `M${[vec(board, pose.hoopY - 4, -11), vec(board, pose.hoopY + 18, -11), vec(board, pose.hoopY + 18, 11), vec(board, pose.hoopY - 4, 11)]
        .map((point) => flat(projectWorld(point))).join(" L")} Z`,
      `M${flat(projectWorld(vec(pose.hoopX + side * 7.5, pose.hoopY, 0)))} L${flat(projectWorld(vec(board, pose.hoopY, 0)))}`,
      `M${flat(projectWorld(vec(board + side * 4, 0, 0)))} L${flat(projectWorld(vec(board + side * 4, pose.hoopY + 8, 0)))} L${flat(projectWorld(vec(board, pose.hoopY + 8, 0)))}`
    );
  }

  if (pose.boardShow >= 0.5) {
    const board = getBoardPaths(pose, format, line);
    thin.push(board.thin);
    thick.push(board.thick);
  }

  // Ground shadow: shrinks and fades as he leaves the floor.
  const shadowCenter = project(vec(pose.hipX, 0, 0), false);
  const lift = Math.min(1, pose.airY / 60);
  const shadowRadius = (pose.boardShow >= 0.5 ? 25 : 17) * (1 - lift * 0.45);
  const shadowHeight = shadowRadius * 0.3;
  const shadow =
    `M${(shadowCenter.x - shadowRadius).toFixed(1)} ${shadowCenter.y.toFixed(1)} ` +
    `a${shadowRadius.toFixed(1)} ${shadowHeight.toFixed(1)} 0 1 0 ${(shadowRadius * 2).toFixed(1)} 0 ` +
    `a${shadowRadius.toFixed(1)} ${shadowHeight.toFixed(1)} 0 1 0 ${(-shadowRadius * 2).toFixed(1)} 0`;

  return {
    thin: thin.join(" "),
    thick: thick.join(" "),
    shadow,
    shadowOpacity: 1 - lift * 0.6,
    head: headCenter
  };
}

// Balls in screen space around their projected centre.
export function drawBall(center: { x: number; y: number }, kind: number, spin: number) {
  const at = (x: number, y: number) => `${(center.x + x).toFixed(1)} ${(center.y + y).toFixed(1)}`;
  if (kind === 4) {
    // Banana peel lying open on the floor: three floppy lobes and a stalk.
    const cos = Math.cos(spin);
    const sin = Math.sin(spin) * 0.35;
    const point = (u: number, v: number) => at(u * cos - v * sin, u * sin * 0.6 + v);
    return `M${point(0, -1)} Q${point(-5, -2)} ${point(-8, 0.8)} M${point(0, -1)} Q${point(5, -2)} ${point(8, 0.6)} ` +
      `M${point(0, -1)} Q${point(1, 0)} ${point(3, 2)} M${point(0, -1)} L${point(-1, -3.5)} ` +
      `M${point(-8, 0.8)} Q${point(-3, 1.5)} ${point(0, 0.5)} Q${point(4, 1.5)} ${point(8, 0.6)}`;
  }
  if (kind === 2) {
    // Football: a pointed oval along its flight, with laces.
    const cos = Math.cos(-spin);
    const sin = Math.sin(-spin);
    const point = (u: number, v: number) => at(u * cos - v * sin, u * sin + v * cos);
    const outline = Array.from({ length: 17 }, (_, step) => {
      const angle = (Math.PI * 2 * step) / 16;
      return point(Math.cos(angle) * 6.5, Math.sin(angle) * 3.6 * (1 - 0.25 * Math.cos(angle) ** 2));
    });
    return `M${outline.join(" L")} M${point(-2.5, -1)} L${point(2.5, -1)}`;
  }
  const radius = kind === 3 ? 5 : 5.5;
  const circle = `M${at(radius, 0)} A${radius} ${radius} 0 1 0 ${at(-radius, 0)} A${radius} ${radius} 0 1 0 ${at(radius, 0)}`;
  const cos = Math.cos(spin);
  const sin = Math.sin(spin);
  if (kind === 3) {
    // Soccer ball: a pentagon patch that turns as it spins.
    const patch = Array.from({ length: 6 }, (_, step) => {
      const angle = spin + (Math.PI * 2 * step) / 5;
      return at(Math.cos(angle) * 2, Math.sin(angle) * 2);
    });
    return `${circle} M${patch.join(" L")}`;
  }
  // Basketball: one seam straight through, one curving.
  return `${circle} M${at(-radius * cos, -radius * sin)} L${at(radius * cos, radius * sin)} ` +
    `M${at(-radius * sin, radius * cos)} Q${at(cos * 2, sin * 2)} ${at(radius * sin, -radius * cos)}`;
}

export type GuitarShape = { body: Array<[number, number]>; neckStart: number; neckEnd: number; extras: Array<Array<[number, number]>> };

export function ellipseHalf(u: number, center: number, radiusU: number, radiusV: number) {
  const k = (u - center) / radiusU;
  return Math.abs(k) >= 1 ? 0 : radiusV * Math.sqrt(1 - k * k);
}

// Guitar outlines in guitar-local coordinates: u runs from the sound hole up the neck, v across.
export function getGuitarShape(kind: number): GuitarShape {
  if (kind === 2) {
    // Electric: double-cutaway solid body, two pickups, angled headstock.
    return {
      body: [
        [-13, 0], [-12, -6], [-8, -9], [-2, -8.5], [2, -6], [5, -7.5], [8, -6.5], [6, -3.2],
        [6, 3.2], [9, 6], [11.5, 8], [7, 8.8], [3, 6.5], [-1, 8.5], [-7, 9.5], [-12, 6.5], [-13, 0]
      ],
      neckStart: 6,
      neckEnd: 33,
      extras: [
        [[-6, -3.5], [-6, 3.5]],
        [[-1.5, -3.5], [-1.5, 3.5]],
        [[-9.5, -2.5], [-9.5, 2.5]],
        [[33, -1.5], [39, -2.8], [41, 0.5], [36, 2], [33, 1.5]],
        [[-9.5, 0], [33, 0]]
      ]
    };
  }
  // Acoustic: a waisted body from two bouts, round sound hole, bridge, straight headstock.
  const top: Array<[number, number]> = [];
  for (let step = 0; step <= 24; step += 1) {
    const u = -15.5 + (27 * step) / 24;
    top.push([u, Math.max(ellipseHalf(u, -6, 9.5, 10.5), ellipseHalf(u, 5.5, 6, 7.8), 0.6)]);
  }
  const body = [...top, ...top.slice().reverse().map(([u, v]) => [u, -v] as [number, number]), top[0]];
  const hole = Array.from({ length: 11 }, (_, step) => {
    const angle = (Math.PI * 2 * step) / 10;
    return [1 + Math.cos(angle) * 3, Math.sin(angle) * 3] as [number, number];
  });
  return {
    body,
    neckStart: 11,
    neckEnd: 37,
    extras: [
      hole,
      [[-9, -3.2], [-9, 3.2]],
      [[37, -2.4], [44, -2.4], [44, 2.4], [37, 2.4]],
      [[-9, 0], [37, 0]]
    ]
  };
}

/** Guitar held against the body: neck up to his left, body on his right hip, turning with the torso. */
export function getGuitar(pose: Pose, hip: Vec) {
  const show = smoothStep((pose.guitarShow - 0.3) / 0.7);
  const torso = (point: Vec) => rotateX(rotateZ(point, -pose.lean), -pose.pitch);
  const angle = 0.42 + pose.guitarNeck;
  const axis = torso(vec(-Math.cos(angle), Math.sin(angle), 0));
  const across = torso(vec(Math.sin(angle), Math.cos(angle), 0));
  const origin = plus(hip, torso(vec(3, 13, 7)));
  const size = 1.3 * show;
  const at = (u: number, v: number) => plus(origin, plus(times(axis, u * size), times(across, v * size)));
  const shape = getGuitarShape(Math.round(pose.guitarKind));

  const outlines: Vec[][] = [
    shape.body.map(([u, v]) => at(u, v)),
    [at(shape.neckStart, 1.6), at(shape.neckEnd, 1.6)],
    [at(shape.neckStart, -1.6), at(shape.neckEnd, -1.6)],
    ...shape.extras.map((extra) => extra.map(([u, v]) => at(u, v)))
  ];
  const fretAt = shape.neckStart + 2 + pose.fret * (shape.neckEnd - shape.neckStart - 4);
  return {
    show,
    outlines,
    fretHand: at(fretAt, -2),
    strumHand: at(Math.round(pose.guitarKind) === 2 ? -3.5 : 0.5, pose.strum * 4.5)
  };
}

/** A point on the board (board-local: x along the deck, y up from the deck, z across it) in the body frame. */
export function placeOnBoard(pose: Pose, point: Vec) {
  return plus(
    rotateY(rotateZ(rotateX(point, pose.boardRoll), pose.boardPitch), pose.boardYaw),
    vec(pose.boardX, pose.boardLift, 0)
  );
}

export function getBoardPaths(pose: Pose, format: (point: Vec) => string, line: (points: Vec[]) => string) {
  const place = (point: Vec) => placeOnBoard(pose, point);

  // Deck outline: a stadium shape with kicked-up nose and tail.
  const outline: Vec[] = [];
  const halfWidth = 5.5;
  const straight = 16.5;
  const kick = (x: number) => Math.max(0, Math.abs(x) - 15) * 0.45;
  for (let step = 0; step <= 6; step += 1) {
    const angle = -Math.PI / 2 + (Math.PI * step) / 6;
    const x = straight + Math.cos(angle) * halfWidth;
    outline.push(place(vec(x, kick(x), Math.sin(angle) * halfWidth)));
  }
  for (let step = 0; step <= 6; step += 1) {
    const angle = Math.PI / 2 + (Math.PI * step) / 6;
    const x = -straight + Math.cos(angle) * halfWidth;
    outline.push(place(vec(x, kick(x), Math.sin(angle) * halfWidth)));
  }
  let thin = `${line(outline)} Z`;

  for (const x of [-14.5, 14.5]) {
    const nearWheel = place(vec(x, -3.2, 4.2));
    const farWheel = place(vec(x, -3.2, -4.2));
    thin += ` ${line([farWheel, nearWheel])} ${line([place(vec(x, -3.2, 0)), place(vec(x, 0, 0))])}`;
    for (const wheel of [nearWheel, farWheel]) {
      const [wx, wy] = format(wheel).split(" ").map(Number);
      thin += ` M${(wx + 2.2).toFixed(1)} ${wy.toFixed(1)} a2.2 2.2 0 1 0 -4.4 0 a2.2 2.2 0 1 0 4.4 0`;
    }
  }

  // When the grip tape faces away from the camera, show the bottom graphic so flips read.
  const normal = minus(place(vec(0, 1, 0)), place(vec(0, 0, 0)));
  const towardCamera = rotateY(vec(0, Math.sin(cameraElevation), Math.cos(cameraElevation)), -pose.yaw);
  const thick = dot(normal, towardCamera) < 0 ? line([place(vec(-12, -0.4, 0)), place(vec(12, -0.4, 0))]) : "";
  return { thin, thick };
}
