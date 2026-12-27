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
    const pack = findKnowledge(T);
    if (pack) return pack.scenes.map((s) => ({ title: s[0], narration: s[1], visual: s[2] })).map(normalizeScene);
    return outlineScenes(T);
  }


  /* ---------- مكتبة مواضيع حقيقية جاهزة (محتوى فعلي لا قالب فارغ) ---------- */
  const KNOWLEDGE = [
    { keys:['التمثيل الضوئي','بناء ضوئي','photosynthesis'], title:'كيف يعمل التمثيل الضوئي؟', scenes:[
      ['مصنع الغذاء في الورقة','التمثيل الضوئي هو الطريقة التي تصنع بها النباتات غذاءها بنفسها، ويحدث غالبًا داخل الأوراق في عضيات صغيرة اسمها البلاستيدات الخضراء.','ورقة خضراء مكبرة تظهر البلاستيدات'],
      ['المكونات الثلاثة','يحتاج النبات إلى ثلاثة أشياء: ضوء الشمس، والماء الذي يمتصه من التربة بالجذور، وثاني أكسيد الكربون الذي يأخذه من الهواء عبر ثغور الورقة.','شمس وماء وهواء تتجه إلى ورقة'],
      ['دور الكلوروفيل','الصبغة الخضراء المسماة الكلوروفيل تمتص ضوء الشمس، وخصوصًا الضوء الأحمر والأزرق، وتعكس الأخضر، ولهذا تبدو الأوراق خضراء.','طيف ضوئي يصطدم بورقة'],
      ['المعادلة ببساطة','باستخدام طاقة الضوء يحوّل النبات الماء وثاني أكسيد الكربون إلى سكر الجلوكوز الذي يخزن الطاقة، ويطلق الأكسجين في الهواء.','معادلة مبسطة: ماء + ثاني أكسيد كربون + ضوء ← سكر + أكسجين'],
      ['لماذا يهمنا؟','الأكسجين الذي نتنفسه جاء أصلًا من التمثيل الضوئي، ومعظم الغذاء على الأرض يبدأ من هذه العملية، من الخبز إلى علف الحيوانات.','سلسلة غذاء تبدأ من نبات'],
      ['الخلاصة','إذن الورقة مصنع يعمل بالطاقة الشمسية: يأخذ الماء والهواء والضوء، وينتج الغذاء والأكسجين. شكرًا لمشاهدتكم!','ورقة تحت الشمس مع عبارة ختام']]},
    { keys:['الجاذبية','gravity'], title:'ما هي الجاذبية؟', scenes:[
      ['قوة تشد كل شيء','الجاذبية قوة تجذب الأجسام بعضها إلى بعض، وكلما زادت كتلة الجسم زادت قوة جذبه، ولهذا تشدنا الأرض الضخمة إلى سطحها.','تفاحة تسقط نحو الأرض'],
      ['لماذا لا نطير؟','لأن الأرض تجذب أجسامنا نحو مركزها باستمرار، فنبقى على السطح، ويسقط كل ما نتركه في الهواء إلى أسفل.','شخص يقفز ثم يعود للأرض'],
      ['القمر لا يسقط علينا','القمر يتحرك بسرعة جانبية كبيرة بينما تشده جاذبية الأرض، فتتوازن الحركة مع الشد ويدور حولنا بدل أن يسقط أو يهرب.','مدار القمر حول الأرض'],
      ['الوزن ليس الكتلة','كتلتك ثابتة أينما ذهبت، أما وزنك فيتغير: على القمر جاذبيته أضعف بنحو ست مرات، فيصبح وزنك سدس وزنك على الأرض.','ميزان على الأرض وآخر على القمر'],
      ['الخلاصة','الجاذبية هي الغراء الخفي الذي يمسك الكواكب في مداراتها ويبقينا على الأرض. شكرًا لمشاهدتكم!','المجموعة الشمسية ومداراتها']]},
    { keys:['دورة الماء','دورة المياه'], title:'دورة الماء في الطبيعة', scenes:[
      ['رحلة لا تنتهي','الماء الذي تشربه اليوم قد يكون سقط مطرًا منذ ملايين السنين، لأنه يدور في الطبيعة باستمرار ولا يختفي.','خريطة دورة الماء'],
      ['التبخر','حرارة الشمس تحوّل ماء البحار والأنهار إلى بخار يصعد إلى السماء، وتساعد النباتات أيضًا بإطلاق بخار الماء من أوراقها.','بخار يصعد من بحر تحت الشمس'],
      ['التكاثف','في الأعلى يبرد البخار ويتحول إلى قطرات صغيرة تتجمع مكوّنة السحب.','سحابة تتكون فوق جبل'],
      ['الهطول والتجمع','حين تثقل القطرات تسقط مطرًا أو ثلجًا، فيجري الماء في الأنهار أو يتسرب إلى باطن الأرض، ثم يعود إلى البحر وتبدأ الرحلة من جديد.','مطر ونهر يصب في البحر'],
      ['الخلاصة','تبخر ثم تكاثف ثم هطول ثم تجمع: أربع خطوات تدير ماء الكوكب كله. شكرًا لمشاهدتكم!','أربع خطوات مرقمة']]},
    { keys:['القلب','الدورة الدموية'], title:'كيف يعمل القلب؟', scenes:[
      ['مضخة لا تتوقف','القلب عضلة بحجم قبضة اليد تقريبًا، ينبض نحو مئة ألف مرة في اليوم ليضخ الدم إلى كل خلية في جسمك.','قلب نابض داخل الصدر'],
      ['أربع حجرات','يتكون القلب من أربع حجرات: أذينين في الأعلى يستقبلان الدم، وبطينين في الأسفل يضخان الدم بقوة إلى الخارج.','رسم مقطع للقلب بأربع حجرات'],
      ['رحلة الدم','الدم المحمل بالأكسجين يخرج من البطين الأيسر إلى الجسم، ويعود محملًا بثاني أكسيد الكربون إلى الجانب الأيمن، ثم يذهب إلى الرئتين ليتجدد.','أسهم حمراء وزرقاء بين القلب والرئتين والجسم'],
      ['الصمامات أبواب باتجاه واحد','صمامات القلب تفتح وتغلق مع كل نبضة لتمنع الدم من الرجوع إلى الخلف، وصوت النبضة هو صوت إغلاقها.','صمام يفتح ويغلق'],
      ['الخلاصة','حافظ على مضختك: حركة يومية، وغذاء متوازن، ونوم كافٍ. شكرًا لمشاهدتكم!','شخص يمارس الرياضة']]},
    { keys:['الإنترنت','الانترنت','كيف يعمل الموقع','المواقع'], title:'كيف يعمل الإنترنت؟', scenes:[
      ['شبكة الشبكات','الإنترنت ليس مكانًا واحدًا، بل ملايين الشبكات المتصلة ببعضها بكابلات وأقمار صناعية حول العالم.','خريطة عالم بخطوط اتصال'],
      ['عنوان لكل جهاز','كل جهاز متصل له عنوان رقمي يميزه، وعندما تكتب اسم موقع يترجم نظام أسماء النطاقات الاسم إلى هذا العنوان.','اسم موقع يتحول إلى أرقام'],
      ['البيانات تسافر حزمًا','الصفحة أو الصورة تُقسَّم إلى حزم صغيرة تسافر بطرق مختلفة، ثم يعيد جهازك تجميعها بالترتيب الصحيح في أجزاء من الثانية.','حزم ملونة تتجمع في صورة'],
      ['الخادم والمتصفح','المتصفح يطلب الصفحة من خادم بعيد، فيرسل الخادم ملفاتها، ويرسمها متصفحك أمامك.','متصفح يطلب وخادم يرد'],
      ['الخلاصة','طلب، ترجمة عنوان، حزم تسافر، ثم تجميع: هكذا تصل إليك أي صفحة. شكرًا لمشاهدتكم!','خطوات مرقمة']]},
    { keys:['الكهرباء','التيار الكهربائي'], title:'ما هي الكهرباء؟', scenes:[
      ['إلكترونات تتحرك','الكهرباء في الأسلاك هي سيل من الإلكترونات الصغيرة تتحرك داخل معدن مثل النحاس.','سلك مكبر وإلكترونات تتحرك'],
      ['الدائرة المغلقة','لكي يعمل مصباح يجب أن تكون الدائرة مغلقة: من البطارية إلى المصباح ثم عودة إلى البطارية، وأي قطع يوقف التيار.','دائرة بطارية ومصباح ومفتاح'],
      ['الجهد والتيار','الجهد يشبه ضغط الماء في الأنبوب، والتيار يشبه كمية الماء المتدفقة؛ كلاهما لازم لتشغيل الأجهزة.','أنبوب ماء يقارن بسلك'],
      ['من أين تأتي كهرباء البيت؟','تولدها محطات تدير مولدات بالبخار أو الماء أو الرياح أو الشمس، ثم تنقلها شبكات إلى البيوت.','توربين رياح وألواح شمسية'],
      ['السلامة أولًا','الماء والكهرباء لا يجتمعان، ولا تلمس سلكًا مكشوفًا أبدًا، واستدعِ فنيًا مختصًا عند أي عطل. شكرًا لمشاهدتكم!','علامة تحذير كهرباء']]},
    { keys:['الادخار','التخطيط المالي','ميزانية الأسرة','توفير المال'], title:'التخطيط المالي للأسرة', scenes:[
      ['اعرف دخلك أولًا','ابدأ بكتابة كل دخل الأسرة الشهري، ثم كل المصروفات الثابتة مثل الإيجار والفواتير، لتعرف كم يتبقى فعلًا.','جدول دخل ومصروفات'],
      ['قاعدة الخمسين والثلاثين والعشرين','خصص نحو خمسين بالمئة للاحتياجات، وثلاثين للرغبات، وعشرين للادخار وسداد الديون، وعدّل النسب حسب ظروفك.','دائرة مقسمة ثلاث نسب'],
      ['ادخر قبل أن تصرف','حوّل مبلغ الادخار فور وصول الراتب، لا تنتظر ما يتبقى آخر الشهر، فالادخار عادة وليس فائضًا.','تحويل تلقائي يوم الراتب'],
      ['صندوق الطوارئ','ابنِ صندوقًا يغطي من ثلاثة إلى ستة أشهر من المصروفات الأساسية، ليحمي الأسرة عند فقدان الدخل أو مرض مفاجئ.','حصالة مكتوب عليها طوارئ'],
      ['الخلاصة','خطة مكتوبة وادخار منتظم وصندوق طوارئ: ثلاث خطوات نحو أمان مالي. شكرًا لمشاهدتكم!','أسرة مطمئنة مع خطة']]},
    { keys:['الأهرامات','الهرم الأكبر','بناء الهرم'], title:'كيف بُني الهرم الأكبر؟', scenes:[
      ['أعظم بناء حجري','الهرم الأكبر في الجيزة بُني قبل نحو أربعة آلاف وخمسمئة عام مقبرةً للملك خوفو، وظل أطول بناء صنعه الإنسان لآلاف السنين.','الهرم الأكبر عند الغروب'],
      ['مليونا حجر','يتكون الهرم من نحو مليوني كتلة حجرية، متوسط وزن الكتلة طنان ونصف، وبعضها أثقل من ذلك بكثير.','عمال ينقلون كتلة حجرية'],
      ['النقل عبر النيل','قطع المصريون الحجر من محاجر قريبة وبعيدة، ونقلوا الجرانيت من أسوان عبر نهر النيل في موسم الفيضان.','سفينة تحمل حجرًا في النيل'],
      ['الرفع بالمنحدرات','يعتقد العلماء أن العمال رفعوا الكتل على منحدرات ترابية وحجرية باستخدام الزلاجات والحبال، وهم عمال مصريون موسميون لا عبيد كما شاع.','منحدر حول هرم قيد البناء'],
      ['الدقة المذهلة','قاعدة الهرم شبه مربعة تمامًا واتجاهاتها مضبوطة على الجهات الأربع بدقة مدهشة بأدوات بسيطة. شكرًا لمشاهدتكم!','بوصلة فوق قاعدة الهرم']]}
  ];

  function normalizeAr(s) {
    return String(s || '').toLowerCase().replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ً-ٟ]/g, '');
  }

  function findKnowledge(rawTopic) {
    const t = normalizeAr(cleanTopic(rawTopic));
    return KNOWLEDGE.find((k) => k.keys.some((key) => t.includes(normalizeAr(key)))) || null;
  }

  /** سيناريو من معلومات المستخدم نفسه: كل فقرة/جملتين مشهدًا بنصه الحقيقي. */
  function factsScenes(rawTopic, facts) {
    const T = cleanTopic(rawTopic);
    const text = String(facts || '').replace(/\r/g, '').trim();
    if (!text) return null;
    let parts = text.split(/\n\s*\n|\n/).map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean);
    if (parts.length < 3) {
      const sentences = text.replace(/\s+/g, ' ').split(/(?<=[.!؟?])\s+/).map((p) => p.trim()).filter(Boolean);
      parts = [];
      for (let i = 0; i < sentences.length; i += 2) parts.push(sentences.slice(i, i + 2).join(' '));
    }
    if (!parts.length) return null;
    const scenes = [{ title: T, narration: `في هذا الفيديو نشرح: ${T}.`, visual: 'عنوان كبير مع صورة معبرة' }];
    parts.slice(0, 8).forEach((p, i) => {
      const words = p.split(/\s+/);
      scenes.push({
        title: words.slice(0, 4).join(' ') + (words.length > 4 ? '…' : ''),
        narration: p,
        visual: `نقطة رئيسية رقم ${i + 1} تظهر على الشاشة`
      });
    });
    scenes.push({ title: 'الخلاصة', narration: `وهكذا تعرفنا على أهم ما يخص ${T}. شكراً لمشاهدتكم!`, visual: 'شعار الختام مع عبارة الشكر' });
    return scenes.map(normalizeScene);
  }

  /** هيكل صادق لموضوع بلا معلومات: أسئلة للبحث، لا ادعاء محتوى. */
  function outlineScenes(rawTopic) {
    const T = cleanTopic(rawTopic);
    return [
      { title: T, narration: `في هذا الفيديو نشرح: ${T}. (حرّر هذا النص وضع تعريفك بالموضوع في جملة واحدة.)`, visual: 'عنوان كبير مع صورة معبرة' },
      { title: 'ما هو؟', narration: `اكتب هنا تعريف ${T} بكلماتك: ما هو بالضبط، ومتى ظهر أو بدأ؟`, visual: 'بطاقة تعريف' },
      { title: 'كيف يعمل؟', narration: 'اكتب هنا الخطوات أو الأجزاء الرئيسية بالترتيب، خطوة في كل جملة.', visual: 'خطوات مرقمة' },
      { title: 'مثال حقيقي', narration: 'ضع هنا مثالًا واحدًا حقيقيًا من الحياة أو من مصدر موثوق، مع أرقام إن وجدت.', visual: 'صورة المثال' },
      { title: 'أخطاء شائعة', narration: 'اكتب هنا خطأً شائعًا يقع فيه الناس حول هذا الموضوع، وصحّحه.', visual: 'مقارنة خطأ وصواب' },
      { title: 'الخلاصة', narration: `الخلاصة في جملة واحدة عن ${T}. شكراً لمشاهدتكم!`, visual: 'شعار الختام' }
    ].map(normalizeScene);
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
    if (kind === 'lesson' && opts.facts && String(opts.facts).trim()) {
      const fs = factsScenes(topic, opts.facts);
      if (fs) return makeScript(topic, 'facts', fs, null, kind);
    }
    const pack = kind === 'lesson' ? findKnowledge(topic) : null;
    const source = pack ? 'knowledge' : (kind === 'lesson' ? 'outline' : 'template');
    return makeScript(topic, source, templateScenes(topic, kind), null, kind);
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
    factsScenes,
    outlineScenes,
    findKnowledge,
    KNOWLEDGE_TITLES: KNOWLEDGE.map((k) => k.title),
    buildPrompt,
    parseScenes,
    callLLM,
    buildScript,
    toJSON,
    toText
  };
});
