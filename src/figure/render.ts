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
  rotateZ,
  drumKit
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
  const cover: string[] = [];
  if (guitar) thin.push(...guitar.outlines.map((outline) => line(outline)));

  // Drum kit for drum solos: throne under him, kit in front, sticks in his hands.
  if (pose.drumsShow >= 0.5) {
    const kit = drumKit;
    // A drum head: a ring tipped towards him, or a cymbal that wobbles after a hit.
    const head = (piece: { x: number; y: number; z: number; radius: number }, tilt: number, steps = 16) =>
      Array.from({ length: steps + 1 }, (_, step) => {
        const angle = (Math.PI * 2 * step) / steps;
        return plus(vec(piece.x, piece.y, piece.z), rotateX(vec(Math.cos(angle) * piece.radius, 0, Math.sin(angle) * piece.radius), tilt));
      });
    const shell = (piece: { x: number; y: number; z: number; radius: number }, depth: number) => [
      line([vec(piece.x - piece.radius, piece.y, piece.z), vec(piece.x - piece.radius, piece.y - depth, piece.z)]),
      line([vec(piece.x + piece.radius, piece.y, piece.z), vec(piece.x + piece.radius, piece.y - depth, piece.z)])
    ];
    const stand = (piece: { x: number; y: number; z: number }) => line([vec(piece.x, piece.y, piece.z), vec(piece.x, 0, piece.z)]);
    const wobble = pose.crashHit * 0.3 * Math.sin(pose.crashHit * 25);

    // Throne.
    thin.push(line(head({ x: 0, y: kit.throneHeight, z: -3, radius: 8 }, 0.1, 12)));
    thin.push(line([vec(0, kit.throneHeight, -3), vec(0, 0, -3)]), line([vec(-7, 0, -6), vec(0, 6, -3), vec(7, 0, -6)]));
    // Kick drum: front head facing the camera, shell running back towards him.
    const kickFront = Array.from({ length: 21 }, (_, step) => {
      const angle = (Math.PI * 2 * step) / 20;
      return vec(kit.kick.x + Math.cos(angle) * kit.kick.radius, kit.kick.y + Math.sin(angle) * kit.kick.radius, kit.kick.z);
    });
    // The kick's front head is solid, hiding his legs and the throne behind it.
    cover.push(`${line(kickFront)} Z`);
    thin.push(
      line([vec(kit.kick.x - kit.kick.radius, kit.kick.y, kit.kick.z), vec(kit.kick.x - kit.kick.radius, kit.kick.y, kit.kick.z - 12)]),
      line([vec(kit.kick.x + kit.kick.radius, kit.kick.y, kit.kick.z), vec(kit.kick.x + kit.kick.radius, kit.kick.y, kit.kick.z - 12)])
    );
    // Snare, toms, floor tom.
    for (const [piece, depth] of [[kit.snare, 5], [kit.highTom, 6], [kit.midTom, 6], [kit.floorTom, 12]] as const) {
      thin.push(line(head(piece, 0.25)), ...shell(piece, depth));
    }
    thin.push(stand({ ...kit.snare, y: kit.snare.y - 5 }), stand({ ...kit.floorTom, y: kit.floorTom.y - 12 }));
    // Hi-hat pair, crash, and ride on stands.
    thin.push(line(head(kit.hiHat, 0.08)), line(head({ ...kit.hiHat, y: kit.hiHat.y - 1.6 }, 0.08)), stand(kit.hiHat));
    thick.push(line(head(kit.crash, 0.35 + wobble, 12)), line(head(kit.ride, 0.3 + wobble * 0.6, 12)));
    thin.push(stand(kit.crash), stand(kit.ride));
    // Sticks carry on from the forearms.
    for (const arm of [left, right]) {
      const reach = minus(arm.hand, arm.elbow);
      const span = length(reach) || 1;
      thin.push(line([arm.hand, plus(arm.hand, times(reach, 15 / span))]));
    }
  }

  // Activity props: the ball and a hoop.
  const projectWorld = (point: Vec) => ({
    x: point.x - pose.shiftX,
    y: -point.y * Math.cos(cameraElevation) + point.z * Math.sin(cameraElevation)
  });
  const flat = (point: { x: number; y: number }) => `${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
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
    cover: cover.join(" "),
    shadow,
    shadowOpacity: 1 - lift * 0.6,
    head: headCenter
  };
}

// Balls in screen space around their projected centre.
export function drawBall(center: { x: number; y: number }, kind: number, spin: number) {
  const at = (x: number, y: number) => `${(center.x + x).toFixed(1)} ${(center.y + y).toFixed(1)}`;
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
