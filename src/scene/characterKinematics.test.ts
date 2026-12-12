import test from 'node:test';
import assert from 'node:assert/strict';
import {
  blendCharacterPoseInPlace,
  computeEyeBlinkOpenness,
  createPoseScratch,
  solveCharacterPose,
  solveCharacterPoseInto,
} from './characterKinematics';

const baseInput = {
  time: 1.2,
  mode: 'idleBrace' as const,
  speed: 6,
  wheelAngle: 0,
  turnInput: 0,
  shipRoll: 0,
  surgeY: 0,
  combatIntensity: 0.2,
  moraleRatio: 0.75,
  broadsideOrderProgress: 0,
  broadsideSide: 'both' as const,
  fencingProgress: 0,
  shootProgress: 0,
  seedOffset: 0,
};

test('walk and run modes produce alternating hip/knee gait and faster cadence on run', () => {
  const walkA = solveCharacterPose({ ...baseInput, mode: 'walk', time: 0.2 });
  const walkB = solveCharacterPose({ ...baseInput, mode: 'walk', time: 0.95 });
  assert.notEqual(Math.sign(walkA.leftHipRot.x), Math.sign(walkA.rightHipRot.x));
  assert.notEqual(walkA.leftKneeRotX, walkB.leftKneeRotX);

  const runPose = solveCharacterPose({ ...baseInput, mode: 'run', time: 0.25 });
  assert.ok(runPose.lowerSpineRot.x > walkA.lowerSpineRot.x, 'running leans forward more than walking');
  assert.ok(runPose.leftElbowRotX > walkA.leftElbowRotX, 'running pumps elbows tighter');
});

test('leaning and turning counter-balance ship roll and turn yaw naturally', () => {
  const leanPort = solveCharacterPose({ ...baseInput, shipRoll: 0.35, turnInput: 1 });
  const leanStbd = solveCharacterPose({ ...baseInput, shipRoll: -0.35, turnInput: -1 });
  assert.ok(leanPort.hipsRot.z < 0 && leanStbd.hipsRot.z > 0, 'hips counter-lean opposite to deck roll');
  assert.ok(leanPort.upperTorsoRot.y > 0 && leanStbd.upperTorsoRot.y < 0, 'torso turns with steering');
});

test('jumpFlight and high surgeY tuck knees and raise cape/arms into airborne balance', () => {
  const deck = solveCharacterPose({ ...baseInput, surgeY: 0 });
  const air = solveCharacterPose({ ...baseInput, mode: 'jumpFlight', surgeY: 1.3 });
  assert.ok(air.leftKneeRotX < deck.leftKneeRotX, 'airborne flight tucks knees');
  assert.ok(air.capeRotX > deck.capeRotX, 'airborne flight billows cape higher');
});

test('swim mode pitches prone, lifts airway head, cups fingers, and kicks alternating legs', () => {
  const swim = solveCharacterPose({ ...baseInput, mode: 'swim', time: 0.7 });
  assert.ok(swim.hipsRot.x < -1.0, 'swimmer body pitches horizontally');
  assert.ok(swim.neckRot.x > 0.5, 'swimmer lifts head to breathe');
  assert.ok(swim.leftHand.fingersCurl < 0.3, 'swimmer opens cupped fingers to paddle');
  assert.notEqual(Math.sign(swim.leftHipRot.x), Math.sign(swim.rightHipRot.x));
});

test('fencing lunge and flintlock shooting drive weapon arm, stance lunge, and trigger finger curl', () => {
  const fence = solveCharacterPose({ ...baseInput, mode: 'fencing', fencingProgress: 0.22, time: 0.16 });
  assert.ok(fence.hipsPosZ < 0, 'fencing lunge shifts weight forward toward bow');
  assert.ok(fence.rightHand.fingersCurl > 0.9, 'fencing clenches cutlass grip');

  const shootAim = solveCharacterPose({ ...baseInput, mode: 'shooting', shootProgress: 0.42, time: 0.4 });
  assert.equal(shootAim.leftHand.indexCurl, 1.0, 'index finger pulls flintlock trigger cleanly');
});

test('facial mimics compute natural blinks, eye gaze shifts, furrowed brows, and battle-cry jaw motion', () => {
  const openEye = computeEyeBlinkOpenness(1.0, 0);
  const closedBlink = computeEyeBlinkOpenness(0.06, 0);
  assert.equal(openEye, 1);
  assert.ok(closedBlink < 0.25, 'blink sharply closes eyelids during brief blink pulse');

  const shout = solveCharacterPose({
    ...baseInput,
    combatIntensity: 0.95,
    broadsideOrderProgress: 0.5,
    broadsideSide: 'port',
    time: 1.05,
  });
  assert.ok(shout.face.jawOpen > 0.15, 'broadside order opens jaw/lips to shout command');
  assert.ok(shout.face.browAnger > 0.7, 'combat furrows brows intensely');
  assert.ok(shout.face.eyeYaw < -0.15, 'eyes glance toward port broadside target');
  assert.ok(Math.abs(shout.face.lipStretch) > 0.01, 'lip stretch articulates mouth corners during battle cries');

  const rollLeft = solveCharacterPose({ ...baseInput, shipRoll: 0.35 });
  const rollRight = solveCharacterPose({ ...baseInput, shipRoll: -0.35 });
  assert.ok(rollLeft.headRot.z > rollRight.headRot.z, 'vestibulo-ocular stabilization counter-tilts head against deck roll');
});

test('solveCharacterPoseInto produces exact parity across reused scratch transitions', () => {
  const scratch = createPoseScratch();
  const modes = [
    { ...baseInput, mode: 'swim' as const, time: 0.7 },
    { ...baseInput, mode: 'fencing' as const, fencingProgress: 0.32, time: 1.5 },
    { ...baseInput, mode: 'shooting' as const, shootProgress: 0.5, time: 2.1 },
    { ...baseInput, mode: 'jumpFlight' as const, surgeY: 1.4, time: 2.6 },
    { ...baseInput, mode: 'run' as const, time: 3.1, shipRoll: 0.25, turnInput: -0.8 },
    { ...baseInput, mode: 'idleBrace' as const, time: 3.9, wheelAngle: 1.1 },
  ];
  for (const inp of modes) {
    const out = solveCharacterPoseInto(inp, scratch);
    assert.equal(out, scratch);
    assert.deepEqual(out, solveCharacterPose(inp));
  }
});

test('swim rescueHail raises arms overhead and opens jaw while blendCharacterPoseInPlace smooths transitions', () => {
  const calmSwim = solveCharacterPose({ ...baseInput, mode: 'swim', time: 0.5, rescueHail: false });
  const hailSwim = solveCharacterPose({ ...baseInput, mode: 'swim', time: 0.5, rescueHail: true });
  assert.ok(hailSwim.leftShoulderRot.x > 2.2, 'hailing castaway waves arms overhead');
  assert.ok(hailSwim.hipsRot.x > calmSwim.hipsRot.x, 'hailing castaway treads upright');
  assert.ok(hailSwim.face.jawOpen > calmSwim.face.jawOpen, 'hailing castaway shouts for rescue');

  const current = createPoseScratch();
  solveCharacterPoseInto({ ...baseInput, mode: 'idleBrace' }, current);
  const startArm = current.leftShoulderRot.x;
  blendCharacterPoseInPlace(current, hailSwim, 0.25);
  assert.ok(current.leftShoulderRot.x > startArm && current.leftShoulderRot.x < hailSwim.leftShoulderRot.x);
});

