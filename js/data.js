/* 词匠 WordCraft · 数据层
 * 写作题目、每日一句、本地演示批改规则（词库见 words.js）
 */
(function (global) {
  'use strict';

  /* ---------------- 写作题目 ---------------- */
  const GENRES = {
    letter: {
      id: 'letter',
      name: '应用文',
      max: 15,
      words: 100,
      hint: '高考应用文 15 分：要点齐全、语言得体、格式规范',
      dims: [['内容要点', 5], ['语言表达', 5], ['结构与连贯', 3], ['书写规范', 2]]
    },
    essay: {
      id: 'essay',
      name: '议论文',
      max: 25,
      words: 120,
      hint: '高考议论文 25 分：观点明确、论证充分、表达升级',
      dims: [['内容与观点', 10], ['语言表达', 8], ['结构与连贯', 7]]
    },
    story: {
      id: 'story',
      name: '读后续写',
      max: 25,
      words: 150,
      hint: '高考读后续写 25 分：衔接自然、描写生动、语法准确',
      dims: [['情节衔接', 10], ['语言描写', 10], ['结构与连贯', 5]]
    },
    free: {
      id: 'free',
      name: '自由写作',
      max: 0,
      words: 120,
      hint: '不计分，只做逐句批改与表达升级',
      dims: [['内容表达', 0], ['语言准确', 0], ['结构连贯', 0]]
    }
  };

  const PROMPTS = [
    /* ---------------- 高考真题（据公开题目整理） ---------------- */
    {
      id: 'p-exam-2024',
      genre: 'letter',
      source: 'exam',
      year: '2024',
      exam: '新课标 I 卷',
      title: '2024 新课标 I 卷 · 公园里的美术课',
      text: '假定你是李华，你们班上周五在公园上了一堂美术课。请给你的英国好友 Chris 写一封邮件分享你的这次经历，内容包括：\n\n1. 你的作品内容；\n2. 你的感想。\n\n注意：1. 写作词数应为 80 个左右；2. 请按如下格式在答题卡的相应位置作答。\nDear Chris,\nI\'m writing to share with you an art class I had in the park last Friday. …\nYours,\nLi Hua'
    },
    {
      id: 'p-exam-2023',
      genre: 'letter',
      source: 'exam',
      year: '2023',
      exam: '新高考 I 卷',
      title: '2023 新高考 I 卷 · 外教的分组方式',
      text: '假定你是李华，外教 Ryan 准备将学生随机分为两人一组，让大家课后练习口语。你认为这样分组存在问题。请你给外教写一封邮件，内容包括：\n\n1. 说明问题；\n2. 提出建议。\n\n注意：1. 写作词数应为 80 个左右；2. 请按如下格式在答题卡的相应位置作答。\nDear Ryan,\nI\'m Li Hua from Class 3. …\nYours,\nLi Hua'
    },
    {
      id: 'p-exam-2021',
      genre: 'letter',
      source: 'exam',
      year: '2021',
      exam: '新高考 I 卷',
      title: '2021 新高考 I 卷 · 校报创刊十周年',
      text: '你校英文报 Youth 正在庆祝创刊十周年。请你写一篇短文投稿，内容包括：\n\n1. 读报的经历；\n2. 喜爱的栏目；\n3. 期望和祝福。\n\n注意：1. 写作词数应为 80 个左右；2. 请按如下格式在答题卡的相应位置作答。'
    },
    {
      id: 'p-exam-2019',
      genre: 'letter',
      source: 'exam',
      year: '2019',
      exam: '全国 I 卷',
      title: '2019 全国 I 卷 · 中国画展志愿者',
      text: '假定你是李华，暑假在伦敦学习，得知当地美术馆要举办中国画展。请写一封信申请做志愿者，内容包括：\n\n1. 写信目的；\n2. 个人优势；\n3. 能做的事情。\n\n注意：1. 词数 100 左右；2. 可以适当增加细节，以使行文连贯；3. 结束语已为你写好。'
    },

    /* ---------------- 应用文 ---------------- */
    {
      id: 'p-invite',
      genre: 'letter',
      title: '邀请信 · 中国文化节',
      text: '假定你是李华，你校将举办"中国文化节"（Chinese Culture Festival）。请给外教 Mr. Smith 写一封邀请信，内容包括：1. 活动的时间与地点；2. 活动的主要内容；3. 邀请他参加并致辞。词数 100 左右。'
    },
    {
      id: 'p-invite-sports',
      genre: 'letter',
      title: '邀请信 · 校运动会',
      text: '假定你是学生会主席李华，学校将于下周五举办秋季运动会。请给外教 Mr. Brown 写一封邀请信，内容包括：1. 运动会的时间、地点；2. 主要项目与亮点；3. 希望他能来为获奖选手颁奖。词数 100 左右。'
    },
    {
      id: 'p-advice',
      genre: 'letter',
      title: '建议信 · 帮朋友背单词',
      text: '你的英国朋友 Tom 来信说他背单词总是今天记明天忘，向你求助。请给他回信，内容包括：1. 表示理解；2. 给出两到三条具体建议；3. 表达祝愿。词数 100 左右。'
    },
    {
      id: 'p-advice-library',
      genre: 'letter',
      title: '建议信 · 校园阅读角',
      text: '假定你是李华，你发现学校图书馆的英文书太少，同学们借不到感兴趣的原版读物。请给校长写一封建议信，内容包括：1. 说明现状与问题；2. 提出两到三条建议；3. 表达希望。词数 100 左右。'
    },
    {
      id: 'p-speech',
      genre: 'letter',
      title: '演讲稿 · How to learn English well',
      text: '你将在学校英语周开幕式上发言，主题是"How to learn English well"。请写一篇演讲稿，内容包括：1. 英语学习中的常见困难；2. 你的两三条学习方法；3. 对同学们的鼓励。词数 100 左右。'
    },
    {
      id: 'p-speech-reading',
      genre: 'letter',
      title: '演讲稿 · 阅读的力量',
      text: '假定你是李华，你将在学校读书节的闭幕式上发言，主题是"The Power of Reading"。请写一篇演讲稿，内容包括：1. 阅读带给你的改变；2. 你推荐的一本书及理由；3. 号召同学们多读书。词数 100 左右。'
    },
    {
      id: 'p-volunteer',
      genre: 'letter',
      title: '申请信 · 国际交流志愿者',
      text: '假设你校正在招募国际文化交流活动的志愿者，要求英语流利、乐于沟通。请给负责老师 Mr. Green 写一封申请信，内容包括：1. 得知消息并申请；2. 说明你的优势（英语、经验、性格）；3. 表达期待。词数 100 左右。'
    },
    {
      id: 'p-thanks',
      genre: 'letter',
      title: '感谢信 · 寄宿家庭',
      text: '暑假期间你参加了英国游学，住在 Smith 夫妇家。回国后请给他们写一封感谢信，内容包括：1. 感谢他们的照顾；2. 回忆一两件难忘的事；3. 邀请他们来中国。词数 100 左右。'
    },
    {
      id: 'p-apology',
      genre: 'letter',
      title: '道歉信 · 缺席生日会',
      text: '你的好朋友 Peter 邀请你参加他的生日聚会，但你因为要参加英语竞赛不能去。请给他写一封道歉信，内容包括：1. 道歉并说明原因；2. 表达遗憾；3. 提出补救方式（如补送礼物、约时间见面）。词数 100 左右。'
    },
    {
      id: 'p-intro',
      genre: 'letter',
      title: '介绍信 · 书法课',
      text: '假定你是李华，你校将为中国交换生开设一门中国书法（calligraphy）选修课。请给负责老师写一封介绍信，内容包括：1. 课程的目的；2. 课程的主要内容与安排；3. 希望对方协助宣传。词数 100 左右。'
    },
    {
      id: 'p-inquiry',
      genre: 'letter',
      title: '咨询信 · 暑期夏令营',
      text: '你在网上看到一家机构举办的英语夏令营，想报名但还有疑问。请给负责人写一封咨询信，内容包括：1. 说明你从哪里得知消息；2. 询问课程安排、费用与住宿；3. 询问报名截止时间。词数 100 左右。'
    },
    {
      id: 'p-complaint',
      genre: 'letter',
      title: '投诉信 · 网购商品',
      text: '你在网上买了一台电子词典，收到后发现屏幕有划痕且无法开机。请给客服写一封投诉信，内容包括：1. 说明购买情况；2. 描述问题；3. 提出你的要求（换货或退款）。词数 100 左右。'
    },
    {
      id: 'p-notice',
      genre: 'letter',
      title: '通知 · 英语角招新',
      text: '假定你是英语社团负责人李华，社团将招募新成员并举办第一次英语角活动。请用英语写一则通知，内容包括：1. 活动时间、地点；2. 活动内容与要求；3. 报名方式与截止时间。词数 100 左右。'
    },
    {
      id: 'p-proposal',
      genre: 'letter',
      title: '倡议书 · 节约用水',
      text: '假定你是学生会主席李华，学校所在地近期干旱缺水。请写一封倡议书，内容包括：1. 说明当前情况；2. 提出三条节水建议；3. 号召大家行动起来。词数 100 左右。'
    },

    /* ---------------- 议论文 ---------------- */
    {
      id: 'p-phone',
      genre: 'essay',
      title: '议论文 · 手机该不该进校园',
      text: '如今许多中学生带手机进校园，有人认为方便联系与查资料，也有人认为影响学习。请就此写一篇短文，内容包括：1. 现象描述；2. 两种观点及理由；3. 你的看法。词数 120 左右。'
    },
    {
      id: 'p-housework',
      genre: 'essay',
      title: '议论文 · 中学生该不该做家务',
      text: '有些家长认为孩子只要专心学习，不必做家务；也有人认为做家务能培养责任感。请就此写一篇短文，内容包括：1. 两种观点；2. 你的看法与理由；3. 你的建议。词数 120 左右。'
    },
    {
      id: 'p-online',
      genre: 'essay',
      title: '议论文 · 网课的利与弊',
      text: '疫情期间网课成为常态，如今它仍在被广泛使用。请写一篇短文，内容包括：1. 网课的好处；2. 网课存在的问题；3. 你认为怎样让网课更有效。词数 120 左右。'
    },
    {
      id: 'p-culture',
      genre: 'essay',
      title: '议论文 · 如何保护传统文化',
      text: '随着生活节奏加快，一些传统节日和手工艺正在被年轻人遗忘。请写一篇短文，内容包括：1. 传统技艺面临的困境；2. 保护它的两条建议；3. 你的呼吁。词数 120 左右。'
    },
    {
      id: 'p-ai',
      genre: 'essay',
      title: '议论文 · AI 会取代老师吗',
      text: '人工智能已经可以批改作文、讲解题目。有人认为老师会被取代，也有人认为教育离不开人。请写一篇短文，内容包括：1. 两种观点；2. 你的看法；3. 举例说明。词数 120 左右。'
    },
    {
      id: 'p-volunteer-meaning',
      genre: 'essay',
      title: '议论文 · 志愿服务的意义',
      text: '越来越多的中学生利用假期参加志愿服务。请写一篇短文，内容包括：1. 你参加过的一次志愿服务；2. 它带给你的收获；3. 对同龄人的建议。词数 120 左右。'
    },
    {
      id: 'p-exercise',
      genre: 'essay',
      title: '议论文 · 坚持运动',
      text: '有同学以学习太忙为由很少锻炼。请写一篇短文，内容包括：1. 中学生缺乏运动的原因；2. 运动对学习的好处；3. 如何把运动坚持下去。词数 120 左右。'
    },
    {
      id: 'p-books',
      genre: 'essay',
      title: '议论文 · 纸质书还是电子书',
      text: '电子阅读越来越普遍，但很多人仍偏爱纸质书。请写一篇短文，内容包括：1. 两种阅读方式的优缺点；2. 你的选择；3. 给出理由。词数 120 左右。'
    },
    {
      id: 'p-lonely',
      genre: 'essay',
      title: '议论文 · 手机让人更孤独吗',
      text: '有人发现，手机让人随时在线，却也让面对面交流变少。请写一篇短文，内容包括：1. 这种现象的表现；2. 你认为的原因；3. 你的建议。词数 120 左右。'
    },

    /* ---------------- 读后续写 ---------------- */
    {
      id: 'p-continuation',
      genre: 'story',
      title: '读后续写 · 那个纸盒子',
      text: '阅读下面的材料，根据其内容和所给段落开头语续写两段，使之构成一个完整的故事。\n\nIt was the first day of the new term. Lily walked into the classroom, holding a small paper box in her hands. Nobody noticed her except Ben, who was sitting alone by the window. Inside the box was a broken model plane she had made last summer.\n\nParagraph 1: Ben walked over to Lily and asked about the box.\nParagraph 2: On the day of the science fair, Lily stood on the stage with the plane in her hands.'
    },
    {
      id: 'p-story-dog',
      genre: 'story',
      title: '读后续写 · 迷路的小狗',
      text: '阅读下面的材料，根据其内容和所给段落开头语续写两段，使之构成一个完整的故事。\n\nIt was raining hard when Tom heard a weak cry near the bus stop. Behind a rubbish bin he found a small brown dog, wet and shaking. It had no collar and looked very hungry. Tom\'s mother had always said no to pets, but he could not leave it there.\n\nParagraph 1: Tom took off his jacket and wrapped the little dog in it.\nParagraph 2: Two weeks later, Tom saw a notice on the community board.'
    },
    {
      id: 'p-story-match',
      genre: 'story',
      title: '读后续写 · 最后一分钟',
      text: '阅读下面的材料，根据其内容和所给段落开头语续写两段，使之构成一个完整的故事。\n\nWith one minute left, our team was two points behind. Our best player, Jack, had hurt his ankle and was sitting on the bench, his head in his hands. The coach looked at me and said, "You are in." My hands were cold and my heart was beating fast. I had never played in such an important match.\n\nParagraph 1: I ran onto the court and looked at the scoreboard.\nParagraph 2: When the final whistle blew, the gym exploded with cheers.'
    },
    {
      id: 'p-story-rain',
      genre: 'story',
      title: '读后续写 · 雨中的陌生人',
      text: '阅读下面的材料，根据其内容和所给段落开头语续写两段，使之构成一个完整的故事。\n\nI was waiting for the last bus when the rain began. My phone was dead and I had no umbrella. A woman in a grey coat stood a few metres away, holding a large black umbrella. She looked at me once, then looked away. The bus was already twenty minutes late.\n\nParagraph 1: Suddenly the woman walked towards me and held the umbrella over my head.\nParagraph 2: When the bus finally came, I realized I had never asked her name.'
    },
    {
      id: 'p-story-bike',
      genre: 'story',
      title: '读后续写 · 爷爷的旧自行车',
      text: '阅读下面的材料，根据其内容和所给段落开头语续写两段，使之构成一个完整的故事。\n\nIn the corner of the garage stood Grandpa\'s old bicycle. Its paint had faded and one tyre was flat. Grandpa used to ride it to the fields every morning, but he had not touched it since his operation. Last Sunday, he stood by it for a long time without saying a word.\n\nParagraph 1: I walked over and told Grandpa I wanted to learn to ride it.\nParagraph 2: On my birthday, I opened the garage door and found the bicycle waiting for me.'
    },

    /* ---------------- 自由写作 ---------------- */
    {
      id: 'p-free',
      genre: 'free',
      title: '自由写作 · 随便写点什么',
      text: '写一段你最想写的英文：今天发生的一件事、一段日记、一个故事的开头，或者对某个话题的看法都可以。不限题目，不限字数。'
    },
    {
      id: 'p-free-self',
      genre: 'free',
      title: '自由写作 · 写给三年后的自己',
      text: '给三年后的自己写一封信：现在的你在担心什么、期待什么，希望三年后的你成为什么样的人。不限字数，写完可以让 AI 帮你改。'
    }
  ];

  /* ---------------- 每日一句 ---------------- */
  const QUOTES = [
    ['The limits of my language mean the limits of my world.', '语言的边界，就是世界的边界。', 'Wittgenstein'],
    ['Little by little, one travels far.', '一步一步，也能走得很远。', 'J.R.R. Tolkien'],
    ['Success is the sum of small efforts repeated day in and day out.', '成功是日复一日小小努力的总和。', 'Robert Collier'],
    ['You cannot swim for new horizons until you have courage to lose sight of the shore.', '不敢告别海岸，就到不了新的地平线。', 'William Faulkner'],
    ['A different language is a different vision of life.', '不同的语言，是看待生活的不同方式。', 'Federico Fellini'],
    ['It always seems impossible until it is done.', '在做成之前，一切看起来都不可能。', 'Nelson Mandela'],
    ['The best time to plant a tree was twenty years ago. The second best time is now.', '种一棵树最好的时间是二十年前，其次是现在。', 'Proverb'],
    ['Learning is a treasure that will follow its owner everywhere.', '学到的知识，会跟着你一生。', 'Chinese Proverb']
  ];

  /* ---------------- 本地演示批改规则（无 API Key 时使用） ---------------- */
  // type: 语法/拼写/用词/标点/中式英语/搭配
  const DEMO_RULES = [
    { re: /\bi\b/g, type: '拼写', msg: '英语中第一人称代词 I 永远大写。', fix: function (s) { return s.replace(/\bi\b/g, 'I'); } },
    { re: /\badvices\b|\binformations\b|\bknowledges\b|\bfurnitures\b|\bequipments\b|\bmoneys\b/g, type: '语法', msg: '这些词是不可数名词，没有复数形式：advice / information / knowledge。', fix: function (s) { return s.replace(/\badvices\b/g, 'advice').replace(/\binformations\b/g, 'information').replace(/\bknowledges\b/g, 'knowledge').replace(/\bfurnitures\b/g, 'furniture').replace(/\bequipments\b/g, 'equipment').replace(/\bmoneys\b/g, 'money'); } },
    { re: /\bmore better\b|\bmore easier\b|\bmore happier\b/g, type: '语法', msg: '比较级不能叠加 more 和 -er，只用 better / easier 即可。', fix: function (s) { return s.replace(/\bmore better\b/g, 'better').replace(/\bmore easier\b/g, 'easier').replace(/\bmore happier\b/g, 'happier'); } },
    { re: /\bdiscuss about\b/g, type: '搭配', msg: 'discuss 是及物动词，直接说 discuss sth.，不加 about。', fix: function (s) { return s.replace(/\bdiscuss about\b/gi, 'discuss'); } },
    { re: /\bI very (like|love|enjoy|want)\b/g, type: '语法', msg: 'very 不能直接修饰动词，应说 I really like… 或 I like … very much。', fix: function (s) { return s.replace(/\bI very (like|love|enjoy|want)\b/gi, function (m, v) { return 'I really ' + v; }); } },
    { re: /\baccording to my opinion\b|\baccording to me\b/g, type: '中式英语', msg: '固定搭配是 in my opinion / from my point of view。', fix: function (s) { return s.replace(/\baccording to my opinion\b/gi, 'in my opinion').replace(/\baccording to me\b/gi, 'in my opinion'); } },
    { re: /\b(although|though)\b[^.!?]{0,80}?\bbut\b/gi, type: '语法', msg: 'although 与 but 不能同时出现在一个句子里，保留一个即可。', fix: null },
    { re: /\bbecause\b[^.!?]{0,80}?\bso\b/gi, type: '语法', msg: 'because 与 so 不能连用，二选一。', fix: null },
    { re: /\bthere (have|has)\b/gi, type: '语法', msg: '表示"有"要用 there is / there are，不用 there have；若后面跟"人 + think/say"，也可以直接说 Many people think…', fix: null },
    { re: /\bhow to say\b/gi, type: '中式英语', msg: '应说 How do you say … in English?，不能用 how to say 直接提问。', fix: null },
    { re: /\bopen (the )?light\b/gi, type: '中式英语', msg: '开灯是 turn on the light，不是 open the light。', fix: function (s) { return s.replace(/\bopen (the )?light\b/gi, 'turn on the light'); } },
    { re: /\bI am agree\b|\bI am not agree\b/gi, type: '语法', msg: 'agree 是动词，直接说 I agree / I don\'t agree，不用 be 动词。', fix: function (s) { return s.replace(/\bI am not agree\b/gi, "I don't agree").replace(/\bI am agree\b/gi, 'I agree'); } },
    { re: /\bmuch (people|students|books|friends)\b/gi, type: '语法', msg: '可数名词复数要用 many，much 只修饰不可数名词。', fix: function (s) { return s.replace(/\bmuch (people|students|books|friends)\b/gi, 'many $1'); } },
    { re: /\bless (people|students|books|friends)\b/gi, type: '语法', msg: '可数名词用 fewer，不可数名词才用 less。', fix: function (s) { return s.replace(/\bless (people|students|books|friends)\b/gi, 'fewer $1'); } },
    { re: /\blooking forward to (hear|see|meet|receive)\b/gi, type: '语法', msg: 'look forward to 中的 to 是介词，后面接动词 -ing 形式。', fix: function (s) { return s.replace(/\blooking forward to (hear|see|meet|receive)\b/gi, function (m, v) { return 'looking forward to ' + v + 'ing'; }); } },
    { re: /\bin the other hand\b/gi, type: '搭配', msg: '正确搭配是 on the other hand。', fix: function (s) { return s.replace(/\bin the other hand\b/gi, 'on the other hand'); } },
    { re: /\bin nowadays\b|\bat nowadays\b/gi, type: '搭配', msg: 'nowadays 是副词，前面不加介词。', fix: function (s) { return s.replace(/\b(in|at) nowadays\b/gi, 'nowadays'); } },
    { re: /\bmake a progress\b|\bmake progresses\b/gi, type: '搭配', msg: 'progress 不可数，说 make progress。', fix: function (s) { return s.replace(/\bmake a progress\b/gi, 'make progress').replace(/\bmake progresses\b/gi, 'make progress'); } },
    { re: /\bspend\b[^.!?]{0,40}?\bto (do|read|play|study|learn|write)\b/gi, type: '语法', msg: 'spend time (in) doing sth.，不用 to do。', fix: null },
    { re: /\b(he|she|it) (go|do|have|like|want|need|know|think|make|take|come)\b/g, type: '语法', msg: '第三人称单数作主语时，一般现在时的动词要加 -s/-es。', fix: null },
    { re: /\bpeoples\b/gi, type: '语法', msg: 'people 本身就是复数，表示"民族"时才用 peoples。', fix: function (s) { return s.replace(/\bpeoples\b/gi, 'people'); } },
    { re: /\bcan (be )?able to\b/gi, type: '语法', msg: 'can 与 be able to 意思重复，保留一个。', fix: function (s) { return s.replace(/\bcan (be )?able to\b/gi, 'can'); } },
    { re: /\bdifferent with\b/gi, type: '搭配', msg: 'be different from 是固定搭配。', fix: function (s) { return s.replace(/\bdifferent with\b/gi, 'different from'); } },
    { re: /\bthe same like\b/gi, type: '搭配', msg: '应为 the same as。', fix: function (s) { return s.replace(/\bthe same like\b/gi, 'the same as'); } },
    { re: /\beveryday\b/gi, type: '用词', msg: 'everyday 是形容词（日常的）；表示"每天"用 every day。', fix: null },
    { re: /\b(very|so|too) (like|love|enjoy)\b/gi, type: '语法', msg: 'very/so 不能直接修饰动词，可用 really 或 … very much。', fix: function (s) { return s.replace(/\b(very|so|too) (like|love|enjoy)\b/gi, 'really $2'); } },
    { re: /,[A-Za-z]/g, type: '标点', msg: '逗号后面要加一个空格。', fix: function (s) { return s.replace(/,([A-Za-z])/g, ', $1'); } },
    { re: /\.(?=[A-Za-z])/g, type: '标点', msg: '句号后面要加空格。', fix: function (s) { return s.replace(/\.(?=[A-Za-z])/g, '. '); } },
    { re: /\bhow do you think\b/gi, type: '中式英语', msg: '固定说法是 What do you think of…?，不用 how。', fix: function (s) { return s.replace(/how do you think/gi, 'What do you think'); } },
    { re: /\b(\w+)\s+\1\b/gi, type: '用词', msg: '同一个词连续重复了。', fix: null }
  ];

  global.WCData = {
    GENRES: GENRES,
    PROMPTS: PROMPTS,
    QUOTES: QUOTES,
    DEMO_RULES: DEMO_RULES
  };
})(window);
