(window.ZHANGJU_MODULES = window.ZHANGJU_MODULES || []).push({
  "config": {
    "key": "your-subject",
    "label": "示例科目",
    "navLabel": "示例科目",
    "brandTitle": "示例科目",
    "brandSub": "期末复习站",
    "pageTitle": "章句 · 示例科目复习站",
    "footerBrand": "章句 · 复习站",
    "footerNote": "仅供学习交流 · 禁止商用 · 答案供复习参考",
    "storageKey": "zhangju-your-subject-v1",
    "typeSectionDesc": "把这里换成这门课的题型说明。各科进度分别保存在当前浏览器。",
    "periodSectionTitle": "阶段与专题",
    "periodSectionDesc": "点击专题开始练习，或按整个阶段复习。想先看解析，点“看题目”。",
    "heroCardMeta": "{periods} 个阶段 · {topics} 个专题 · {types} 种题型",
    "hero": {
      "eyebrow": "Your Subject · 期末复习",
      "line1": "把知识，",
      "accent": "练成自己的。",
      "ghost": "新",
      "lead": "用一句话介绍这门课的复习范围：沿 {topics} 个专题练习 {total} 道题，把概念、例证和分析连成自己的知识地图。"
    },
    "about": {
      "title": "使用说明与专题导读",
      "intro": "用一两句话说明这门课的复习线索，以及每个专题希望训练的能力。",
      "howTo": [
        {
          "strong": "选择专题",
          "text": "首页点专题开始练。题库可按阶段、专题和题型筛选，也可以搜索关键词。"
        },
        {
          "strong": "辨析概念",
          "text": "选择题作答后显示解析。答对记为掌握，答错进入待复习。"
        },
        {
          "strong": "组织答案",
          "text": "主观题先回忆再展开参考答案，对照要点后如实自评。"
        },
        {
          "strong": "回看难题",
          "text": "“没记住”和“有点模糊”都会进入待复习，再练时尝试换一个例子。"
        }
      ],
      "progressNote": "进度只保存在本浏览器。每门课使用不同的 storageKey，互不影响。",
      "scopeIntro": "共 <strong>{total}</strong> 题，分为 <strong>{topics}</strong> 个专题。",
      "sourcesTitle": "参考资料与延伸阅读",
      "sourcesIntro": "说明题目依据的知识类别，以及延伸阅读链接的用途。",
      "sourcesNote": "练习和查看解析都可以离线完成；访问外部链接需要联网。",
      "disclaimer": "仅供学习交流，禁止商用。参考答案用于组织思路，不作为官方评分标准。",
      "tips": [
        "名词解释：先下定义，再交代关键特征和典型例子。",
        "简答题：分点作答，每点用一句概括加一句例证。",
        "论述题：先亮明判断，再按概念、理由和例子展开。"
      ]
    },
    "ui": {
      "startSequence": "按顺序开始",
      "browsePlaceholder": "搜索题目、关键词",
      "browseIntro": "共 {total} 道题。按阶段、专题和题型筛选，也可以搜索关键词。点开题目查看解析。",
      "sourcesWorkColumn": "文献或资源",
      "sourcesNoteColumn": "阅读要点"
    }
  },
  "bank": {
    "meta": {
      "title": "示例科目复习题库",
      "subtitle": "示例阶段 · 示例专题",
      "version": "1.0",
      "count": 5,
      "description": "把这里换成题库说明。每题关联一个阶段和一个专题；source 说明知识类别、依据与解释。参考答案仅供学习交流，不作评分标准，禁止商用。",
      "updated": "2026-12-27",
      "sources": [
        {
          "title": "Stanford Encyclopedia of Philosophy — Linguistics",
          "url": "https://plato.stanford.edu/entries/linguistics/",
          "usedFor": "示例来源；复制模板后请替换为这门课实际使用的公开资料",
          "accessed": "2026-12-27"
        }
      ]
    },
    "periods": [
      {
        "key": "demo",
        "name": "一、示例阶段",
        "topics": [
          {
            "name": "示例专题：把主题写成一句话",
            "focus": "用一句话说明这个专题的复习线索，帮助学习者把零散知识串起来。"
          }
        ]
      }
    ],
    "types": [
      {
        "key": "knowledge",
        "name": "常识选择题",
        "short": "常识选择",
        "mode": "choice",
        "desc": "把这里换成常识选择题的说明。"
      },
      {
        "key": "termChoice",
        "name": "名词选择题",
        "short": "名词选择",
        "mode": "choice",
        "desc": "把这里换成名词选择题的说明。"
      },
      {
        "key": "term",
        "name": "名词解释",
        "short": "名词解释",
        "mode": "open",
        "desc": "把这里换成名词解释的说明。"
      },
      {
        "key": "short",
        "name": "简答题",
        "short": "简答",
        "mode": "open",
        "desc": "把这里换成简答题的说明。"
      },
      {
        "key": "essay",
        "name": "论述题",
        "short": "论述",
        "mode": "open",
        "desc": "把这里换成论述题的说明。"
      }
    ],
    "items": [
      {
        "id": "demo-k01",
        "period": "一、示例阶段",
        "periodKey": "demo",
        "title": "示例常识选择题",
        "type": "常识选择题",
        "typeKey": "knowledge",
        "mode": "choice",
        "prompt": "这是一道示例常识选择题：编辑时请把题干换成具体问题。",
        "options": [
          "示例选项 A（干扰项）",
          "示例选项 B（正确答案）",
          "示例选项 C（干扰项）",
          "示例选项 D（干扰项）"
        ],
        "answerKey": 1,
        "explanation": "把解析写成知识解释：说明正确选项为什么成立，并简要辨析其他选项。",
        "keyPoints": [],
        "source": {
          "kind": "概念说明",
          "work": "Stanford Encyclopedia of Philosophy — Linguistics",
          "note": "每一题的 source 用来说明题目背后的知识依据；复制模板后请替换为实际的公开来源与自己的知识解释。",
          "refs": [
            {
              "label": "Stanford Encyclopedia of Philosophy — Linguistics",
              "url": "https://plato.stanford.edu/entries/linguistics/"
            }
          ]
        },
        "order": 1,
        "topic": "示例专题：把主题写成一句话"
      },
      {
        "id": "demo-tc02",
        "period": "一、示例阶段",
        "periodKey": "demo",
        "title": "示例名词选择题",
        "type": "名词选择题",
        "typeKey": "termChoice",
        "mode": "choice",
        "prompt": "关于“示例术语”，下列哪一项表述最准确？",
        "options": [
          "与本题干无关的示例表述",
          "只描述了个别现象的示例表述",
          "抓住了定义与关键特征的示例表述",
          "把两个不同概念混为一谈的示例表述"
        ],
        "answerKey": 2,
        "explanation": "先给术语下定义，再点明它区别于相邻概念的关键特征；正确选项应当同时满足这两点。",
        "keyPoints": [],
        "source": {
          "kind": "方法说明",
          "work": "示例题库编写说明",
          "note": "source 由知识类别、文献或观点名称、解释和可选的公开延伸阅读链接组成。",
          "refs": [
            {
              "label": "Stanford Encyclopedia of Philosophy — Linguistics",
              "url": "https://plato.stanford.edu/entries/linguistics/"
            }
          ]
        },
        "order": 2,
        "topic": "示例专题：把主题写成一句话"
      },
      {
        "id": "demo-t03",
        "period": "一、示例阶段",
        "periodKey": "demo",
        "title": "示例名词解释",
        "type": "名词解释",
        "typeKey": "term",
        "mode": "open",
        "prompt": "请解释“示例术语”，并举例说明。",
        "keyPoints": [
          "先下定义",
          "交代关键特征",
          "指出区分标准",
          "举一个典型例子"
        ],
        "answer": "示例术语指：先把定义写完整，再交代它的关键特征和区分标准，最后用一个简短例子说明它如何用于分析。\n\n复制模板后，请把概念解释、记忆要点和例子全部替换为这门课的真实内容。",
        "source": {
          "kind": "方法说明",
          "work": "示例题库编写说明",
          "note": "source 由知识类别、文献或观点名称、解释和可选的公开延伸阅读链接组成。",
          "refs": [
            {
              "label": "Stanford Encyclopedia of Philosophy — Linguistics",
              "url": "https://plato.stanford.edu/entries/linguistics/"
            }
          ]
        },
        "order": 3,
        "explanation": "",
        "topic": "示例专题：把主题写成一句话"
      },
      {
        "id": "demo-s04",
        "period": "一、示例阶段",
        "periodKey": "demo",
        "title": "示例简答题",
        "type": "简答题",
        "typeKey": "short",
        "mode": "open",
        "prompt": "简述示例专题中两个核心概念的联系与区别。",
        "keyPoints": [
          "分别给出定义",
          "指出共同点",
          "指出区别",
          "各举一例说明"
        ],
        "answer": "先分别界定两个概念，再说明它们在研究对象或适用范围上的共同点，随后从判断标准、分析单位或作用方式上指出区别，最后各举一个例子。\n\n简答题建议分点作答，每一点先概括再用一句话展开。",
        "source": {
          "kind": "语言事实",
          "work": "示例语言事实",
          "note": "举例时选用清楚、无争议的语言事实，并说明它支持哪一个概念或结论。"
        },
        "order": 4,
        "explanation": "",
        "topic": "示例专题：把主题写成一句话"
      },
      {
        "id": "demo-e05",
        "period": "一、示例阶段",
        "periodKey": "demo",
        "title": "示例论述题",
        "type": "论述题",
        "typeKey": "essay",
        "mode": "open",
        "prompt": "结合具体例子，论述示例专题的核心问题，并说明你的判断依据。",
        "keyPoints": [
          "亮明中心判断",
          "界定核心概念",
          "分点展开机制或理由",
          "用两个以上例子检验",
          "指出结论的适用范围与限度"
        ],
        "answer": "先亮明中心判断，再界定题目涉及的核心概念，按照“是什么—为什么—怎样体现”的顺序分点展开，并用两个以上具体例子加以检验。最后回扣问题，指出结论适用的条件和可能的限度。\n\n论述题不必追求唯一答案，但观点、概念、例子和推理之间应当保持一致。",
        "source": {
          "kind": "语言事实",
          "work": "示例语言事实",
          "note": "举例时选用清楚、无争议的语言事实，并说明它支持哪一个概念或结论。"
        },
        "order": 5,
        "explanation": "",
        "topic": "示例专题：把主题写成一句话"
      }
    ]
  }
});
