// Camera frames stay in this tab. Load the runtime and model only on request.
function createHands(video, status, move) {
  const cdn = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
  const model = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
  let session = null;

  function stop() {
    const old = session;
    if (!old) return;
    session = null;
    cancelAnimationFrame(old.frame);
    old.stream?.getTracks().forEach(track => track.stop());
    video.srcObject = null;
    old.detector?.close();
    status('Camera off');
  }

  async function start() {
    stop();
    const run = session = {};
    let lastMessage;
    function say(message) {
      if (session === run && lastMessage !== message) status(lastMessage = message);
    }
    function fail(message) {
      if (session !== run) return;
      stop();
      status(message);
    }
    let origin, candidate, since, armed = false, lastSeen = -Infinity;
    function pose(points, now) {
      const width = video.videoWidth, height = video.videoHeight;
      const distance = (a,b) => Math.hypot((points[a].x-points[b].x)*width,(points[a].y-points[b].y)*height);
      // Require three extended fingers. A closed hand pauses travel.
      if (!points || [8,12,16,20].filter(i => distance(i,0) > 1.12*distance(i-2,0)).length < 3) {
        candidate = null;
        armed = false;
        if (now - lastSeen > 900) origin = null;
        say('Show an open palm in the center');
        return;
      }
      lastSeen = now;
      const x = (points[0].x + points[9].x)/2;
      const y = (points[0].y + points[9].y)/2;
      const scale = (distance(0,9)+distance(5,17))/2;
      if (!origin) {
        if (Math.abs(x-.5) > .14 || Math.abs(y-.5) > .16 || scale < .075*Math.min(width,height)) {
          candidate = null;
          say('Center your palm and fill half the frame');
          return;
        }
        if (!candidate || Math.hypot(x-candidate.x,y-candidate.y) > .04 || Math.abs(scale/candidate.scale-1) > .12) {
          candidate = {x,y,scale};
          since = now;
        }
        say('Hold still to center');
        if (now-since >= 550) {
          origin = candidate;
          candidate = null;
          armed = true;
          say('Ready · move palm, then return');
        }
        return;
      }
      // Mirror camera X for a selfie view. Positive depth means closer.
      const delta = [(origin.x-x)/.17,(origin.y-y)/.17,Math.log(scale/origin.scale)/.26];
      const magnitude = Math.max(...delta.map(Math.abs));
      if (magnitude < .48) armed = true;
      if (!armed || magnitude < 1) {
        candidate = null;
        say(armed ? 'Ready · move palm, then return' : 'Return palm to center');
        return;
      }
      const axis = delta.findIndex(v => Math.abs(v) === magnitude);
      const sign = Math.sign(delta[axis]);
      const label = [['left','right'],['down','up'],['back','forward']][axis][sign > 0 ? 1 : 0];
      if (candidate !== label) {
        candidate = label;
        since = now;
        say('Hold · ' + label);
      } else if (now-since >= 140) {
        armed = false;
        candidate = null;
        say('Return palm to center');
        move(axis,sign);
      }
    }
    let previous = -1, sampled = -Infinity;
    function tick(now) {
      if (session !== run) return;
      if (video.readyState >= 2 && video.currentTime !== previous && now-sampled > 60) {
        sampled = now;
        previous = video.currentTime;
        try {
          pose(run.detector.detectForVideo(video,now).landmarks[0],now);
        } catch {
          fail('Tracking interrupted · restart camera or use buttons');
          return;
        }
      }
      if (session === run) run.frame = requestAnimationFrame(tick);
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      fail('Camera needs HTTPS and a supported browser · use buttons');
      return false;
    }
    try {
      say('Allow camera access');
      const stream = await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:640},height:{ideal:480}}});
      if (session !== run) {
        stream.getTracks().forEach(track => track.stop());
        return false;
      }
      run.stream = stream;
      stream.getVideoTracks()[0].onended = () => fail('Camera disconnected · use buttons');
      video.muted = true;
      video.playsInline = true;
      video.srcObject = stream;
      await video.play();
      if (session !== run) return false;
      say('Loading hand model…');
      const {FilesetResolver, HandLandmarker} = await import(cdn+'/vision_bundle.mjs');
      const files = await FilesetResolver.forVisionTasks(cdn+'/wasm');
      if (session !== run) return false;
      const detector = await HandLandmarker.createFromOptions(files,{
        baseOptions:{modelAssetPath:model}, runningMode:'VIDEO', numHands:1,
        minHandDetectionConfidence:.6, minHandPresenceConfidence:.6
      });
      if (session !== run) {
        detector.close();
        return false;
      }
      run.detector = detector;
      run.frame = requestAnimationFrame(tick);
      return true;
    } catch (error) {
      fail(error.name === 'NotAllowedError' ? 'Camera permission denied · use buttons' :
        run.stream ? 'Hand model unavailable · check connection or use buttons' : 'Camera unavailable · use buttons');
      return false;
    }
  }
  window.addEventListener('pagehide',stop);
  document.addEventListener('visibilitychange',() => { if (document.hidden) stop(); });
  return {start,stop};
}
