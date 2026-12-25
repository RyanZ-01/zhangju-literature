/* 科目共用复习方式；专题及阅读线索随各科题库维护。 */
(() => {
  const shared = {
    brandSub: "期末复习站",
    footerNote: "仅供学习交流 · 禁止商用 · 答案供复习参考",
    typeSectionDesc: "选择题练辨析，主观题练表达。两科的进度分别保存在当前浏览器。",
    periodSectionTitle: "文学史与专题",
    periodSectionDesc: "点击专题开始练习，或按整个阶段复习。想先看解析，点“看题目”。",
    heroCardMeta: "{periods} 个阶段 · {topics} 个专题 · {types} 种题型",
    about: {
      title: "使用说明与专题导读",
      intro: "沿文学史顺序，从文体和思潮读到作家与作品。每个专题提供一个阅读问题，帮助你把零散知识组织成可以论证的观点。",
      howTo: [
        { strong: "选择专题", text: "首页点专题开始练。题库里可以按阶段、专题和题型筛选，也可搜索书名、作者和批评观点。" },
        { strong: "辨析概念", text: "选择题答后显示解析。答对记为掌握，答错进入待复习。" },
        { strong: "组织答案", text: "先写观点，再找人物行动、叙述角度或语言细节作证。展开参考答案后自行评价。" },
        { strong: "回看难题", text: "“没记住”和“有点模糊”都会进入待复习。再练时，尝试换一个例子说明同一概念。" }
      ],
      progressNote: "进度只保存在本浏览器。沿用原考查内容的题目保留进度，替换为新考点的题目从未开始计起。",
      scopeIntro: "共 <strong>{total}</strong> 题，分为 <strong>{topics}</strong> 个专题。",
      sourcesTitle: "作品、批评与延伸阅读",
      sourcesIntro: "文献观点和批评观点标明论者及篇名。作品解读、对读提示是结合文本的分析，可提出有证据的不同看法。以下链接供进一步查阅。",
      sourcesNote: "练习和查看解析都可以离线完成。访问外部原文或研究资料需要联网。",
      disclaimer: "仅供学习交流，禁止商用。参考答案用于组织思路，不作为官方评分标准。原作品及研究资料的权利归各自权利人所有。",
      tips: [
        "名词解释：交代时代、概念边界、代表作，再举一个能辨认它的特点。",
        "简答题：每一点都配一个文本细节，说明细节怎样支持判断。",
        "论述题：先定比较标准，再用两部作品检验结论，并指出解释的限度。"
      ]
    }
  };
  window.LIT_SITE_CONFIG = {
    defaultSubject: "foreign",
    subjects: {
      foreign: {
        ...shared, key: "foreign", label: "外国文学", brandTitle: "外国文学",
        pageTitle: "章句 · 外国文学复习站",
        storageKey: "zhangju-foreign-literature-v2",
        legacyKey: "zhangju-foreign-literature-v1",
        hero: {
          eyebrow: "Foreign Literature · 期末复习", line1: "把重点，", accent: "读成自己的。", ghost: "外",
          lead: "从荷马史诗到古典主义戏剧，沿 {topics} 个专题练习 {total} 道题。读人物的选择，也读情节、诗体和舞台如何赋予这些选择意义。"
        }
      },
      contemporary: {
        ...shared, key: "contemporary", label: "中国当代文学", brandTitle: "当代文学",
        pageTitle: "章句 · 中国当代文学复习站",
        storageKey: "zhangju-contemporary-literature-v1",
        mockSectionDesc: "每卷作答 19 题：选择题 10 道、名词解释 4 道、简答题 4 道、论述题 2 选 1。建议时长和选做方式仅供模拟练习。",
        hero: {
          eyebrow: "Contemporary Chinese Literature · 期末复习", line1: "把文学史，", accent: "读成自己的。", ghost: "当",
          lead: "从《创业史》的父子分歧到《北京折叠》的时间分配，沿 {topics} 个专题练习 {total} 道题，再用 {exams} 套模拟卷检验跨时期比较和论述能力。"
        }
      }
    }
  };
})();
