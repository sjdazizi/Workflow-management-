/* Voice → text through a cloud speech model (for languages the phone itself
 * can't recognise, e.g. Persian on iPhone). The app records audio itself
 * (16 kHz mono WAV) and sends it to the provider the user picked, with the
 * user's own API key, which is kept only in this browser's localStorage
 * (never in backups or in the repository). */
(function () {
  'use strict';
  var LS_P = 'olaviat.voice.provider', LS_K = 'olaviat.voice.key';
  var GEMINI_MODELS = ['gemini-flash-latest', 'gemini-2.5-flash'];
  var OPENAI_MODELS = ['gpt-4o-transcribe', 'whisper-1'];
  var MAX_SECONDS = 90;

  function get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function set(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { /* private mode */ } }
  function provider() { return get(LS_P); }
  function key() { return get(LS_K); }
  function configured() { return !!(provider() && key() && canRecord()); }
  function canRecord() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && (window.AudioContext || window.webkitAudioContext));
  }

  /* ---------- recording ---------- */
  // Must be called from a tap (iOS only lets audio start inside a user gesture).
  function record() {
    var AC = window.AudioContext || window.webkitAudioContext;
    var ctx = new AC();
    if (ctx.resume) ctx.resume();
    var chunks = [], stream = null, proc = null, src = null, mute = null, stopped = false, timer = null;
    var onAuto = null;
    var ready = navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } })
      .then(function (s) {
        stream = s;
        if (stopped) { cleanup(); return; }
        src = ctx.createMediaStreamSource(s);
        proc = ctx.createScriptProcessor(4096, 1, 1);
        mute = ctx.createGain(); mute.gain.value = 0;
        proc.onaudioprocess = function (e) { if (!stopped) chunks.push(new Float32Array(e.inputBuffer.getChannelData(0))); };
        src.connect(proc); proc.connect(mute); mute.connect(ctx.destination);
        timer = setTimeout(function () { if (onAuto) onAuto(); }, MAX_SECONDS * 1000);
      });
    function cleanup() {
      clearTimeout(timer);
      try { if (src) src.disconnect(); if (proc) proc.disconnect(); if (mute) mute.disconnect(); } catch (e) { /* ignore */ }
      if (stream) stream.getTracks().forEach(function (tr) { tr.stop(); });
      try { ctx.close(); } catch (e) { /* ignore */ }
    }
    return {
      ready: ready,
      onAutoStop: function (fn) { onAuto = fn; },
      cancel: function () { stopped = true; cleanup(); },
      // resolves with a WAV Blob (or null if nothing was recorded)
      stop: function () {
        return ready.then(function () {
          stopped = true;
          var rate = ctx.sampleRate;
          cleanup();
          var len = chunks.reduce(function (n, c) { return n + c.length; }, 0);
          if (len < rate * 0.4) return null; // under ~0.4 s
          var all = new Float32Array(len), o = 0;
          chunks.forEach(function (c) { all.set(c, o); o += c.length; });
          return wav(downsample(all, rate, 16000), 16000);
        });
      }
    };
  }
  function downsample(buf, from, to) {
    if (from <= to) return buf;
    var ratio = from / to, out = new Float32Array(Math.floor(buf.length / ratio));
    for (var i = 0; i < out.length; i++) {
      var a = Math.floor(i * ratio), b = Math.min(buf.length, Math.floor((i + 1) * ratio)), s = 0;
      for (var j = a; j < b; j++) s += buf[j];
      out[i] = s / Math.max(1, b - a);
    }
    return out;
  }
  function wav(samples, rate) {
    var b = new ArrayBuffer(44 + samples.length * 2), v = new DataView(b);
    function str(o, s) { for (var i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); }
    str(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); str(8, 'WAVE');
    str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    str(36, 'data'); v.setUint32(40, samples.length * 2, true);
    for (var i = 0, o = 44; i < samples.length; i++, o += 2) {
      var x = Math.max(-1, Math.min(1, samples[i]));
      v.setInt16(o, x < 0 ? x * 0x8000 : x * 0x7fff, true);
    }
    return new Blob([b], { type: 'audio/wav' });
  }
  function b64(blob) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { res(String(r.result).split(',')[1]); };
      r.onerror = function () { rej(r.error); };
      r.readAsDataURL(blob);
    });
  }

  /* ---------- providers ---------- */
  // fetch() that retries once on a network failure ("Load failed" in Safari) and tags it
  function net(url, opts) {
    return fetch(url, opts).catch(function () {
      return new Promise(function (r) { setTimeout(r, 800); }).then(function () { return fetch(url, opts); });
    }).catch(function (e) { var err = new Error(e && e.message || 'network'); err.network = true; throw err; });
  }
  function apiError(res) {
    return res.text().then(function (txt) {
      var msg = txt;
      try { var j = JSON.parse(txt); msg = (j.error && (j.error.message || j.error.status)) || txt; } catch (e) { /* not JSON */ }
      var err = new Error(String(msg).slice(0, 200)); err.status = res.status; throw err;
    });
  }
  function gemini(blob, lang, k) {
    var prompt = 'Transcribe this voice note exactly as spoken. The speaker is most likely speaking ' +
      (lang === 'fa' ? 'Persian (Farsi); write it in Persian script' : 'English') +
      '. Output only the transcript text, with no quotes, notes or translation. If nothing is said, output nothing.';
    return b64(blob).then(function (data) {
      var body = JSON.stringify({
        contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: 'audio/wav', data: data } }] }],
        generationConfig: { temperature: 0 }
      });
      function attempt(i) {
        return net('https://generativelanguage.googleapis.com/v1beta/models/' + GEMINI_MODELS[i] + ':generateContent', {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': k }, body: body
        }).then(function (res) {
          if (res.status === 404 && i + 1 < GEMINI_MODELS.length) return attempt(i + 1);
          if (!res.ok) return apiError(res);
          return res.json().then(function (j) {
            var parts = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
            return parts.map(function (p) { return p.text || ''; }).join('').trim();
          });
        });
      }
      return attempt(0);
    });
  }
  function openai(blob, lang, k) {
    function attempt(i) {
      var fd = new FormData();
      fd.append('file', blob, 'voice.wav');
      fd.append('model', OPENAI_MODELS[i]);
      fd.append('language', lang === 'fa' ? 'fa' : 'en');
      return net('https://api.openai.com/v1/audio/transcriptions', {
        method: 'POST', headers: { Authorization: 'Bearer ' + k }, body: fd
      }).then(function (res) {
        if ((res.status === 404 || res.status === 400) && i + 1 < OPENAI_MODELS.length) {
          return res.clone().text().then(function (txt) { return /model/i.test(txt) ? attempt(i + 1) : apiError(res); });
        }
        if (!res.ok) return apiError(res);
        return res.json().then(function (j) { return String(j.text || '').trim(); });
      });
    }
    return attempt(0);
  }
  function transcribe(blob, lang) {
    var p = provider(), k = key();
    if (p === 'gemini') return gemini(blob, lang, k);
    if (p === 'openai') return openai(blob, lang, k);
    return Promise.reject(new Error('no provider'));
  }
  // Quick check that the key works (no audio sent).
  function test(p, k) {
    if (p === 'gemini') {
      var body = JSON.stringify({ contents: [{ parts: [{ text: 'Reply with: ok' }] }], generationConfig: { temperature: 0, maxOutputTokens: 5 } });
      var attempt = function (i) {
        return net('https://generativelanguage.googleapis.com/v1beta/models/' + GEMINI_MODELS[i] + ':generateContent', {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': k }, body: body
        }).then(function (res) {
          if (res.status === 404 && i + 1 < GEMINI_MODELS.length) return attempt(i + 1);
          return res.ok ? true : apiError(res);
        });
      };
      return attempt(0);
    }
    return net('https://api.openai.com/v1/models', { headers: { Authorization: 'Bearer ' + k } })
      .then(function (res) { return res.ok ? true : apiError(res); });
  }

  self.Voice = {
    provider: provider, key: key, configured: configured, canRecord: canRecord,
    setProvider: function (v) { set(LS_P, v); }, setKey: function (v) { set(LS_K, String(v || '').trim()); },
    record: record, transcribe: transcribe, test: test
  };
})();
