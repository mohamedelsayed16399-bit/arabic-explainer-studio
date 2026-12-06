/* واجهة الاستوديو: النموذج، عرض المشاهد، المعاينة بالصوت، والتصدير. */
(function () {
  'use strict';

  const L = window.ExplainerLib;
  const $ = (id) => document.getElementById(id);

  const els = {
    form: $('topicForm'),
    topic: $('topic'),
    templateKind: $('templateKind'),
    buildBtn: $('buildBtn'),
    hint: $('formHint'),
    endpoint: $('llmEndpoint'),
    model: $('llmModel'),
    key: $('llmKey'),
    scriptCard: $('scriptCard'),
    sourceBadge: $('sourceBadge'),
    warnBox: $('warnBox'),
    metaLine: $('metaLine'),
    sceneList: $('sceneList'),
    exportJson: $('exportJson'),
    exportText: $('exportText'),
    previewCard: $('previewCard'),
    slide: $('slide'),
    slideTitle: $('slideTitle'),
    slideNarr: $('slideNarr'),
    slideVisual: $('slideVisual'),
    bar: $('bar'),
    prevBtn: $('prevBtn'),
    playBtn: $('playBtn'),
    nextBtn: $('nextBtn'),
    voiceSelect: $('voiceSelect'),
    voiceHint: $('voiceHint')
  };

  const hasSpeech = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  let arabicVoices = [];
  let chosenVoice = null;

  const state = {
    script: null,
    idx: 0,
    playing: false,
    run: 0, // يزيد مع كل تغيير، والأحداث القديمة تتجاهل نفسها
    timer: null
  };

  /* ---------- الأصوات ---------- */

  function loadVoices() {
    if (!hasSpeech) {
      els.voiceHint.textContent = 'المتصفح ده ما بيدعمش النطق. هتتعرض النصوص بس.';
      return;
    }
    const all = window.speechSynthesis.getVoices() || [];
    arabicVoices = all.filter((v) => /^ar/i.test(v.lang));
    els.voiceSelect.textContent = '';
    if (arabicVoices.length === 0) {
      chosenVoice = null;
      els.voiceHint.textContent = all.length
        ? 'مفيش صوت عربي على الجهاز ده. هتتعرض النصوص بس.'
        : 'جاري تحميل الأصوات...';
      return;
    }
    arabicVoices.forEach((v, i) => {
      const opt = document.createElement('option');
      opt.value = String(i);
      opt.textContent = `${v.name} (${v.lang})`;
      els.voiceSelect.appendChild(opt);
    });
    const egIndex = arabicVoices.findIndex((v) => /^ar[-_]EG/i.test(v.lang));
    const startIndex = egIndex >= 0 ? egIndex : 0;
    els.voiceSelect.value = String(startIndex);
    chosenVoice = arabicVoices[startIndex];
    els.voiceHint.textContent = '';
  }

  if (hasSpeech) {
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  } else {
    loadVoices();
  }

  els.voiceSelect.addEventListener('change', () => {
    chosenVoice = arabicVoices[Number(els.voiceSelect.value)] || null;
  });

  /* ---------- عرض السيناريو ---------- */

  function renderScript(script) {
    state.script = script;
    els.scriptCard.hidden = false;

    const isLLM = script.source === 'llm';
    els.sourceBadge.textContent = isLLM ? 'بالذكاء الاصطناعي' : 'بالقالب';
    els.sourceBadge.className = 'badge' + (isLLM ? ' llm' : '');

    if (script.warning) {
      els.warnBox.textContent = `الذكاء الاصطناعي ما اشتغلش. ${script.warning} اتعمل السيناريو بالقالب.`;
      els.warnBox.hidden = false;
    } else {
      els.warnBox.hidden = true;
      els.warnBox.textContent = '';
    }

    els.metaLine.textContent =
      `عدد المشاهد: ${script.scenes.length} · المدة التقريبية: ${script.totalSeconds} ثانية`;

    els.sceneList.textContent = '';
    script.scenes.forEach((s) => {
      const li = document.createElement('li');
      const t = document.createElement('div');
      t.className = 'st';
      t.textContent = s.title;
      const n = document.createElement('p');
      n.className = 'sn';
      n.textContent = s.narration;
      const v = document.createElement('p');
      v.className = 'sv';
      v.textContent = `على الشاشة: ${s.visual || '—'}`;
      const sec = document.createElement('div');
      sec.className = 'sec';
      sec.textContent = `${s.seconds} ثانية تقريباً`;
      li.append(t, n, v, sec);
      els.sceneList.appendChild(li);
    });

    els.previewCard.hidden = false;
    stopPlayback();
    goTo(0, false);
  }

  /* ---------- المعاينة ---------- */

  function showSlide() {
    const s = state.script.scenes[state.idx];
    const slide = els.slide;
    slide.classList.remove('in');
    void slide.offsetWidth; // لإعادة تشغيل الأنيميشن
    els.slideTitle.textContent = s.title;
    els.slideNarr.textContent = s.narration;
    els.slideVisual.textContent = s.visual ? `على الشاشة: ${s.visual}` : '';
    slide.classList.add('in');
    const total = state.script.scenes.length;
    els.bar.style.width = `${((state.idx + 1) / total) * 100}%`;
  }

  function goTo(i, keepPlaying) {
    const total = state.script.scenes.length;
    state.idx = Math.max(0, Math.min(total - 1, i));
    showSlide();
    if (keepPlaying && state.playing) speakCurrent();
  }

  function clearTimer() {
    if (state.timer) clearTimeout(state.timer);
    state.timer = null;
  }

  function setPlayLabel() {
    els.playBtn.textContent = state.playing ? 'إيقاف مؤقت' : 'تشغيل';
  }

  function stopPlayback() {
    state.playing = false;
    state.run++;
    clearTimer();
    if (hasSpeech) window.speechSynthesis.cancel();
    setPlayLabel();
  }

  function advanceFrom(runId) {
    if (runId !== state.run || !state.playing) return;
    clearTimer();
    const last = state.script.scenes.length - 1;
    if (state.idx < last) {
      state.idx += 1;
      showSlide();
      speakCurrent();
    } else {
      stopPlayback();
    }
  }

  function speakCurrent() {
    const runId = ++state.run;
    clearTimer();
    const s = state.script.scenes[state.idx];
    const next = () => advanceFrom(runId);

    // مهلة احتياطية لو المتصفح ما بلغش نهاية النطق
    state.timer = setTimeout(next, (s.seconds * 2 + 6) * 1000);

    if (hasSpeech && chosenVoice) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(s.narration);
      u.voice = chosenVoice;
      u.lang = chosenVoice.lang || 'ar';
      u.rate = 0.95;
      u.onend = () => {
        if (runId !== state.run) return;
        clearTimer();
        state.timer = setTimeout(next, 700);
      };
      u.onerror = () => {
        if (runId !== state.run) return;
        clearTimer();
        state.timer = setTimeout(next, 700);
      };
      window.speechSynthesis.speak(u);
    }
  }

  els.playBtn.addEventListener('click', () => {
    if (!state.script) return;
    if (state.playing) {
      stopPlayback();
    } else {
      if (state.idx === state.script.scenes.length - 1) {
        goTo(0, false);
      }
      state.playing = true;
      setPlayLabel();
      speakCurrent();
    }
  });

  els.nextBtn.addEventListener('click', () => {
    if (!state.script) return;
    const last = state.script.scenes.length - 1;
    if (state.idx >= last) return;
    state.run++;
    clearTimer();
    goTo(state.idx + 1, true);
  });

  els.prevBtn.addEventListener('click', () => {
    if (!state.script) return;
    if (state.idx === 0) return;
    state.run++;
    clearTimer();
    goTo(state.idx - 1, true);
  });

  /* ---------- التصدير ---------- */

  function fileSlug(topic) {
    const slug = String(topic || '')
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40);
    return slug || 'script';
  }

  function download(name, text, mime) {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  els.exportJson.addEventListener('click', () => {
    if (!state.script) return;
    download(`${fileSlug(state.script.topic)}.json`, L.toJSON(state.script), 'application/json;charset=utf-8');
  });

  els.exportText.addEventListener('click', () => {
    if (!state.script) return;
    // BOM عشان الملف يظهر عربي صح في برامج ويندوز
    download(`${fileSlug(state.script.topic)}.txt`, '﻿' + L.toText(state.script), 'text/plain;charset=utf-8');
  });

  /* ---------- النموذج ---------- */

  els.form.addEventListener('submit', async (e) => {
    e.preventDefault();
    let topic;
    try {
      topic = L.cleanTopic(els.topic.value);
    } catch (err) {
      els.hint.textContent = err.message;
      els.topic.focus();
      return;
    }
    els.hint.textContent = '';

    const llm = {
      endpoint: els.endpoint.value.trim(),
      model: els.model.value.trim(),
      apiKey: els.key.value.trim()
    };

    els.buildBtn.disabled = true;
    const oldLabel = els.buildBtn.textContent;
    els.buildBtn.textContent = 'جاري التجهيز...';
    try {
      const script = await L.buildScript(topic, { llm, template: els.templateKind ? els.templateKind.value : 'lesson' });
      renderScript(script);
      els.scriptCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      els.hint.textContent = 'حصلت مشكلة وما اتعملش السيناريو. جرّب مرة تانية.';
    } finally {
      els.buildBtn.disabled = false;
      els.buildBtn.textContent = oldLabel;
    }
  });
})();
