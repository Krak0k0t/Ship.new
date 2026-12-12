export type CharacterMotionMode =
  | 'idleBrace'
  | 'walk'
  | 'run'
  | 'jumpFlight'
  | 'swim'
  | 'fencing'
  | 'shooting';

export interface CharacterKinematicsInput {
  time: number;
  mode: CharacterMotionMode;
  speed: number;
  wheelAngle: number;
  turnInput: number;
  shipRoll: number;
  surgeY: number;
  combatIntensity: number;
  moraleRatio: number;
  broadsideOrderProgress: number; // 0..1 wave during broadside shout/slash
  broadsideSide: 'port' | 'starboard' | 'both';
  fencingProgress: number; // 0..1 duel sequence
  shootProgress: number; // 0..1 flintlock shot sequence
  seedOffset?: number;
  rescueHail?: boolean;
}

export interface JointEulerPose {
  x: number;
  y: number;
  z: number;
}

export interface HandPose {
  wrist: JointEulerPose;
  thumbCurl: number;
  indexCurl: number;
  fingersCurl: number;
}

export interface FacialMimicPose {
  eyeYaw: number;
  eyePitch: number;
  eyelidOpen: number; // 0 = closed blink, 1 = wide open
  browHeight: number;
  browAnger: number; // 0..1 inward furrow
  jawOpen: number; // 0..1 speech/shout opening
  lipSmile: number; // -1..1
  lipStretch: number; // -0.25..0.35 horizontal mouth corner pull
}

export interface CharacterPoseSolution {
  hipsPosY: number;
  hipsPosZ: number;
  hipsRot: JointEulerPose;
  lowerSpineRot: JointEulerPose;
  upperTorsoRot: JointEulerPose;
  neckRot: JointEulerPose;
  headRot: JointEulerPose;
  leftHipRot: JointEulerPose;
  leftKneeRotX: number;
  leftAnkleRotX: number;
  rightHipRot: JointEulerPose;
  rightKneeRotX: number;
  rightAnkleRotX: number;
  leftShoulderRot: JointEulerPose;
  leftElbowRotX: number;
  rightShoulderRot: JointEulerPose;
  rightElbowRotX: number;
  leftHand: HandPose;
  rightHand: HandPose;
  plumeRot: JointEulerPose;
  capeRotX: number;
  capeRotZ: number;
  face: FacialMimicPose;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function computeEyeBlinkOpenness(time: number, seedOffset = 0): number {
  const period = 3.6 + (Math.abs(Math.sin(seedOffset * 7.13)) * 1.4);
  const phase = (time + seedOffset * 1.9) % period;
  if (phase < 0.065) {
    return clamp(1 - phase / 0.065, 0.05, 1);
  }
  if (phase < 0.16) {
    return clamp((phase - 0.065) / 0.095, 0.05, 1);
  }
  // Occasional rapid natural second micro-blink around ~2.05s into cycle (deterministic)
  if (Math.sin(seedOffset * 11.7) > 0.35 && phase > 2.02 && phase < 2.15) {
    const sub = (phase - 2.02) / 0.13;
    return sub < 0.45 ? clamp(1 - sub / 0.45, 0.12, 1) : clamp((sub - 0.45) / 0.55, 0.12, 1);
  }
  return 1;
}

export function createPoseScratch(): CharacterPoseSolution {
  return {
    hipsPosY: 0.68,
    hipsPosZ: 0,
    hipsRot: { x: 0, y: 0, z: 0 },
    lowerSpineRot: { x: 0.03, y: 0, z: 0 },
    upperTorsoRot: { x: 0.04, y: 0, z: 0 },
    neckRot: { x: 0, y: 0, z: 0 },
    headRot: { x: 0, y: 0, z: 0 },
    leftHipRot: { x: 0.08, y: 0.04, z: -0.05 },
    leftKneeRotX: -0.14,
    leftAnkleRotX: 0.06,
    rightHipRot: { x: -0.09, y: -0.04, z: 0.05 },
    rightKneeRotX: -0.12,
    rightAnkleRotX: 0.18,
    leftShoulderRot: { x: 0.25, y: 0.08, z: -0.14 },
    leftElbowRotX: 0.35,
    rightShoulderRot: { x: 0.35, y: -0.12, z: 0.16 },
    rightElbowRotX: 0.42,
    leftHand: {
      wrist: { x: 0, y: 0, z: 0 },
      thumbCurl: 0.55,
      indexCurl: 0.68,
      fingersCurl: 0.72,
    },
    rightHand: {
      wrist: { x: 0, y: 0, z: 0 },
      thumbCurl: 0.7,
      indexCurl: 0.8,
      fingersCurl: 0.82,
    },
    plumeRot: { x: 0, y: 0, z: 0 },
    capeRotX: 0,
    capeRotZ: 0,
    face: {
      eyeYaw: 0,
      eyePitch: 0,
      eyelidOpen: 1,
      browHeight: 0,
      browAnger: 0,
      jawOpen: 0,
      lipSmile: 0,
      lipStretch: 0,
    },
  };
}

export function solveCharacterPoseInto(
  input: CharacterKinematicsInput,
  out: CharacterPoseSolution,
): CharacterPoseSolution {
  const t = input.time;
  const seed = input.seedOffset ?? 0;
  const phaseTime = t + seed * 1.37;
  const speedNorm = clamp(input.speed / 12, 0, 1.35);
  const orderAmt =
    input.broadsideOrderProgress > 0
      ? Math.sin(clamp(input.broadsideOrderProgress, 0, 1) * Math.PI)
      : 0;
  const fenceAmt =
    input.fencingProgress > 0
      ? Math.sin(clamp(input.fencingProgress, 0, 1) * Math.PI)
      : 0;
  const shootAmt =
    input.shootProgress > 0
      ? Math.sin(clamp(input.shootProgress, 0, 1) * Math.PI)
      : 0;

  // Reset base defaults in-place (heroic deck posture)
  out.hipsPosY = 0.68;
  out.hipsPosZ = 0;

  const hipsRot = out.hipsRot;
  hipsRot.x = 0;
  hipsRot.y = 0;
  hipsRot.z = 0;

  const lowerSpineRot = out.lowerSpineRot;
  lowerSpineRot.x = 0.03;
  lowerSpineRot.y = 0;
  lowerSpineRot.z = 0;

  const upperTorsoRot = out.upperTorsoRot;
  upperTorsoRot.x = 0.04;
  upperTorsoRot.y = 0;
  upperTorsoRot.z = 0;

  const neckRot = out.neckRot;
  neckRot.x = 0;
  neckRot.y = 0;
  neckRot.z = 0;

  const headRot = out.headRot;
  headRot.x = 0;
  headRot.y = 0;
  headRot.z = 0;

  const leftHipRot = out.leftHipRot;
  leftHipRot.x = 0.08;
  leftHipRot.y = 0.04;
  leftHipRot.z = -0.05;
  let leftKneeRotX = -0.14;
  let leftAnkleRotX = 0.06;

  const rightHipRot = out.rightHipRot;
  rightHipRot.x = -0.09;
  rightHipRot.y = -0.04;
  rightHipRot.z = 0.05;
  let rightKneeRotX = -0.12;
  let rightAnkleRotX = 0.18;

  const leftShoulderRot = out.leftShoulderRot;
  leftShoulderRot.x = 0.25;
  leftShoulderRot.y = 0.08;
  leftShoulderRot.z = -0.14;
  let leftElbowRotX = 0.35;

  const rightShoulderRot = out.rightShoulderRot;
  rightShoulderRot.x = 0.35;
  rightShoulderRot.y = -0.12;
  rightShoulderRot.z = 0.16;
  let rightElbowRotX = 0.42;

  const leftHand = out.leftHand;
  leftHand.wrist.x = 0;
  leftHand.wrist.y = 0;
  leftHand.wrist.z = 0;
  leftHand.thumbCurl = 0.55;
  leftHand.indexCurl = 0.68;
  leftHand.fingersCurl = 0.72;

  const rightHand = out.rightHand;
  rightHand.wrist.x = 0;
  rightHand.wrist.y = 0;
  rightHand.wrist.z = 0;
  rightHand.thumbCurl = 0.7;
  rightHand.indexCurl = 0.8;
  rightHand.fingersCurl = 0.82;

  // Dynamic counter-lean against deck roll and ship steering turn
  const counterRoll = clamp(-input.shipRoll * 0.55 - input.turnInput * 0.14, -0.32, 0.32);
  const turnYaw = clamp(input.turnInput * 0.22, -0.35, 0.35);

  if (input.mode === 'swim') {
    // Realistic front-crawl swimming & treading water biomechanics
    const strokeRate = 3.8 + speedNorm * 1.4;
    const stroke = phaseTime * strokeRate;
    const flutter = phaseTime * 9.5;
    out.hipsPosY = 0.38 + Math.sin(stroke * 2) * 0.05;
    hipsRot.x = -1.28; // Horizontal prone pitch in water
    hipsRot.z = Math.sin(stroke) * 0.28;
    lowerSpineRot.x = 0.12;
    upperTorsoRot.y = Math.sin(stroke) * 0.42;
    neckRot.x = 0.72; // Lift head to keep face/airway clear of swells
    headRot.y = Math.sin(stroke) * 0.38;

    // Alternating front-crawl arm reach & pull
    const leftStrokePhase = Math.sin(stroke);
    const rightStrokePhase = Math.sin(stroke + Math.PI);
    leftShoulderRot.x = 1.65 + leftStrokePhase * 1.35;
    leftShoulderRot.z = -0.32 - Math.max(0, leftStrokePhase) * 0.25;
    leftElbowRotX = 0.45 + Math.max(0, -leftStrokePhase) * 0.85;

    rightShoulderRot.x = 1.65 + rightStrokePhase * 1.35;
    rightShoulderRot.z = 0.32 + Math.max(0, rightStrokePhase) * 0.25;
    rightElbowRotX = 0.45 + Math.max(0, -rightStrokePhase) * 0.85;

    // Open cupped paddling hands
    leftHand.thumbCurl = 0.15;
    leftHand.indexCurl = 0.18;
    leftHand.fingersCurl = 0.2;
    rightHand.thumbCurl = 0.15;
    rightHand.indexCurl = 0.18;
    rightHand.fingersCurl = 0.2;

    // Alternating flutter kick
    leftHipRot.x = Math.sin(flutter) * 0.38;
    leftKneeRotX = -0.22 - Math.max(0, -Math.sin(flutter)) * 0.35;
    leftAnkleRotX = -0.35;
    rightHipRot.x = Math.sin(flutter + Math.PI) * 0.38;
    rightKneeRotX = -0.22 - Math.max(0, -Math.sin(flutter + Math.PI)) * 0.35;
    rightAnkleRotX = -0.35;

    if (input.rescueHail) {
      // Castaway treads upright and waves both arms overhead when rescue ship sails close
      const hailWave = Math.sin(phaseTime * 7.6);
      out.hipsPosY = 0.48 + Math.sin(phaseTime * 4.2) * 0.05;
      hipsRot.x = -0.64;
      hipsRot.z = hailWave * 0.14;
      upperTorsoRot.y = hailWave * 0.18;
      neckRot.x = 0.48;
      leftShoulderRot.x = 2.65 + hailWave * 0.34;
      leftShoulderRot.z = -0.38 - Math.abs(hailWave) * 0.24;
      leftElbowRotX = 0.25 + Math.max(0, hailWave) * 0.28;
      rightShoulderRot.x = 2.65 - hailWave * 0.34;
      rightShoulderRot.z = 0.38 + Math.abs(hailWave) * 0.24;
      rightElbowRotX = 0.25 + Math.max(0, -hailWave) * 0.28;
    }
  } else if (input.mode === 'jumpFlight' || input.surgeY > 0.18) {
    // Wave-crest airborne leap & shock-absorbing crouch/flight
    const airFactor = clamp((input.surgeY - 0.15) / 1.4, 0, 1);
    const tuckWave = Math.sin(phaseTime * 6.5) * 0.08;
    out.hipsPosY = 0.68 - 0.06 * (1 - airFactor) + airFactor * 0.08;
    hipsRot.x = 0.14 * airFactor;
    hipsRot.z = counterRoll * 0.7;
    lowerSpineRot.x = 0.16 * airFactor;
    upperTorsoRot.x = 0.14 * airFactor;
    upperTorsoRot.y = turnYaw * 0.6;
    headRot.x = -0.15 * airFactor;

    // Knees tucked dynamically in airborne wave-surge flight
    leftHipRot.x = 0.36 + airFactor * 0.34 + tuckWave;
    leftKneeRotX = -0.58 - airFactor * 0.42;
    leftAnkleRotX = 0.28 + airFactor * 0.25;

    rightHipRot.x = -0.18 + airFactor * 0.26 - tuckWave;
    rightKneeRotX = -0.45 - airFactor * 0.38;
    rightAnkleRotX = 0.32 + airFactor * 0.22;

    // Arms spread wide for balance / cutlass raised skyward in airborne flight
    leftShoulderRot.x = 0.62 + airFactor * 0.55;
    leftShoulderRot.z = -0.42 - airFactor * 0.35;
    leftElbowRotX = 0.42;

    rightShoulderRot.x = 1.15 + airFactor * 0.85;
    rightShoulderRot.z = 0.45 + airFactor * 0.3;
    rightElbowRotX = 0.32;
    leftHand.fingersCurl = 0.35;
    leftHand.indexCurl = 0.3;
  } else if (input.mode === 'walk' || input.mode === 'run') {
    const isRun = input.mode === 'run';
    const freq = isRun ? 7.4 : 4.2;
    const g = phaseTime * freq;
    const strideAmp = isRun ? 0.68 : 0.42;
    const kneeAmp = isRun ? 0.92 : 0.56;
    const bounce = Math.abs(Math.sin(g)) * (isRun ? 0.055 : 0.028);

    out.hipsPosY = 0.68 + bounce;
    hipsRot.z = Math.cos(g) * (isRun ? 0.07 : 0.045) + counterRoll * 0.8;
    hipsRot.y = Math.sin(g) * (isRun ? 0.14 : 0.09);
    lowerSpineRot.x = isRun ? 0.22 : 0.08;
    upperTorsoRot.y = -Math.sin(g) * (isRun ? 0.22 : 0.13) + turnYaw * 0.5;
    upperTorsoRot.x = isRun ? 0.12 : 0.04;
    headRot.y = -upperTorsoRot.y * 0.45 + turnYaw * 0.5;

    const lSwing = Math.sin(g);
    const rSwing = Math.sin(g + Math.PI);
    leftHipRot.x = lSwing * strideAmp;
    leftKneeRotX = -0.14 - Math.max(0, -lSwing) * kneeAmp - Math.max(0, lSwing) * 0.18;
    leftAnkleRotX = 0.08 + lSwing * 0.22;

    rightHipRot.x = rSwing * strideAmp;
    rightKneeRotX = -0.14 - Math.max(0, -rSwing) * kneeAmp - Math.max(0, rSwing) * 0.18;
    rightAnkleRotX = 0.08 + rSwing * 0.22;

    // Opposing natural arm pump & subtle shoulder counter-twist
    leftShoulderRot.x = rSwing * (isRun ? 0.78 : 0.45) + (isRun ? 0.25 : 0.1);
    leftShoulderRot.z = -0.14 - Math.max(0, rSwing) * (isRun ? 0.08 : 0.04);
    leftElbowRotX = isRun ? 1.15 : 0.52;
    rightShoulderRot.x = lSwing * (isRun ? 0.72 : 0.42) + (isRun ? 0.32 : 0.16);
    rightShoulderRot.z = 0.16 + Math.max(0, lSwing) * (isRun ? 0.08 : 0.04);
    rightElbowRotX = isRun ? 1.08 : 0.58;
  } else {
    // Living quarterdeck / broadside sea-legged stance with breathing, leaning & wheel/combat articulation
    const breathe = Math.sin(phaseTime * 2.4) * 0.012;
    const swellWave = Math.sin(phaseTime * 1.9);
    out.hipsPosY = 0.68 + breathe;
    hipsRot.z = swellWave * (0.035 + speedNorm * 0.03) + counterRoll;
    hipsRot.y = turnYaw * 0.35;
    lowerSpineRot.x = 0.04 + input.combatIntensity * 0.05;
    lowerSpineRot.z = -counterRoll * 0.35;
    upperTorsoRot.x = 0.04 + Math.sin(phaseTime * 2.4 - 0.5) * 0.024;
    upperTorsoRot.y =
      orderAmt > 0.02
        ? (input.broadsideSide === 'port' ? 0.44 : input.broadsideSide === 'starboard' ? -0.44 : 0) * orderAmt
        : turnYaw * 0.55 + Math.sin(phaseTime * 1.05) * 0.07;
    neckRot.y = turnYaw * 0.35;
    headRot.y =
      orderAmt > 0.02
        ? upperTorsoRot.y * 0.45
        : Math.sin(phaseTime * 0.85) * 0.2 + turnYaw * 0.4;
    headRot.x = -0.04 + Math.sin(phaseTime * 1.3) * 0.04;
    // Vestibulo-ocular horizon stabilization keeps eyes level against rolling deck
    headRot.z = clamp(input.shipRoll * 0.26 - hipsRot.z * 0.38, -0.18, 0.18);

    // Sea-legged knee shock absorption reacting dynamically to deck roll
    const leftLoad = clamp(-counterRoll * 0.8, 0, 0.28);
    const rightLoad = clamp(counterRoll * 0.8, 0, 0.28);
    leftHipRot.x = 0.1 + leftLoad * 0.6 + swellWave * 0.03;
    leftKneeRotX = -0.18 - leftLoad * 1.1;
    leftAnkleRotX = 0.08 + leftLoad * 0.5;

    rightHipRot.x = -0.1 - rightLoad * 0.6 - swellWave * 0.03;
    rightKneeRotX = -0.16 - rightLoad * 1.1;
    rightAnkleRotX = 0.2 + rightLoad * 0.5;

    // Left hand grips helm spokes dynamically + turns wrist with wheelAngle
    leftShoulderRot.x = 0.88 + Math.sin(input.wheelAngle) * 0.22;
    leftShoulderRot.y = 0.14;
    leftShoulderRot.z = -0.14;
    leftElbowRotX = 0.48 + Math.cos(input.wheelAngle) * 0.08;
    leftHand.wrist.z = Math.sin(input.wheelAngle) * 0.35;
    leftHand.thumbCurl = 0.82;
    leftHand.indexCurl = 0.9;
    leftHand.fingersCurl = 0.92;

    // Right arm cutlass command / salute / fencing guard
    const saluteLift = orderAmt * 1.05 + input.combatIntensity * 0.3;
    rightShoulderRot.x = 0.78 + saluteLift - Math.sin(input.wheelAngle) * 0.12;
    rightShoulderRot.y = -0.18 - orderAmt * 0.25;
    rightShoulderRot.z = 0.22 + orderAmt * 0.28;
    rightElbowRotX = 0.62 - saluteLift * 0.25;
    rightHand.wrist.x = -0.25 * orderAmt;
  }

  // Fencing swordplay overlay (en garde -> parry -> forward lunge -> sweeping slash)
  if (input.mode === 'fencing' || fenceAmt > 0.02) {
    const p = input.mode === 'fencing' ? (phaseTime * 1.35) % 1 : clamp(input.fencingProgress, 0, 1);
    const lunge = p < 0.45 ? Math.sin((p / 0.45) * Math.PI) : 0;
    const slash = p >= 0.45 ? Math.sin(((p - 0.45) / 0.55) * Math.PI) : 0;

    out.hipsPosZ = -lunge * 0.18;
    out.hipsPosY -= lunge * 0.11;
    upperTorsoRot.y += lunge * 0.52 - slash * 0.68;
    lowerSpineRot.x += lunge * 0.24;

    rightHipRot.x = 0.38 * lunge + 0.12;
    rightKneeRotX = -0.68 * lunge - 0.18;
    rightAnkleRotX = 0.32 * lunge + 0.12;

    leftHipRot.x = -0.45 * lunge - 0.1;
    leftKneeRotX = -0.14;

    rightShoulderRot.x = 1.35 + lunge * 0.55 + slash * 0.42;
    rightShoulderRot.y = -0.35 + slash * 0.95;
    rightShoulderRot.z = 0.28 + slash * 0.45;
    rightElbowRotX = 0.42 - lunge * 0.32;
    rightHand.wrist.x = -0.45 * lunge + 0.3 * slash;
    rightHand.wrist.z = 0.38 * slash;
    rightHand.thumbCurl = 0.95;
    rightHand.indexCurl = 0.95;
    rightHand.fingersCurl = 0.96;

    // Off-hand balances backwards during fencing lunge
    leftShoulderRot.x = 0.35 - lunge * 0.45;
    leftShoulderRot.z = -0.48 - lunge * 0.35;
    leftElbowRotX = 0.55;
    leftHand.fingersCurl = 0.28;
    leftHand.indexCurl = 0.22;
  }

  // Flintlock pistol aim & trigger pull + recoil kick overlay
  if (input.mode === 'shooting' || shootAmt > 0.02) {
    const sp = input.mode === 'shooting' ? (phaseTime * 1.1) % 1 : clamp(input.shootProgress, 0, 1);
    const recoilKick = sp > 0.45 && sp < 0.72 ? Math.sin(((sp - 0.45) / 0.27) * Math.PI) : 0;
    const triggerPull = sp > 0.38 && sp < 0.6 ? 1.0 : 0.48;

    leftShoulderRot.x = 1.48 + recoilKick * 0.34;
    leftShoulderRot.y = 0.12;
    leftShoulderRot.z = -0.06;
    leftElbowRotX = 0.12 + recoilKick * 0.25;
    leftHand.wrist.x = -0.18 * recoilKick;
    leftHand.indexCurl = triggerPull;
    leftHand.fingersCurl = 0.92;
    upperTorsoRot.y += 0.28;
    headRot.y -= 0.14;
  }

  // Expressive Facial Mimics, Eye Saccades, Blinking & Lip/Jaw Articulation
  const blink = computeEyeBlinkOpenness(t, seed);
  const squintPenalty = input.combatIntensity * 0.16 + shootAmt * 0.12;
  const eyelidOpen = clamp(blink - squintPenalty, 0.05, 1);

  const eyeYaw =
    orderAmt > 0.05
      ? input.broadsideSide === 'port'
        ? -0.26
        : input.broadsideSide === 'starboard'
          ? 0.26
          : 0
      : clamp(Math.sin(phaseTime * 1.7) * 0.18 + turnYaw * 0.28, -0.32, 0.32);
  const eyePitch = clamp(Math.cos(phaseTime * 1.1) * 0.08 - input.surgeY * 0.06, -0.18, 0.18);

  const shoutIntensity = Math.max(
    orderAmt,
    fenceAmt * 0.85,
    shootAmt * 0.55,
    input.mode === 'swim' && input.rescueHail ? 0.78 : 0,
  );
  const speechSyllable =
    shoutIntensity > 0.04 ? 0.45 + 0.55 * Math.abs(Math.sin(t * 16.5 + seed)) : 0;
  const jawOpen = clamp(
    shoutIntensity * speechSyllable + Math.max(0, Math.sin(phaseTime * 2.4)) * 0.06,
    0,
    1,
  );

  const browAnger = clamp(input.combatIntensity * 0.72 + fenceAmt * 0.4 + orderAmt * 0.35, 0, 1);
  const browHeight = clamp(
    0.18 * (1 - browAnger) - browAnger * 0.22 + (input.moraleRatio > 0.8 ? 0.08 : 0),
    -0.3,
    0.3,
  );
  const lipSmile = clamp((input.moraleRatio - 0.5) * 0.7 - browAnger * 0.45, -0.8, 0.8);
  const lipStretch = clamp(
    lipSmile * 0.28 + shoutIntensity * 0.22 - (shootAmt > 0.15 ? 0.16 : 0),
    -0.25,
    0.35,
  );

  // Write scalar outputs & secondary wind angles
  out.leftKneeRotX = leftKneeRotX;
  out.leftAnkleRotX = leftAnkleRotX;
  out.rightKneeRotX = rightKneeRotX;
  out.rightAnkleRotX = rightAnkleRotX;
  out.leftElbowRotX = leftElbowRotX;
  out.rightElbowRotX = rightElbowRotX;

  out.plumeRot.x =
    -0.18 - Math.min(0.32, speedNorm * 0.26) - input.surgeY * 0.12 + Math.cos(phaseTime * 4.5) * 0.08;
  out.plumeRot.y = Math.sin(phaseTime * 3.1) * 0.08;
  out.plumeRot.z = Math.sin(phaseTime * 5.8) * 0.14 - counterRoll * 0.3;

  out.capeRotX =
    0.18 + Math.min(0.48, speedNorm * 0.38) + Math.min(0.35, input.surgeY * 0.22) + Math.sin(phaseTime * 5.2) * 0.07;
  out.capeRotZ = -counterRoll * 0.45 + Math.sin(phaseTime * 3.9) * 0.06;

  out.face.eyeYaw = eyeYaw;
  out.face.eyePitch = eyePitch;
  out.face.eyelidOpen = eyelidOpen;
  out.face.browHeight = browHeight;
  out.face.browAnger = browAnger;
  out.face.jawOpen = jawOpen;
  out.face.lipSmile = lipSmile;
  out.face.lipStretch = lipStretch;

  return out;
}

export function solveCharacterPose(input: CharacterKinematicsInput): CharacterPoseSolution {
  return solveCharacterPoseInto(input, createPoseScratch());
}

function lerpEuler(a: JointEulerPose, b: JointEulerPose, t: number): void {
  a.x += (b.x - a.x) * t;
  a.y += (b.y - a.y) * t;
  a.z += (b.z - a.z) * t;
}

export function blendCharacterPoseInPlace(
  current: CharacterPoseSolution,
  target: CharacterPoseSolution,
  alpha: number,
): CharacterPoseSolution {
  const t = clamp(alpha, 0, 1);
  current.hipsPosY += (target.hipsPosY - current.hipsPosY) * t;
  current.hipsPosZ += (target.hipsPosZ - current.hipsPosZ) * t;
  lerpEuler(current.hipsRot, target.hipsRot, t);
  lerpEuler(current.lowerSpineRot, target.lowerSpineRot, t);
  lerpEuler(current.upperTorsoRot, target.upperTorsoRot, t);
  lerpEuler(current.neckRot, target.neckRot, t);
  lerpEuler(current.headRot, target.headRot, t);

  lerpEuler(current.leftHipRot, target.leftHipRot, t);
  current.leftKneeRotX += (target.leftKneeRotX - current.leftKneeRotX) * t;
  current.leftAnkleRotX += (target.leftAnkleRotX - current.leftAnkleRotX) * t;

  lerpEuler(current.rightHipRot, target.rightHipRot, t);
  current.rightKneeRotX += (target.rightKneeRotX - current.rightKneeRotX) * t;
  current.rightAnkleRotX += (target.rightAnkleRotX - current.rightAnkleRotX) * t;

  lerpEuler(current.leftShoulderRot, target.leftShoulderRot, t);
  current.leftElbowRotX += (target.leftElbowRotX - current.leftElbowRotX) * t;
  lerpEuler(current.rightShoulderRot, target.rightShoulderRot, t);
  current.rightElbowRotX += (target.rightElbowRotX - current.rightElbowRotX) * t;

  lerpEuler(current.leftHand.wrist, target.leftHand.wrist, t);
  current.leftHand.thumbCurl += (target.leftHand.thumbCurl - current.leftHand.thumbCurl) * t;
  current.leftHand.indexCurl += (target.leftHand.indexCurl - current.leftHand.indexCurl) * t;
  current.leftHand.fingersCurl += (target.leftHand.fingersCurl - current.leftHand.fingersCurl) * t;

  lerpEuler(current.rightHand.wrist, target.rightHand.wrist, t);
  current.rightHand.thumbCurl += (target.rightHand.thumbCurl - current.rightHand.thumbCurl) * t;
  current.rightHand.indexCurl += (target.rightHand.indexCurl - current.rightHand.indexCurl) * t;
  current.rightHand.fingersCurl += (target.rightHand.fingersCurl - current.rightHand.fingersCurl) * t;

  lerpEuler(current.plumeRot, target.plumeRot, t);
  current.capeRotX += (target.capeRotX - current.capeRotX) * t;
  current.capeRotZ += (target.capeRotZ - current.capeRotZ) * t;

  current.face.eyeYaw += (target.face.eyeYaw - current.face.eyeYaw) * t;
  current.face.eyePitch += (target.face.eyePitch - current.face.eyePitch) * t;
  current.face.eyelidOpen = target.face.eyelidOpen; // Keep sharp blink closure crisp
  current.face.browHeight += (target.face.browHeight - current.face.browHeight) * t;
  current.face.browAnger += (target.face.browAnger - current.face.browAnger) * t;
  current.face.jawOpen += (target.face.jawOpen - current.face.jawOpen) * t;
  current.face.lipSmile += (target.face.lipSmile - current.face.lipSmile) * t;
  current.face.lipStretch += (target.face.lipStretch - current.face.lipStretch) * t;

  return current;
}

