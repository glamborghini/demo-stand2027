// Alchemy AlfyLoop.motion.ts, revision 0813e8ec37793708639487c8ca0ec7bd19168d95.
const points = (values) => values.map(([x, y]) => ({ x, y }));
const shape0 = {
  v: points([[63.993, 9.444], [-39.61, -33.483], [-0.609, -52.483], [-35.487, 39.914], [37.39, -33.483], [-61.11, 8.017]]),
  i: points([[-4.126, -41.175], [5.947, 34.495], [-13.501, -19], [-13.73, -30.788], [36.541, 38.925], [-9.328, -35.826]]),
  o: points([[3.695, 36.877], [-5, -29], [28.117, 39.569], [16.56, 37.135], [-23, -24.5], [10.307, 39.586]])
};
const shape1 = {
  v: points([[57.131, 37.948], [-22.87, -32.045], [21.631, -53.053], [-46.369, 46.948], [65.631, -15.553], [-61.869, -20.553]]),
  i: points([[47, -45.5], [5.947, 34.495], [-13.501, -19], [41.656, 35.581], [-20.518, -49.289], [-5.168, 53.398]]),
  o: points([[-33.768, 32.691], [-5, -29], [28.117, 39.569], [-48, -41], [18.942, 45.5], [4.5, -46.5]])
};
const LOOP_SHAPE_KEYFRAMES = [
  { start: 0, end: 120, left: shape0, right: shape1, easing: [0.333, 0, 0.667, 1] },
  { start: 120, end: 240, left: shape1, right: shape0, easing: [0.333, 0, 0.667, 1] }
];
const LOOP_TIMELINE = { middleFrame: 120, outPoint: 240, offsetDegrees: 610 };
const TRIM_EASING = [0.333, 0, 0.667, 1];
const ROTATION_EASING = [0.167, 0.167, 0.833, 0.833];
const LOOP_LAYER = {
  position: { x: 128.29, y: 128.391 },
  anchor: { x: 67.5, y: 59 },
  groupPosition: { x: 66, y: 66.49 }
};
const SAMPLES_PER_CURVE = 32;
const EPSILON = 1e-4;
const LOOP_START_RGB = [255, 99, 249];
const LOOP_END_RGB = [255, 1, 3];
function clamp(value, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}
function cubicBezierY(progress, x1, y1, x2, y2) {
  const target = clamp(progress);
  let t = target;
  for (let index = 0; index < 8; index += 1) {
    const inverse2 = 1 - t;
    const x = 3 * inverse2 * inverse2 * t * x1 + 3 * inverse2 * t * t * x2 + t * t * t;
    const derivative = 3 * inverse2 * inverse2 * x1 + 6 * inverse2 * t * (x2 - x1) + 3 * t * t * (1 - x2);
    if (Math.abs(derivative) < 1e-7) break;
    t = clamp(t - (x - target) / derivative);
  }
  const inverse = 1 - t;
  return 3 * inverse * inverse * t * y1 + 3 * inverse * t * t * y2 + t * t * t;
}
function interpolate(left, right, progress) {
  return left + (right - left) * progress;
}
function interpolateShape(frame) {
  const boundedFrame = Math.min(LOOP_TIMELINE.outPoint - EPSILON, Math.max(0, frame));
  const interval = boundedFrame < LOOP_TIMELINE.middleFrame ? LOOP_SHAPE_KEYFRAMES[0] : LOOP_SHAPE_KEYFRAMES[1];
  const localProgress = (boundedFrame - interval.start) / (interval.end - interval.start);
  const easedProgress = cubicBezierY(localProgress, ...interval.easing);
  return {
    v: interval.left.v.map((point, index) => ({ x: interpolate(point.x, interval.right.v[index].x, easedProgress), y: interpolate(point.y, interval.right.v[index].y, easedProgress) })),
    i: interval.left.i.map((point, index) => ({ x: interpolate(point.x, interval.right.i[index].x, easedProgress), y: interpolate(point.y, interval.right.i[index].y, easedProgress) })),
    o: interval.left.o.map((point, index) => ({ x: interpolate(point.x, interval.right.o[index].x, easedProgress), y: interpolate(point.y, interval.right.o[index].y, easedProgress) }))
  };
}
function transformPoint(point, rotation) {
  const groupPoint = { x: point.x + LOOP_LAYER.groupPosition.x, y: point.y + LOOP_LAYER.groupPosition.y };
  const relative = { x: groupPoint.x - LOOP_LAYER.anchor.x, y: groupPoint.y - LOOP_LAYER.anchor.y };
  const angle = rotation * Math.PI / 180;
  return {
    x: LOOP_LAYER.position.x + relative.x * Math.cos(angle) - relative.y * Math.sin(angle),
    y: LOOP_LAYER.position.y + relative.x * Math.sin(angle) + relative.y * Math.cos(angle)
  };
}
function cubicPoint(p0, p1, p2, p3, t) {
  const inverse = 1 - t;
  return {
    x: inverse ** 3 * p0.x + 3 * inverse ** 2 * t * p1.x + 3 * inverse * t ** 2 * p2.x + t ** 3 * p3.x,
    y: inverse ** 3 * p0.y + 3 * inverse ** 2 * t * p1.y + 3 * inverse * t ** 2 * p2.y + t ** 3 * p3.y
  };
}
function distance(left, right) {
  return Math.hypot(right.x - left.x, right.y - left.y);
}
function sourcePath(frame, rotation) {
  const shape = interpolateShape(frame);
  const points2 = [];
  for (let segment = 0; segment < shape.v.length; segment += 1) {
    const next = (segment + 1) % shape.v.length;
    const p0 = shape.v[segment];
    const p1 = { x: p0.x + shape.o[segment].x, y: p0.y + shape.o[segment].y };
    const p2 = { x: shape.v[next].x + shape.i[next].x, y: shape.v[next].y + shape.i[next].y };
    const p3 = shape.v[next];
    for (let sample = 0; sample < SAMPLES_PER_CURVE; sample += 1) {
      points2.push(transformPoint(cubicPoint(p0, p1, p2, p3, sample / SAMPLES_PER_CURVE), rotation));
    }
  }
  return points2;
}
function createMeasuredPath(points2) {
  const lengths = [0];
  let total = 0;
  for (let index = 1; index <= points2.length; index += 1) {
    total += distance(points2[index - 1], points2[index % points2.length]);
    lengths.push(total);
  }
  return { points: points2, lengths, total };
}
function pointAt(measured, rawDistance) {
  const target = (rawDistance % measured.total + measured.total) % measured.total;
  let edge = 0;
  while (edge < measured.points.length - 1 && measured.lengths[edge + 1] < target) edge += 1;
  const start = measured.points[edge];
  const end = measured.points[(edge + 1) % measured.points.length];
  const edgeStart = measured.lengths[edge];
  const edgeLength = measured.lengths[edge + 1] - edgeStart;
  const progress = edgeLength < EPSILON ? 0 : (target - edgeStart) / edgeLength;
  return { x: interpolate(start.x, end.x, progress), y: interpolate(start.y, end.y, progress) };
}
function colorAt(progress) {
  const value = clamp(progress);
  const channels = LOOP_START_RGB.map((channel, index) => Math.round(interpolate(channel, LOOP_END_RGB[index], value)));
  return `#${channels.map((channel) => channel.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}
function pathData(start, end) {
  return `M ${start.x.toFixed(3)} ${start.y.toFixed(3)} L ${end.x.toFixed(3)} ${end.y.toFixed(3)}`;
}
function buildLoopFrame(phase) {
  const boundedPhase = (phase % 1 + 1) % 1;
  const frame = boundedPhase * LOOP_TIMELINE.outPoint;
  const globalProgress = cubicBezierY(boundedPhase, ...ROTATION_EASING);
  const start = frame < LOOP_TIMELINE.middleFrame ? 0 : cubicBezierY((frame - LOOP_TIMELINE.middleFrame) / LOOP_TIMELINE.middleFrame, ...TRIM_EASING) * 30;
  const end = frame < LOOP_TIMELINE.middleFrame ? interpolate(20, 50, cubicBezierY(frame / LOOP_TIMELINE.middleFrame, ...TRIM_EASING)) : 50;
  const rotation = globalProgress * 360;
  const measured = createMeasuredPath(sourcePath(frame, rotation));
  const startDistance = ((start / 100 + globalProgress * LOOP_TIMELINE.offsetDegrees / 360) % 1 + 1) % 1 * measured.total;
  const visibleLength = Math.max(EPSILON, (end - start) / 100 * measured.total);
  const strokes = [];
  let cursor = 0;
  while (cursor < visibleLength - EPSILON) {
    const absolute = (startDistance + cursor) % measured.total;
    const edgeEnd = measured.lengths.find((length) => length > absolute + EPSILON) ?? measured.total;
    const pieceLength = Math.min(visibleLength - cursor, Math.max(EPSILON, edgeEnd - absolute));
    const from = pointAt(measured, absolute);
    const to = pointAt(measured, absolute + pieceLength);
    strokes.push({
      d: pathData(from, to),
      start: colorAt(cursor / visibleLength),
      end: colorAt((cursor + pieceLength) / visibleLength),
      capStart: cursor < EPSILON,
      capEnd: cursor + pieceLength >= visibleLength - EPSILON
    });
    cursor += pieceLength;
  }
  return { strokes };
}
const LOOP_MAX_STROKES = 6 * SAMPLES_PER_CURVE + 2;
const LOOP_DEFAULTS = { duration: 4, strokeWidth: 16 };
export {
  LOOP_DEFAULTS,
  LOOP_MAX_STROKES,
  buildLoopFrame
};
