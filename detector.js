// 공부 판정 엔진 (웹캠)
// - 영상은 이 기기 안에서만 분석하며 어디에도 저장하거나 전송하지 않습니다.
// - MediaPipe Face Landmarker: 얼굴 유무, 눈 감김(blendshape), 고개 각도
// - MediaPipe Object Detector(EfficientDet-Lite0, COCO): 'cell phone' 감지
import { FilesetResolver, FaceLandmarker, ObjectDetector } from './vendor/vision_bundle.mjs';

const BASE = new URL('.', import.meta.url).href;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const median = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };

// 판정 기준 (초기값. 실제 사용자 데이터로 조정해야 합니다)
export const RULES = {
  faceIntervalMs: 250,      // 얼굴 분석 주기 (초당 4회)
  phoneIntervalMs: 1000,    // 폰 감지 주기 (초당 1회)
  awayAfterMs: 6000,        // 얼굴이 이 시간 이상 안 보이면 자리 비움
  closedRunMs: 30000,       // 눈 감김이 이 시간 이상 이어지면 졸음 (30초)
  perclosWindowMs: 120000,  // 졸음 판단용 관찰 구간 (2분)
  perclosLimit: 0.5,        // 관찰 구간 중 눈 감긴 비율이 이 값 이상이면 졸음 (2분 중 1분)
  phoneHits: 2,             // 최근 3번 검사 중 몇 번 폰이 보여야 폰 사용으로 볼지
  phoneScore: 0.4,
  enterMs: 1500,            // 새 상태가 이 시간 유지되어야 전환 (깜빡임 방지)
  returnMs: 2000,           // 공부 중으로 돌아올 때 필요한 유지 시간
  calibrateMs: 5000,
};

export async function createEngine({ onStatus = () => {} } = {}) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('이 브라우저는 카메라를 지원하지 않아요.');
  onStatus('카메라 권한을 요청하고 있어요');
  const video = document.createElement('video');
  video.playsInline = true; video.muted = true; video.autoplay = true;
  video.setAttribute('playsinline', '');
  let stream = null;
  async function openCamera() {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
    video.srcObject = stream;
    await video.play().catch(() => {});
  }
  await openCamera();

  onStatus('AI 모델을 불러오고 있어요 (처음 한 번은 수십 초 걸릴 수 있어요)');
  const fileset = await FilesetResolver.forVisionTasks(BASE + 'vendor/wasm');
  async function make(Cls, o) {
    try { return await Cls.createFromOptions(fileset, { ...o, baseOptions: { ...o.baseOptions, delegate: 'GPU' } }); }
    catch (e) { return await Cls.createFromOptions(fileset, { ...o, baseOptions: { ...o.baseOptions, delegate: 'CPU' } }); }
  }
  const face = await make(FaceLandmarker, {
    baseOptions: { modelAssetPath: BASE + 'models/face_landmarker.task' },
    runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true,
  });
  const obj = await make(ObjectDetector, {
    baseOptions: { modelAssetPath: BASE + 'models/efficientdet_lite0.tflite' },
    runningMode: 'VIDEO', scoreThreshold: 0.3, maxResults: 3, categoryAllowlist: ['cell phone'],
  });

  const listeners = new Set();
  let samples = [];            // 최근 판정 표본
  let phoneHist = [];
  let lastFaceT = performance.now(), lastPhoneT = 0, lastTs = 0;
  let closedSince = 0;
  let base = null;             // 캘리브레이션 기준값
  let calib = null;            // 캘리브레이션 진행 상태
  let state = 'calibrating', cand = null, candSince = 0;
  let last = {};
  let timer = null;

  function ts() { const t = performance.now(); lastTs = Math.max(t, lastTs + 1); return lastTs; }

  function sample() {
    if (video.readyState < 2 || !video.videoWidth) return;
    const now = performance.now();
    const s = { t: now, face: false, eye: 0, pitch: 0, yaw: 0 };
    let r;
    try { r = face.detectForVideo(video, ts()); } catch (e) { return; }
    if (r.faceLandmarks && r.faceLandmarks.length) {
      s.face = true; lastFaceT = now;
      const cats = (r.faceBlendshapes && r.faceBlendshapes[0] && r.faceBlendshapes[0].categories) || [];
      const g = n => { const c = cats.find(c => c.categoryName === n); return c ? c.score : 0; };
      s.eye = (g('eyeBlinkLeft') + g('eyeBlinkRight')) / 2;
      const m = r.facialTransformationMatrixes && r.facialTransformationMatrixes[0] && r.facialTransformationMatrixes[0].data;
      if (m) { s.pitch = Math.atan2(m[6], m[10]) * 57.3; s.yaw = Math.asin(clamp(-m[2], -1, 1)) * 57.3; }
    }
    if (now - lastPhoneT >= RULES.phoneIntervalMs) {
      lastPhoneT = now;
      let held = false, best = 0;
      try {
        const d = obj.detectForVideo(video, ts());
        for (const x of d.detections || []) {
          const c = x.categories && x.categories[0]; if (!c || c.score < RULES.phoneScore) continue;
          const b = x.boundingBox, cy = (b.originY + b.height / 2) / video.videoHeight;
          best = Math.max(best, c.score);
          // 화면 맨 아래(책상 위에 놓인 폰일 가능성)는 제외하고, 들고 있는 높이만 센다
          if (cy < 0.8) held = true;
        }
      } catch (e) {}
      phoneHist.push(held); if (phoneHist.length > 3) phoneHist.shift();
      s.phoneScore = best;
    }
    samples.push(s);
    while (samples.length && samples[0].t < now - RULES.perclosWindowMs) samples.shift();

    if (calib) {
      // 얼굴이 처음 보인 순간부터 5초를 센다 (모델 예열 시간 제외)
      if (s.face) { calib.list.push(s); if (!calib.start) calib.start = now; }
      const p = calib.start ? Math.min(1, (now - calib.start) / RULES.calibrateMs) : 0;
      calib.onProgress && calib.onProgress(p);
      // 느린 기기에서는 표본이 덜 모일 수 있어 최대 12초까지 더 기다린다
      if (calib.start && now - calib.start >= RULES.calibrateMs && (calib.list.length >= 8 || now - calib.start >= 12000)) finishCalib();
      else if (!calib.start && now - calib.asked > 15000) finishCalib();
      last = { state: 'calibrating', face: s.face, eye: s.eye };
      return emit(s);
    }
    if (!base) { last = { state: 'calibrating', face: s.face, eye: s.eye }; return emit(s); }

    // 눈 감김 기준: 캘리브레이션 때 책을 보던 평소 값 + 여유
    const thr = base ? clamp(base.eye + 0.3, 0.5, 0.88) : 0.6;
    const closed = s.face && s.eye > thr;
    if (closed) { if (!closedSince) closedSince = now; } else closedSince = 0;
    const faceS = samples.filter(x => x.face);
    const perclos = faceS.length >= 160 ? faceS.filter(x => x.eye > thr).length / faceS.length : 0;
    const phoneNow = phoneHist.filter(Boolean).length >= RULES.phoneHits;
    const noFace = now - lastFaceT;

    let raw = 'study', reason = '';
    if (noFace > RULES.awayAfterMs) { raw = 'away'; reason = '얼굴이 보이지 않아요'; }
    else if (phoneNow) { raw = 'phone'; reason = '손에 든 휴대폰이 보여요'; }
    else if ((closedSince && now - closedSince > RULES.closedRunMs) || perclos >= RULES.perclosLimit) { raw = 'drowsy'; reason = closedSince ? '눈을 감은 상태가 이어지고 있어요' : '최근 2분 동안 눈 감긴 시간이 길어요'; }

    if (raw === state) cand = null;
    else {
      if (cand !== raw) { cand = raw; candSince = now; }
      const need = raw === 'study' ? RULES.returnMs : RULES.enterMs;
      if (now - candSince >= need) { state = raw; cand = null; }
    }
    last = { state, raw, reason, face: s.face, eye: s.eye, thr, perclos, phone: phoneNow, phoneScore: s.phoneScore, pitch: s.pitch, yaw: s.yaw, noFace };
    emit(s);
  }
  function emit() { for (const f of listeners) f(api.info()); }

  function finishCalib() {
    const c = calib; calib = null;
    if (c.list.length < 8) { state = 'calibrating'; base = null; c.reject(new Error('얼굴이 잘 보이지 않아요. 카메라가 얼굴과 책상을 함께 비추도록 위치를 조정해 주세요.')); return; }
    base = { eye: median(c.list.map(x => x.eye)), pitch: median(c.list.map(x => x.pitch)), yaw: median(c.list.map(x => x.yaw)) };
    state = 'study'; cand = null; samples = []; closedSince = 0; lastFaceT = performance.now();
    c.resolve(base);
  }

  const api = {
    video,
    get state() { return state; },
    info() { return { state: calib ? 'calibrating' : state, ...last, base, calibrating: !!calib }; },
    onChange(f) { listeners.add(f); return () => listeners.delete(f); },
    start() { if (!timer) timer = setInterval(sample, RULES.faceIntervalMs); },
    calibrate(onProgress) {
      return new Promise((resolve, reject) => { state = 'calibrating'; calib = { asked: performance.now(), start: 0, list: [], resolve, reject, onProgress }; });
    },
    async ensureCamera() {
      const tr = stream && stream.getVideoTracks()[0];
      if (!tr || tr.readyState === 'ended' || tr.muted) { try { stream && stream.getTracks().forEach(t => t.stop()); await openCamera(); } catch (e) {} }
      lastFaceT = performance.now();
    },
    stop() {
      clearInterval(timer); timer = null;
      if (stream) stream.getTracks().forEach(t => t.stop());
      try { face.close(); obj.close(); } catch (e) {}
      listeners.clear();
    },
  };
  return api;
}
