import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState
} from 'react';
import PropTypes from 'prop-types';


const STORAGE_KEY = 'agenticTutorLanguage';

const EN_TO_ZH = {
  "Agentic STEM Education": "智能体 STEM 教育",
  "Personalized Learning Platform": "个性化学习平台",
  "Student and instructor workspaces are separated so each role sees only the tools needed for learning and teaching.": "学生端与教师端相互独立，每种角色只会看到学习或教学所需的功能。",
  "Student": "学生",
  "Teacher": "教师",
  "🎓 Student": "🎓 学生",
  "🧑‍🏫 Teacher": "🧑‍🏫 教师",
  "Assignments, tutor and progress": "作业、智能导师与学习进度",
  "Question bank, publishing and analytics": "题库、发布与学习分析",
  "Login": "登录",
  "Register": "注册",
  "Student Access": "学生登录",
  "Teacher Access": "教师登录",
  "Sign in with your student account.": "使用学生账号登录。",
  "Create a student account.": "创建学生账号。",
  "Sign in to the instructor workspace.": "登录教师工作区。",
  "Teacher registration requires an invite code.": "教师注册需要邀请码。",
  "Name": "姓名",
  "Email": "邮箱",
  "Password": "密码",
  "Teacher Invite Code": "教师邀请码",
  "Your name": "你的姓名",
  "Enter teacher invite code": "请输入教师邀请码",
  "At least 6 characters": "至少 6 个字符",
  "At least 8 characters": "至少 8 个字符",
  "Please wait...": "请稍候...",
  "Login →": "登录 →",
  "Create Account →": "创建账号 →",
  "Authentication failed.": "登录或注册失败。",
  "Logout": "退出登录",
  "End study session": "结束学习会话",
  "Agentic STEM Education Platform": "智能体 STEM 教育平台",
  "Student Workspace": "学生工作区",
  "Learning Dashboard": "学习主页",
  "Choose an assignment and work with the adaptive AI tutor.": "选择一道作业，并与自适应 AI 导师一起学习。",
  "Course": "课程",
  "Question Type": "题型",
  "All question types": "全部题型",
  "Coding Task": "编程题",
  "Debugging": "调试题",
  "Conceptual": "概念题",
  "API Usage": "API 使用",
  "Code Review": "代码审查",
  "Assignments": "作业",
  "Loading assignments...": "正在加载作业...",
  "No assignments available for this filter.": "当前筛选条件下没有可用作业。",
  "Write and test code in the editor.": "在编辑器中编写并测试代码。",
  "Inspect and repair a programming issue.": "检查并修复程序问题。",
  "Explain your reasoning in natural language.": "使用自然语言解释你的思路。",
  "Describe or demonstrate the relevant API usage.": "描述或演示相关 API 的使用方式。",
  "Inspect code quality, clarity, and design.": "检查代码质量、清晰度与设计。",
  "Learning objective:": "学习目标：",
  "Not specified": "未指定",
  "Start Assignment →": "开始作业 →",
  "Review Assignment →": "查看作业 →",
  "Study Progress": "学习进度",
  "Submitted": "已提交",
  "Select Course": "选择课程",
  "Code Workspace": "代码工作区",
  "Debugging Workspace": "调试工作区",
  "Conceptual Response": "概念题回答",
  "API Usage Response": "API 使用回答",
  "Code Review Workspace": "代码审查工作区",
  "Submit Code": "提交代码",
  "Submit Debugged Code": "提交调试后的代码",
  "Submit Response": "提交回答",
  "Submit Review Code": "提交审查代码",
  "Your code": "你的代码",
  "Your corrected code": "你修正后的代码",
  "Your explanation": "你的解释",
  "Your answer or example": "你的回答或示例",
  "Code under review": "待审查代码",
  "Implement your solution in the editor. You can ask the tutor for guidance at any time.": "在编辑器中完成你的解答。你可以随时向智能导师寻求引导。",
  "Inspect the code, identify the issue, and revise the implementation.": "检查代码、定位问题并修改实现。",
  "Explain your reasoning in your own words. Code is optional unless the question asks for it.": "请用自己的话解释思路。除非题目明确要求，否则代码是可选的。",
  "Describe how you would use the API. Include a small code example when useful.": "说明你会如何使用该 API；必要时可以给出一个简短代码示例。",
  "Inspect the code and use the tutor to discuss clarity, design, and possible improvements.": "检查代码，并与智能导师讨论清晰度、设计和可改进之处。",
  "Explain your reasoning here...": "在这里解释你的思路...",
  "Write your answer or API usage example here...": "在这里写下你的回答或 API 使用示例...",
  "Your response is saved as the current submission content and is also available to the tutor.": "你的回答会作为当前提交内容保存，也会提供给智能导师作为上下文。",
  "Adaptive Tutor": "自适应智能导师",
  "State:": "状态：",
  "Confusion:": "困惑度：",
  "Engagement:": "参与度：",
  "Question type:": "题型：",
  "Ask Tutor": "询问导师",
  "Ask for a hint or explain where you are stuck...": "请求提示，或说明你卡住的地方...",
  "Tutor is thinking...": "导师正在思考...",
  "Submitting...": "正在提交...",
  "Submitted successfully.": "提交成功。",
  "Focused": "专注",
  "Slightly Confused": "轻度困惑",
  "Confused": "困惑",
  "Instructor Workspace": "教师工作区",
  "Teacher Dashboard": "教师主页",
  "Manage courses, assignments and adaptive tutoring policies.": "管理课程、作业与自适应教学策略。",
  "Student Analytics": "学生学习分析",
  "Class Analytics": "班级学习分析",
  "Question Bank": "题库",
  "+ Create Question": "+ 创建题目",
  "My Courses": "我的课程",
  "Create Course": "创建课程",
  "Add a new programming course to your workspace.": "向教师工作区添加新的编程课程。",
  "Course Title": "课程名称",
  "Description": "描述",
  "Language": "语言",
  "Short course description...": "简要课程描述...",
  "Creating...": "正在创建...",
  "Selected Course": "当前课程",
  "Max Hint": "最大提示等级",
  "Published Assignments": "已发布作业",
  "Recent tasks for the selected course": "当前课程最近发布的任务",
  "Assignment Studio": "作业工作室",
  "Coding Assignment Builder": "编程作业编辑器",
  "Configure learning goals, starter code and AI hint policy.": "配置学习目标、初始代码和 AI 提示策略。",
  "Assignment Title": "作业标题",
  "Problem Description": "题目描述",
  "Learning Objective": "学习目标",
  "Starter Code": "初始代码",
  "Maximum AI Hint Level": "最大 AI 提示等级",
  "AI Tutoring Policy": "AI 教学策略",
  "The adaptive tutor will never exceed the selected maximum hint level.": "自适应导师不会超过教师设置的最大提示等级。",
  "Publish Assignment": "发布作业",
  "Publishing...": "正在发布...",
  "No assignments published for this course.": "当前课程尚未发布作业。",
  "No course selected": "未选择课程",
  "Select a course first.": "请先选择课程。",
  "Select a course to view its assignments.": "选择课程后查看作业。",
  "What should the student understand?": "学生应该理解什么？",
  "Describe the programming task...": "描述编程任务...",
  "Python Fundamentals": "Python 基础",
  "Review scraped questions, edit metadata, validate, and publish selected items to a course.": "审核抓取题目、编辑元数据、验证题目，并将选中的题目发布到课程。",
  "Search title, description, concept...": "搜索标题、描述或知识点...",
  "All sources": "全部来源",
  "All validation states": "全部验证状态",
  "Validated": "已验证",
  "Not validated": "未验证",
  "Questions": "题目",
  "Review Question": "审核题目",
  "Hidden tests and reference solution stay on the teacher side.": "隐藏测试与参考答案仅保留在教师端。",
  "Title": "标题",
  "Source": "来源",
  "Difficulty": "难度",
  "Max Hint Level": "最大提示等级",
  "Concepts": "知识点",
  "Function Name": "函数名",
  "Source URL": "来源链接",
  "Visible examples": "可见示例",
  "Hidden Tests (JSON array)": "隐藏测试（JSON 数组）",
  "Reference Solution / Answer": "参考解答 / 答案",
  "Save Changes": "保存修改",
  "Saving...": "正在保存...",
  "Publish": "发布",
  "Published Max Hint": "发布后的最大提示等级",
  "Optional": "可选",
  "easy / medium / hard": "简单 / 中等 / 困难",
  "Save to Question Bank": "保存到题库",
  "Quality Score (0-1)": "质量评分（0-1）",
  "Learning Objectives (comma-separated)": "学习目标（逗号分隔）",
  "Visible Examples (JSON array)": "可见示例（JSON 数组）",
  "Learner Intelligence": "学习者智能分析",
  "Monitor learner state, concept mastery, misconceptions and submissions.": "监测学习者状态、知识点掌握度、错误概念和提交记录。",
  "Selected Learner": "当前学习者",
  "Current learner state": "当前学习状态",
  "Current participation": "当前参与状态",
  "Avg. Mastery": "平均掌握度",
  "Across tracked concepts": "基于已跟踪知识点",
  "Active Issues": "当前问题",
  "Unresolved misconceptions": "未解决的错误概念",
  "Profile": "画像",
  "Learner Overview": "学习者概览",
  "Longitudinal learner characteristics and current state.": "长期学习者特征与当前学习状态。",
  "Personality": "学习风格概况",
  "Learning Preference": "学习偏好",
  "Current Learning State": "当前学习状态",
  "Knowledge Model": "知识模型",
  "Concept Mastery": "知识点掌握度",
  "Estimated mastery for each tracked programming concept.": "每个已跟踪编程知识点的估计掌握度。",
  "No mastery data yet.": "暂时没有掌握度数据。",
  "Diagnostic Memory": "诊断记忆",
  "Misconception History": "错误概念历史",
  "Recurring learner difficulties detected across tutoring interactions.": "在多次辅导交互中检测到的重复学习困难。",
  "No misconception records.": "暂时没有错误概念记录。",
  "Active": "进行中",
  "Resolved": "已解决",
  "Occurrences:": "出现次数：",
  "Work History": "学习记录",
  "Student Submissions": "学生提交记录",
  "Review submitted code and recent assignment activity.": "查看学生提交内容与最近的作业活动。",
  "View Code": "查看内容",
  "Hide Code": "隐藏内容",
  "No submissions yet.": "暂时没有提交记录。",
  "No student selected": "未选择学生",
  "Unknown": "未知",
  "Unknown time": "未知时间",
  "Class Snapshot": "班级概览",
  "Quick indicators for the current cohort.": "当前班级的快速指标。",
  "Students": "学生",
  "Tracked learners": "已跟踪学习者",
  "Submissions": "提交次数",
  "Recorded attempts": "已记录尝试",
  "Avg. Confusion": "平均困惑度",
  "Current class state": "当前班级状态",
  "Avg. Engagement": "平均参与度",
  "Participation level": "参与水平",
  "Average Mastery": "平均掌握度",
  "Average mastery across tracked programming concepts.": "所有已跟踪编程知识点的平均掌握度。",
  "Class Concept Mastery": "班级知识点掌握度",
  "Class Misconceptions": "班级错误概念",
  "Common learner difficulties across the class.": "班级中常见的学习困难。",
  "Diagnostic Trends": "诊断趋势",
  "Misconception Types": "错误概念类型",
  "Top Issue": "主要问题",
  "Tracked Concepts": "已跟踪知识点",
  "Overview": "概览",
  "None": "无",
  "No misconception records yet.": "暂时没有错误概念记录。",
  "← Teacher Dashboard": "← 返回教师主页",
  "← Assignments": "← 返回作业",

  "Teacher Agent": "教师智能体",
  "Instructional Recommendation": "教学建议",
  "Observation": "观察结果",
  "Recommended Intervention": "建议干预措施",
  "Confusion": "困惑度",
  "Engagement": "参与度",
  "High Priority": "高优先级",
  "Medium Priority": "中优先级",
  "Low Priority": "低优先级",
  "Total occurrences": "总出现次数",
  "student records": "学生记录",
  "students affected": "学生受影响",
  "Review this concept with the class and provided additional scaffolding activities.": "建议全班复习该知识点，并提供额外的支架式学习活动。",
  "Review this concept with the class and provide additional scaffolding activities.": "建议全班复习该知识点，并提供额外的支架式学习活动。",
  "function_definition": "函数定义",
  "lists": "列表",
  "selenium": "Selenium",
  "python": "Python",
  "rounding": "舍入",
  "missing_function_definition": "缺少函数定义",
  "missing_rounding_function_call": "缺少舍入函数调用",
  "irrelevant_code_submission": "提交内容与题目无关",


  "Next Assignment →": "下一题 →",
  "AI Tutor": "AI 导师",
  "Max hint level:": "最大提示等级：",
  "Hint": "提示",

  "Teacher Content Workspace": "教师内容工作区",
  "Loading question bank...": "正在加载题库...",
  "No questions match these filters.": "没有符合当前筛选条件的题目。",
  "review": "待审核",
  "Select a question to review it.": "请选择一道题目进行审核。",
  "Publish to Course": "发布到课程",
  "Instructor-authored content": "教师创建内容",
  "Create a reusable question-bank item first, then review and publish it to a course.": "先创建一个可复用的题库条目，然后审核并发布到课程。",
  "← Question Bank": "← 返回题库",
  "Constraints (comma-separated)": "约束（逗号分隔）",
  "Question saved successfully": "题目保存成功",
  "coding_task": "编程题",
  "debugging": "调试题",
  "conceptual": "概念题",
  "api_usage": "API 使用",
  "code_review": "代码审查",
  "Back": "返回",
  "课程加载失败，请检查后端服务。": "Failed to load courses.",
  "作业加载失败。": "Failed to load assignments.",
  "课程加载失败，请确认 FastAPI 后端正在运行。": "Failed to load courses.",
  "请输入课程名称。": "Please enter a course title.",
  "课程创建成功 ✓": "Course created successfully ✓",
  "请先选择课程。": "Please select a course first.",
  "请输入作业名称。": "Please enter an assignment title.",
  "请输入作业描述。": "Please enter an assignment description.",
  "作业发布成功 ✓": "Assignment published successfully ✓",
  "请输入题目标题。": "Please enter a question title.",
  "请输入题目描述。": "Please enter a question description.",
  "题目保存成功 ✓": "Question saved successfully ✓",
  "请先选择要发布到的课程。": "Please select a target course.",
  "成功": "Success",
  "失败": "Failed",
  "已发布": "Published",
  "学生学习数据加载失败。": "Failed to load student analytics.",
  "无法加载学生数据。": "Failed to load students.",
  "无法加载班级学习数据，请检查后端服务。": "Failed to load class analytics.",
  "当前没有选择 Assignment。": "No assignment is currently selected.",
  "请先完成当前作答内容。": "Please complete your response first.",
  "Tutor 暂时没有返回内容。": "The tutor did not return a response.",
  "Tutor 服务暂时无法连接。": "The tutor service is temporarily unavailable.",
  "专注 (Focused)": "Focused",
  "轻度困惑 (Slightly Confused)": "Slightly Confused",
  "困惑 (Confused)": "Confused",
  "你好！选择一个 Assignment 后，我们就可以开始学习啦 🤖✨": "Hello! Choose an assignment and we can start learning. 🤖✨",
  "Delete permanently": "永久删除",
  "Deleting...": "正在删除...",
  "Assignment permanently deleted.": "作业已永久删除。",
  "Delete failed:": "删除失败：",
  "Submission": "提交",
  "Status": "状态",
  "Graded": "已批改",
  "Awaiting grading": "待批改",
  "Review / Grade": "查看 / 批改",
  "Hide details": "收起详情",
  "Score": "成绩",
  "Score (0-100)": "成绩（0–100）",
  "Teacher feedback": "教师评语",
  "Write feedback for the student...": "为学生填写评语...",
  "Save grading": "保存批改",
  "Saving grading...": "正在保存批改...",
  "Grading saved.": "批改已保存。",
  "Failed to save grading.": "批改保存失败。",
  "Score must be between 0 and 100.": "成绩必须在 0 到 100 之间。",
  "Assignment": "作业",

};

const ZH_TO_EN = Object.fromEntries(
  Object.entries(EN_TO_ZH).map(
    ([english, chinese]) => [
      chinese,
      english
    ]
  )
);


function normalizeLanguage(value) {
  return value === 'zh'
    ? 'zh'
    : 'en';
}


function translateDynamicText(
  text,
  language
) {
  const trimmed = text.trim();

  if (!trimmed) {
    return text;
  }

  if (language === 'zh') {
    let match = trimmed.match(
      /^(\d+) available$/
    );

    if (match) {
      return `${match[1]} 道可用作业`;
    }

    match = trimmed.match(
      /^(\d+) of (\d+) submitted$/
    );

    if (match) {
      return `已提交 ${match[1]} / ${match[2]}`;
    }

    match = trimmed.match(
      /^Hint (\d+)$/
    );

    if (match) {
      return `提示 ${match[1]}`;
    }

    match = trimmed.match(
      /^✓\s*Submitted$/
    );

    if (match) {
      return '✓ 已提交';
    }

    match = trimmed.match(
      /^✅\s*(.+)$/
    );

    if (match) {
      const inner =
        EN_TO_ZH[match[1]]
        ||
        translateDynamicText(
          match[1],
          language
        );

      return `✅ ${inner}`;
    }

    match = trimmed.match(
      /^Submission #(\d+)(.*)$/
    );

    if (match) {
      return `提交 #${match[1]}${match[2]}`;
    }

    match = trimmed.match(
      /^Participant:\s*(.*)$/
    );

    if (match) {
      return `学生：${match[1]}`;
    }

    match = trimmed.match(
      /^(\d+) shown$/
    );

    if (match) {
      return `显示 ${match[1]} 条`;
    }

    if (trimmed === 'review') {
      return '待审核';
    }

    match = trimmed.match(
      /^Review Question #(\d+)$/
    );

    if (match) {
      return `审核题目 #${match[1]}`;
    }

    match = trimmed.match(
      /^(\d+)\s+students?$/
    );

    if (match) {
      return `${match[1]} 名学生`;
    }

    match = trimmed.match(
      /^(\d+)\s+student records?$/
    );

    if (match) {
      return `${match[1]} 条学生记录`;
    }

    match = trimmed.match(
      /^(\d+)% of students affected$/
    );

    if (match) {
      return `${match[1]}% 的学生受到影响`;
    }

    match = trimmed.match(
      /^(\d+) of (\d+) students show difficulty with ['"]?(.+?)['"]?\.$/
    );

    if (match) {
      const issue =
        EN_TO_ZH[match[3]]
        ||
        match[3];

      return `${match[1]} / ${match[2]} 名学生在“${issue}”方面存在困难。`;
    }

    match = trimmed.match(
      /^(high|medium|low)\s+priority$/i
    );

    if (match) {
      const level =
        match[1].toLowerCase();

      if (level === 'high') {
        return '高优先级';
      }

      if (level === 'medium') {
        return '中优先级';
      }

      return '低优先级';
    }

    match = trimmed.match(
      /^Review this concept with the class and provide(?:d)? additional scaffolding activities\.$/i
    );

    if (match) {
      return '建议全班复习该知识点，并提供额外的支架式学习活动。';
    }
  }

  if (language === 'en') {
    let match = trimmed.match(
      /^(\d+) 道可用作业$/
    );

    if (match) {
      return `${match[1]} available`;
    }

    match = trimmed.match(
      /^已提交 (\d+) \/ (\d+)$/
    );

    if (match) {
      return `${match[1]} of ${match[2]} submitted`;
    }

    match = trimmed.match(
      /^提示 (\d+)$/
    );

    if (match) {
      return `Hint ${match[1]}`;
    }

    match = trimmed.match(
      /^提交 #(\d+)(.*)$/
    );

    if (match) {
      return `Submission #${match[1]}${match[2]}`;
    }

    match = trimmed.match(
      /^学生：\s*(.*)$/
    );

    if (match) {
      return `Participant: ${match[1]}`;
    }

    match = trimmed.match(
      /^显示 (\d+) 条$/
    );

    if (match) {
      return `${match[1]} shown`;
    }

    if (trimmed === '待审核') {
      return 'review';
    }

    match = trimmed.match(
      /^审核题目 #(\d+)$/
    );

    if (match) {
      return `Review Question #${match[1]}`;
    }

    match = trimmed.match(
      /^(\d+) 名学生$/
    );

    if (match) {
      return `${match[1]} students`;
    }

    match = trimmed.match(
      /^(\d+) 条学生记录$/
    );

    if (match) {
      return `${match[1]} student records`;
    }

    match = trimmed.match(
      /^(\d+)% 的学生受到影响$/
    );

    if (match) {
      return `${match[1]}% of students affected`;
    }

    match = trimmed.match(
      /^(\d+) \/ (\d+) 名学生在“(.+)”方面存在困难。$/
    );

    if (match) {
      const issue =
        ZH_TO_EN[match[3]]
        ||
        match[3];

      return `${match[1]} of ${match[2]} students show difficulty with '${issue}'.`;
    }

    if (trimmed === '高优先级') {
      return 'high priority';
    }

    if (trimmed === '中优先级') {
      return 'medium priority';
    }

    if (trimmed === '低优先级') {
      return 'low priority';
    }

    if (
      trimmed
      ===
      '建议全班复习该知识点，并提供额外的支架式学习活动。'
    ) {
      return 'Review this concept with the class and provide additional scaffolding activities.';
    }
  }

  return text;
}

export function translateText(
  text,
  language
) {
  if (
    typeof text !== 'string'
    ||
    !text
  ) {
    return text;
  }

  const leading =
    text.match(/^\s*/)?.[0]
    ||
    '';

  const trailing =
    text.match(/\s*$/)?.[0]
    ||
    '';

  const core =
    text.trim();

  if (!core) {
    return text;
  }

  let translated = core;

  if (language === 'zh') {
    translated =
      EN_TO_ZH[core]
      ||
      EN_TO_ZH[
        ZH_TO_EN[core]
      ]
      ||
      translateDynamicText(
        core,
        language
      );
  } else {
    translated =
      ZH_TO_EN[core]
      ||
      translateDynamicText(
        core,
        language
      );
  }

  return (
    leading
    +
    translated
    +
    trailing
  );
}


function shouldSkipNode(node) {
  const parent =
    node.parentElement;

  if (!parent) {
    return true;
  }

  if (
    parent.closest(
      'script, style, pre, code, .monaco-editor, [data-no-translate="true"]'
    )
  ) {
    return true;
  }

  return false;
}


function localizeElement(
  root,
  language
) {
  if (!root) {
    return;
  }

  const translateAttributes =
    element => {
      if (
        !(element instanceof Element)
      ) {
        return;
      }

      if (element.closest('script, style, pre, code, .monaco-editor, [data-no-translate="true"]')) return;
      [
        'placeholder',
        'title',
        'aria-label'
      ].forEach(attribute => {
        if (
          element.hasAttribute(
            attribute
          )
        ) {
          const current =
            element.getAttribute(
              attribute
            );

          const translated =
            translateText(
              current,
              language
            );

          if (
            translated !== current
          ) {
            element.setAttribute(
              attribute,
              translated
            );
          }
        }
      });
    };


  if (root instanceof Element) {
    translateAttributes(
      root
    );
  }


  const walker =
    document.createTreeWalker(
      root,
      NodeFilter.SHOW_TEXT
    );


  const textNodes = [];

  let node =
    walker.nextNode();

  while (node) {
    textNodes.push(
      node
    );

    node =
      walker.nextNode();
  }


  textNodes.forEach(
    textNode => {
      if (
        shouldSkipNode(
          textNode
        )
      ) {
        return;
      }

      const current =
        textNode.nodeValue;

      const translated =
        translateText(
          current,
          language
        );

      if (
        translated !== current
      ) {
        textNode.nodeValue =
          translated;
      }
    }
  );


  if (
    root.querySelectorAll
  ) {
    root
      .querySelectorAll('*')
      .forEach(
        translateAttributes
      );
  }
}


const I18nContext =
  createContext(null);


export function I18nProvider({
  children, legacyOnly = false
}) {
  const initialLanguage =
    normalizeLanguage(
      window.localStorage.getItem(
        STORAGE_KEY
      )
      ||
      (
        navigator.language
          ?.toLowerCase()
          .startsWith('zh')
          ? 'zh'
          : 'en'
      )
    );

  const [
    language,
    setLanguageState
  ] = useState(
    initialLanguage
  );


  const setLanguage =
    nextLanguage => {
      const normalized =
        normalizeLanguage(
          nextLanguage
        );

      window.localStorage.setItem(
        STORAGE_KEY,
        normalized
      );

      setLanguageState(
        normalized
      );
    };


  const toggleLanguage = () => {
    setLanguage(
      language === 'en'
        ? 'zh'
        : 'en'
    );
  };


  const t = value =>
    translateText(
      value,
      language
    );


  useEffect(() => {
    document.documentElement.lang =
      language === 'zh'
        ? 'zh-CN'
        : 'en';

    const inScope = node => !legacyOnly || Boolean((node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement)?.closest('[data-legacy-i18n]'));
    const localize = node => {
      if (inScope(node)) localizeElement(node, language);
      else node.querySelectorAll?.('[data-legacy-i18n]').forEach(root => localizeElement(root, language));
    };
    localize(document.body);

    const observer =
      new MutationObserver(
        mutations => {
          mutations.forEach(
            mutation => {
              if (
                mutation.type
                ===
                'characterData'
              ) {
                const textNode =
                  mutation.target;

                if (
                  inScope(textNode) && !shouldSkipNode(
                    textNode
                  )
                ) {
                  const current =
                    textNode.nodeValue;

                  const translated =
                    translateText(
                      current,
                      language
                    );

                  if (
                    translated
                    !==
                    current
                  ) {
                    textNode.nodeValue =
                      translated;
                  }
                }

                return;
              }

              mutation
                .addedNodes
                .forEach(
                  addedNode => {
                    if (
                      addedNode.nodeType
                      ===
                      Node.TEXT_NODE
                    ) {
                      if (
                        inScope(addedNode) && !shouldSkipNode(
                          addedNode
                        )
                      ) {
                        addedNode.nodeValue =
                          translateText(
                            addedNode.nodeValue,
                            language
                          );
                      }
                    } else if (
                      addedNode.nodeType
                      ===
                      Node.ELEMENT_NODE
                    ) {
                      localize(addedNode);
                    }
                  }
                );
            }
          );
        }
      );

    observer.observe(
      document.body,
      {
        childList: true,
        characterData: true,
        subtree: true
      }
    );

    return () => {
      observer.disconnect();
    };
  }, [language, legacyOnly]);


  const value = useMemo(
    () => ({
      language,
      setLanguage,
      toggleLanguage,
      t
    }),
    [language]
  );


  return (
    <I18nContext.Provider
      value={value}
    >
      {children}
    </I18nContext.Provider>
  );
}


I18nProvider.propTypes = {
  legacyOnly: PropTypes.bool,
  children:
    PropTypes.node.isRequired
};


export function useI18n() {
  const value =
    useContext(
      I18nContext
    );

  if (!value) {
    throw new Error(
      'useI18n must be used inside I18nProvider'
    );
  }

  return value;
}


export function LanguageToggle({
  dark = false
}) {
  const {
    language,
    setLanguage
  } = useI18n();

  const baseStyle = {
    borderRadius: '8px',
    border: dark
      ? '1px solid #4A4A4A'
      : '1px solid #D0D5DD',
    padding: '6px 9px',
    fontSize: '12px',
    fontWeight: 700,
    cursor: 'pointer'
  };

  return (
    <div
      data-no-translate="true"
      style={{
        display: 'flex',
        gap: '5px'
      }}
    >
      <button
        type="button"
        onClick={() =>
          setLanguage('en')
        }
        style={{
          ...baseStyle,
          backgroundColor:
            language === 'en'
              ? (
                  dark
                    ? '#FFFFFF'
                    : '#243B53'
                )
              : (
                  dark
                    ? '#2A2A2A'
                    : '#FFFFFF'
                ),
          color:
            language === 'en'
              ? (
                  dark
                    ? '#181818'
                    : '#FFFFFF'
                )
              : (
                  dark
                    ? '#FFFFFF'
                    : '#667085'
                )
        }}
      >
        EN
      </button>

      <button
        type="button"
        onClick={() =>
          setLanguage('zh')
        }
        style={{
          ...baseStyle,
          backgroundColor:
            language === 'zh'
              ? (
                  dark
                    ? '#FFFFFF'
                    : '#243B53'
                )
              : (
                  dark
                    ? '#2A2A2A'
                    : '#FFFFFF'
                ),
          color:
            language === 'zh'
              ? (
                  dark
                    ? '#181818'
                    : '#FFFFFF'
                )
              : (
                  dark
                    ? '#FFFFFF'
                    : '#667085'
                )
        }}
      >
        中文
      </button>
    </div>
  );
}


LanguageToggle.propTypes = {
  dark:
    PropTypes.bool
};
