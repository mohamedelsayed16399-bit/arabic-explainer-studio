/*
 * منطق السيناريو (بدون واجهة) — يشتغل في المتصفح وفي Node للاختبار.
 * Script logic only (no UI): runs in the browser and in Node for tests.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.ExplainerLib = api;
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const MAX_TOPIC_LENGTH = 120;
  const WORDS_PER_SECOND = 2.2; // تقدير تقريبي لسرعة النطق العربي

  /** ينظّف الموضوع ويتحقق منه. يرمي خطأ بالعربي لو الموضوع فاضي. */
  function cleanTopic(raw) {
    const topic = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim();
    if (!topic) {
      throw new Error('اكتب موضوع الفيديو الأول.');
    }
    return topic.length > MAX_TOPIC_LENGTH
      ? topic.slice(0, MAX_TOPIC_LENGTH).trim()
      : topic;
  }

  function countWords(text) {
    return String(text || '').split(/\s+/).filter(Boolean).length;
  }

  /** مدة المشهد بالثواني من عدد الكلمات (تقدير، مش دقيق). */
  function estimateSeconds(narration) {
    return Math.max(4, Math.round(countWords(narration) / WORDS_PER_SECOND + 2));
  }

  /** قوالب جاهزة: درس (الافتراضي) / منتج / قصة. */
  const TEMPLATE_KINDS = [
    { id: 'lesson', name: 'درس تعليمي' },
    { id: 'product', name: 'عرض منتج' },
    { id: 'story', name: 'قصة قصيرة' }
  ];

  function templateKind(kind) {
    return TEMPLATE_KINDS.some((k) => k.id === kind) ? kind : 'lesson';
  }

  function productScenes(T) {
    return [
      {
        title: T,
        narration: `هل تعرف ${T}؟ في هذا الفيديو القصير نعرض لك أهم ما يميزه.`,
        visual: 'صورة المنتج مع اسمه بخط كبير'
      },
      {
        title: 'المشكلة',
        narration: `كثيرون يواجهون مشكلة يومية، و${T} جاء ليحلها بطريقة بسيطة.`,
        visual: 'مشهد يوضح المشكلة قبل الحل'
      },
      {
        title: 'كيف يعمل؟',
        narration: `استخدام ${T} سهل: خطوات قليلة واضحة، وبدون تعقيد.`,
        visual: 'خطوات الاستخدام مرقمة'
      },
      {
        title: 'أهم المزايا',
        narration: `من أبرز مزايا ${T}: الجودة، والسرعة، وسعر مناسب مقارنة بما يقدمه.`,
        visual: 'ثلاث مزايا بأيقونات'
      },
      {
        title: 'لمن يناسب؟',
        narration: `يناسب ${T} كل من يريد نتيجة عملية من أول مرة، دون إضاعة وقت.`,
        visual: 'أشخاص يستخدمون المنتج بسعادة'
      },
      {
        title: 'الخلاصة',
        narration: `جرّب ${T} اليوم، وشاركنا رأيك. شكراً لمشاهدتكم!`,
        visual: 'دعوة للتجربة مع الشعار'
      }
    ];
  }

  function storyScenes(T) {
    return [
      {
        title: T,
        narration: `كان يا ما كان… تبدأ حكايتنا اليوم مع ${T}.`,
        visual: 'عنوان القصة مع رسم افتتاحي'
      },
      {
        title: 'البطل',
        narration: `بطل قصتنا يعيش يوماً عادياً، حتى يحدث شيء يغيّر كل شيء.`,
        visual: 'تعريف بالبطل ومكانه'
      },
      {
        title: 'المشكلة',
        narration: `فجأة تظهر مشكلة كبيرة، ويجد البطل نفسه أمام اختيار صعب.`,
        visual: 'لحظة التوتر والمفاجأة'
      },
      {
        title: 'المحاولة',
        narration: `يحاول البطل مرة بعد مرة، ويتعلم من كل محاولة درساً جديداً.`,
        visual: 'محاولات متتالية بأسلوب سريع'
      },
      {
        title: 'الحل',
        narration: `في النهاية يكتشف البطل الحل، ليس بالقوة، بل بالذكاء والصبر.`,
        visual: 'لحظة الحل والانفراجة'
      },
      {
        title: 'النهاية',
        narration: `وهكذا تنتهي حكاية ${T}… والعبرة: لا تستسلم أبداً. شكراً لمشاهدتكم!`,
        visual: 'مشهد الختام مع العبرة'
      }
    ];
  }

  /** سيناريو جاهز من غير مفتاح API: قوالب ثابتة بموضوع المستخدم. */
  function templateScenes(rawTopic, kind) {
    const T = cleanTopic(rawTopic);
    const k = templateKind(kind);
    if (k === 'product') return productScenes(T).map(normalizeScene);
    if (k === 'story') return storyScenes(T).map(normalizeScene);
    const raw = [
      {
        title: T,
        narration: `مرحباً بكم! في هذا الفيديو القصير نتعرف على: ${T}.`,
        visual: 'عنوان كبير مع أيقونة تتحرك'
      },
      {
        title: 'الفكرة الأساسية',
        narration: `${T} موضوع مهم، ولنبدأ بفهم الفكرة الأساسية وراءه بكلمات بسيطة.`,
        visual: 'تعريف في بطاقة واحدة'
      },
      {
        title: 'لماذا يهمّك؟',
        narration: `معرفة ${T} تساعدك على اتخاذ قرارات أوضح، وتجعل المعلومات حوله أسهل فهماً.`,
        visual: 'ثلاث أيقونات تمثل الفوائد'
      },
      {
        title: 'النقطة الأولى',
        narration: `أولاً، ابدأ بالأساسيات، وتعرّف على المصطلحات المهمة المرتبطة بـ ${T}.`,
        visual: 'قائمة تظهر نقطة بنقطة'
      },
      {
        title: 'النقطة الثانية',
        narration: `ثانياً، انتبه للأخطاء الشائعة، فهي تعطيك فكرة عملية عن الطريقة الصحيحة.`,
        visual: 'مقارنة بين خطأ وصواب'
      },
      {
        title: 'خطوات عملية',
        narration: `أخيراً، جرّب تطبيق ما تعلمته خطوة خطوة، وابدأ بشيء صغير اليوم.`,
        visual: 'خطوات مرقمة تظهر تباعاً'
      },
      {
        title: 'الخلاصة',
        narration: `في الختام، ${T} يستحق الفهم والمتابعة. شكراً لمشاهدتكم!`,
        visual: 'شعار الختام مع عبارة الشكر'
      }
    ];
    return raw.map(normalizeScene);
  }

  function normalizeScene(s, index) {
    const narration = String(s.narration || '').replace(/\s+/g, ' ').trim();
    return {
      id: (index || 0) + 1,
      title: String(s.title || '').replace(/\s+/g, ' ').trim() || `مشهد ${(index || 0) + 1}`,
      narration: narration,
      visual: String(s.visual || '').replace(/\s+/g, ' ').trim(),
      seconds: estimateSeconds(narration)
    };
  }

  const SYSTEM_PROMPT =
    'أنت كاتب سيناريوهات لفيديوهات تعليمية قصيرة باللغة العربية الفصحى المبسطة. ' +
    'أرجع JSON فقط بهذا الشكل بالضبط: {"scenes":[{"title":"","narration":"","visual":""}]} ' +
    'بين 5 و8 مشاهد. كل narration جملة أو جملتان مناسبتان للنطق بصوت عالٍ، ' +
    'وvisual وصف قصير لما يظهر على الشاشة. لا تكتب أي نص خارج JSON.';

  function buildPrompt(rawTopic) {
    const topic = cleanTopic(rawTopic);
    return { system: SYSTEM_PROMPT, user: `الموضوع: ${topic}` };
  }

  /** يستخرج المشاهد من رد النموذج ويتحقق منها. */
  function parseScenes(text) {
    const str = String(text || '');
    const start = str.indexOf('{');
    const end = str.lastIndexOf('}');
    if (start === -1 || end <= start) {
      throw new Error('الرد مش في الشكل المطلوب.');
    }
    let data;
    try {
      data = JSON.parse(str.slice(start, end + 1));
    } catch (e) {
      throw new Error('الرد مش JSON صالح.');
    }
    const list = data && Array.isArray(data.scenes) ? data.scenes : null;
    if (!list || list.length === 0) {
      throw new Error('الرد ما فيهوش مشاهد.');
    }
    const scenes = list
      .filter((s) => s && typeof s.narration === 'string' && s.narration.trim())
      .map(normalizeScene);
    if (scenes.length === 0) {
      throw new Error('المشاهد ما فيهاش نص للتعليق.');
    }
    return scenes;
  }

  /**
   * يكلم أي مزود متوافق مع شكل OpenAI (chat/completions).
   * config: { endpoint, apiKey, model }
   * fetchImpl اختياري للاختبار.
   */
  async function callLLM(config, rawTopic, fetchImpl) {
    const f = fetchImpl || (typeof fetch !== 'undefined' ? fetch : null);
    if (!f) throw new Error('المتصفح ما بيدعمش الاتصال.');
    if (!config || !config.endpoint || !config.apiKey) {
      throw new Error('ناقص عنوان الخدمة أو المفتاح.');
    }
    // حماية: المفتاح يتبعت لعنوان الخدمة بس، فلازم يكون HTTPS
    // (بنسمح بـ http على localhost للتطوير المحلي بس).
    let ep;
    try { ep = new URL(config.endpoint); } catch (e) { throw new Error('عنوان الخدمة مش صحيح.'); }
    const localDev = ep.hostname === 'localhost' || ep.hostname === '127.0.0.1';
    if (ep.protocol !== 'https:' && !(ep.protocol === 'http:' && localDev)) {
      throw new Error('عنوان الخدمة لازم يكون HTTPS عشان المفتاح ما يتبعتش مكشوف.');
    }
    const prompt = buildPrompt(rawTopic);
    let res;
    try {
      res = await f(config.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.apiKey}`
        },
        body: JSON.stringify({
          model: config.model || undefined,
          temperature: 0.7,
          messages: [
            { role: 'system', content: prompt.system },
            { role: 'user', content: prompt.user }
          ]
        })
      });
    } catch (netErr) {
      // لا نعرض نص الخطأ الأصلي (ممكن يحتوي تفاصيل فنية)
      throw new Error('ما قدرناش نوصل للخدمة. تأكد من الاتصال بالإنترنت أو استخدم القالب.');
    }
    if (!res || !res.ok) {
      const status = res ? res.status : 'بدون رد';
      throw new Error(`الخدمة رجعت خطأ (${status}). جرّب مرة تانية أو استخدم القالب.`);
    }
    const data = await res.json();
    const content =
      data && data.choices && data.choices[0] && data.choices[0].message
        ? data.choices[0].message.content
        : '';
    return parseScenes(content);
  }

  /**
   * الواجهة الرئيسية: لو فيه مفتاح يجرب الذكاء الاصطناعي،
   * ولو فشل أو مفيش مفتاح يرجع للقالب.
   */
  async function buildScript(rawTopic, options) {
    const topic = cleanTopic(rawTopic);
    const opts = options || {};
    const kind = templateKind(opts.template);
    const useLLM = opts.llm && opts.llm.apiKey;
    if (useLLM) {
      try {
        const scenes = await callLLM(opts.llm, topic, opts.fetch);
        return makeScript(topic, 'llm', scenes, null, kind);
      } catch (err) {
        return makeScript(topic, 'template', templateScenes(topic, kind), err.message, kind);
      }
    }
    return makeScript(topic, 'template', templateScenes(topic, kind), null, kind);
  }

  function makeScript(topic, source, scenes, warning, template) {
    const total = scenes.reduce((sum, s) => sum + s.seconds, 0);
    return {
      topic,
      source,
      template: templateKind(template),
      warning: warning || null,
      totalSeconds: total,
      createdAt: new Date().toISOString(),
      scenes
    };
  }

  function toJSON(script) {
    return JSON.stringify(
      {
        topic: script.topic,
        source: script.source,
        template: script.template || 'lesson',
        createdAt: script.createdAt,
        totalSeconds: script.totalSeconds,
        scenes: script.scenes.map((s) => ({
          id: s.id,
          title: s.title,
          narration: s.narration,
          visual: s.visual,
          seconds: s.seconds
        }))
      },
      null,
      2
    );
  }

  function toText(script) {
    const lines = [];
    lines.push(`سيناريو: ${script.topic}`);
    lines.push(`المدة التقريبية: ${script.totalSeconds} ثانية`);
    lines.push('');
    script.scenes.forEach((s) => {
      lines.push(`مشهد ${s.id}: ${s.title} (${s.seconds} ثانية)`);
      lines.push(`الصوت: ${s.narration}`);
      lines.push(`على الشاشة: ${s.visual}`);
      lines.push('');
    });
    return lines.join('\n');
  }

  return {
    MAX_TOPIC_LENGTH,
    TEMPLATE_KINDS,
    templateKind,
    cleanTopic,
    countWords,
    estimateSeconds,
    templateScenes,
    buildPrompt,
    parseScenes,
    callLLM,
    buildScript,
    toJSON,
    toText
  };
});
