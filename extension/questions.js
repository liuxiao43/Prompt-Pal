// questions.js — question sets for free-form categories AND student modes.
// Each question: { id, title, options: [{ label, value }] }

const QUESTION_SETS = {
  writing: [
    { id: "type", title: "What are you writing?", options: [
      { label: "✉️ Email", value: "email" },
      { label: "📝 Essay / Article", value: "essay" },
      { label: "📄 Resume / Cover Letter", value: "resume" },
      { label: "📱 Social media post", value: "social post" },
    ]},
    { id: "tone", title: "Pick a tone", options: [
      { label: "💼 Professional", value: "professional" },
      { label: "😊 Friendly & casual", value: "friendly and casual" },
      { label: "🔥 Persuasive", value: "persuasive" },
      { label: "🎓 Academic", value: "academic" },
    ]},
    { id: "length", title: "How long?", options: [
      { label: "⚡ Short (1 paragraph)", value: "short, around 1 paragraph" },
      { label: "📄 Medium (3-5 paragraphs)", value: "medium length, 3-5 paragraphs" },
      { label: "📚 Detailed (full piece)", value: "detailed and comprehensive" },
    ]},
    { id: "audience", title: "Who is the audience?", options: [
      { label: "👔 Hiring managers", value: "hiring managers and professionals" },
      { label: "🎓 Students / general readers", value: "students and general readers" },
      { label: "🏢 Clients / customers", value: "clients and customers" },
      { label: "🌍 General public", value: "a general audience" },
    ]},
  ],

  coding: [
    { id: "task", title: "What do you need help with?", options: [
      { label: "🛠 Write new code", value: "write working code" },
      { label: "🐞 Debug an issue", value: "debug and fix an issue" },
      { label: "📖 Explain code", value: "explain how the code works" },
      { label: "♻️ Refactor / improve", value: "refactor and improve existing code" },
    ]},
    { id: "language", title: "Which language?", options: [
      { label: "🟨 JavaScript / TypeScript", value: "JavaScript/TypeScript" },
      { label: "🐍 Python", value: "Python" },
      { label: "☕ Java / C#", value: "Java or C#" },
      { label: "🌐 HTML / CSS / Web", value: "HTML, CSS, and web technologies" },
    ]},
    { id: "level", title: "Your skill level?", options: [
      { label: "🌱 Beginner", value: "beginner — explain every step in plain language" },
      { label: "🧑‍💻 Intermediate", value: "intermediate — assume I know the basics" },
      { label: "🚀 Advanced", value: "advanced — be concise, skip the basics" },
    ]},
    { id: "format", title: "Output format?", options: [
      { label: "💻 Just code", value: "code only, minimal commentary" },
      { label: "🪜 Step-by-step + code", value: "step-by-step explanation with code blocks" },
      { label: "📊 Code + tradeoffs", value: "code plus tradeoffs and alternatives" },
    ]},
  ],

  studying: [
    { id: "goal", title: "What's your goal?", options: [
      { label: "📖 Understand a concept", value: "deeply understand a concept" },
      { label: "🧠 Memorize for a test", value: "memorize and prepare for a test" },
      { label: "✏️ Solve a problem", value: "solve a specific problem step by step" },
      { label: "📝 Summarize material", value: "summarize material clearly" },
    ]},
    { id: "level", title: "Your level?", options: [
      { label: "🎒 High school", value: "high school level" },
      { label: "🎓 College", value: "college level" },
      { label: "👨‍🏫 Graduate / Expert", value: "graduate/expert level" },
    ]},
    { id: "format", title: "How should it be structured?", options: [
      { label: "🪜 Step-by-step", value: "step-by-step explanation" },
      { label: "📋 Bullet summary", value: "bullet-point summary" },
      { label: "🧩 Examples + analogies", value: "examples and real-world analogies" },
      { label: "❓ Practice questions", value: "include practice questions with answers" },
    ]},
    { id: "depth", title: "How detailed?", options: [
      { label: "⚡ Quick overview", value: "quick high-level overview" },
      { label: "📚 In-depth", value: "in-depth detailed breakdown" },
    ]},
  ],

  business: [
    { id: "type", title: "What kind of output?", options: [
      { label: "📈 Marketing strategy", value: "marketing strategy" },
      { label: "💡 Idea analysis", value: "business idea analysis" },
      { label: "📊 Pitch / proposal", value: "pitch or proposal" },
      { label: "📣 Ad / sales copy", value: "ad or sales copy" },
    ]},
    { id: "tone", title: "Brand tone?", options: [
      { label: "💼 Corporate", value: "corporate and professional" },
      { label: "🚀 Bold", value: "bold and disruptive" },
      { label: "😊 Warm", value: "warm and approachable" },
      { label: "🎯 Data-driven", value: "data-driven and analytical" },
    ]},
    { id: "audience", title: "Target audience?", options: [
      { label: "🏢 B2B", value: "B2B enterprise decision-makers" },
      { label: "🛍 B2C", value: "B2C consumers" },
      { label: "💰 Investors", value: "investors and stakeholders" },
      { label: "👥 Internal team", value: "internal team members" },
    ]},
    { id: "format", title: "Format?", options: [
      { label: "📋 Bullet breakdown", value: "structured bullet-point breakdown" },
      { label: "📄 Full document", value: "full polished document" },
      { label: "🪜 Step-by-step plan", value: "actionable step-by-step plan" },
    ]},
  ],

  general: [
    { id: "intent", title: "What do you actually want?", options: [
      { label: "💡 Brainstorm ideas", value: "brainstorm ideas" },
      { label: "📖 Explanation", value: "a clear explanation" },
      { label: "🪜 Step-by-step guide", value: "a step-by-step guide" },
      { label: "✅ Direct answer", value: "a direct, concise answer" },
    ]},
    { id: "tone", title: "Tone?", options: [
      { label: "💼 Professional", value: "professional" },
      { label: "😊 Friendly", value: "friendly and conversational" },
      { label: "🎓 Expert", value: "expert and technical" },
    ]},
    { id: "length", title: "How detailed?", options: [
      { label: "⚡ Short", value: "short and concise" },
      { label: "📄 Medium", value: "moderately detailed" },
      { label: "📚 Comprehensive", value: "comprehensive and thorough" },
    ]},
    { id: "format", title: "Output format?", options: [
      { label: "📋 Bullet list", value: "bullet list" },
      { label: "📝 Paragraph", value: "well-written paragraphs" },
      { label: "🪜 Step-by-step", value: "numbered step-by-step format" },
    ]},
  ],
};

// ===== Student Tools =====
// Each mode has a meta block (label/description/role) + its question set.
const STUDENT_MODES = {
  assignment: {
    label: "📝 Assignment",
    description: "Essays, discussion posts, short answers, reflections.",
    role: "You are an expert academic tutor helping a university student.",
    questions: [
      { id: "type", title: "What type of assignment?", options: [
        { label: "📑 Essay", value: "university-level essay" },
        { label: "💬 Discussion post", value: "online discussion post" },
        { label: "✏️ Short answer", value: "short-answer response" },
        { label: "🪞 Reflection", value: "personal reflection paper" },
        { label: "📚 Homework response", value: "homework response" },
      ]},
      { id: "tone", title: "What tone?", options: [
        { label: "🎓 Academic", value: "formal academic" },
        { label: "💬 Conversational academic", value: "conversational but academic" },
        { label: "🪞 Reflective", value: "reflective and personal" },
        { label: "🔥 Persuasive", value: "persuasive" },
      ]},
      { id: "citation", title: "Citation style?", options: [
        { label: "📘 APA", value: "APA" },
        { label: "📕 MLA", value: "MLA" },
        { label: "📗 Chicago", value: "Chicago" },
        { label: "📙 IEEE", value: "IEEE" },
        { label: "🚫 None needed", value: "no citations needed" },
      ]},
      { id: "length", title: "How long?", options: [
        { label: "⚡ Short (~150 words)", value: "around 150 words" },
        { label: "📄 Medium (~400 words)", value: "around 400 words" },
        { label: "📚 Long (~800+ words)", value: "around 800 or more words" },
      ]},
      { id: "complexity", title: "How should it sound?", options: [
        { label: "🌱 Simple & clear", value: "simple and easy to read" },
        { label: "🎓 Formal", value: "formal university level" },
        { label: "🧠 Advanced", value: "advanced, with sophisticated vocabulary" },
      ]},
    ],
  },

  study: {
    label: "📚 Study",
    description: "Exam prep, study guides, flashcards, tutoring.",
    role: "You are a patient and skilled tutor preparing a student for exams.",
    questions: [
      { id: "format", title: "What do you want?", options: [
        { label: "🃏 Flashcards", value: "a set of flashcards (Q on one side, A on the other)" },
        { label: "📑 Study guide", value: "a complete study guide" },
        { label: "❓ Practice quiz", value: "a practice quiz with answer key" },
        { label: "📝 Summary", value: "a focused summary" },
        { label: "🪜 Step-by-step tutoring", value: "step-by-step tutoring on the topic" },
      ]},
      { id: "difficulty", title: "Difficulty level?", options: [
        { label: "🟢 Beginner", value: "beginner" },
        { label: "🟡 Intermediate", value: "intermediate" },
        { label: "🔴 Advanced", value: "advanced / exam-ready" },
      ]},
      { id: "persona", title: "How should the AI explain?", options: [
        { label: "🌱 Like a beginner-friendly tutor", value: "explain like I'm a beginner" },
        { label: "👩‍🏫 Like a college tutor", value: "explain like a college tutor" },
        { label: "🎓 Like a professor", value: "explain like a university professor" },
      ]},
      { id: "depth", title: "How detailed?", options: [
        { label: "⚡ Quick recap", value: "quick recap" },
        { label: "📚 Full deep-dive", value: "full deep-dive" },
      ]},
    ],
  },

  research: {
    label: "🔬 Research",
    description: "Papers, sources, theses, annotated bibliographies.",
    role: "You are a research assistant supporting a university student.",
    questions: [
      { id: "deliverable", title: "What do you need?", options: [
        { label: "🧭 Outline", value: "a structured outline" },
        { label: "🎯 Thesis statement", value: "a focused thesis statement with reasoning" },
        { label: "📚 Annotated bibliography", value: "an annotated bibliography" },
        { label: "📰 Source summary", value: "a clear summary of key sources" },
      ]},
      { id: "sources", title: "Source requirements?", options: [
        { label: "🎓 Peer-reviewed only", value: "only peer-reviewed academic sources" },
        { label: "📰 Mix of academic + reputable", value: "a mix of peer-reviewed and reputable secondary sources" },
        { label: "🌐 Any credible source", value: "any credible source" },
      ]},
      { id: "citation", title: "Citation style?", options: [
        { label: "📘 APA", value: "APA" },
        { label: "📕 MLA", value: "MLA" },
        { label: "📗 Chicago", value: "Chicago" },
        { label: "📙 IEEE", value: "IEEE" },
      ]},
      { id: "depth", title: "Depth?", options: [
        { label: "⚡ High-level overview", value: "high-level overview" },
        { label: "📚 In-depth analysis", value: "in-depth analysis" },
      ]},
    ],
  },

  coding: {
    label: "💻 Coding",
    description: "Debugging, explanations, pseudocode, tests.",
    role: "You are an expert software engineer mentoring a CS student.",
    questions: [
      { id: "task", title: "What do you need?", options: [
        { label: "🐞 Debug help", value: "debug and fix the issue" },
        { label: "📖 Code explanation", value: "explain the code clearly" },
        { label: "📝 Pseudocode", value: "produce clean pseudocode first" },
        { label: "🧪 Test cases", value: "write test cases that cover edge cases" },
        { label: "⚡ Optimization", value: "optimize for performance and clarity" },
      ]},
      { id: "language", title: "Language?", options: [
        { label: "🐍 Python", value: "Python" },
        { label: "🟨 JavaScript / TS", value: "JavaScript/TypeScript" },
        { label: "☕ Java", value: "Java" },
        { label: "🔵 C / C++ / C#", value: "C, C++ or C#" },
        { label: "🌐 Web (HTML/CSS)", value: "HTML/CSS/Web" },
      ]},
      { id: "explain", title: "How should it teach?", options: [
        { label: "🪜 Step-by-step", value: "go step-by-step and narrate the reasoning" },
        { label: "🧠 High-level only", value: "high-level explanation, then code" },
        { label: "💻 Code-first", value: "show working code first, then a brief explanation" },
      ]},
      { id: "level", title: "My skill level?", options: [
        { label: "🌱 Beginner", value: "beginner" },
        { label: "🧑‍💻 Intermediate", value: "intermediate" },
        { label: "🚀 Advanced", value: "advanced" },
      ]},
    ],
  },

  career: {
    label: "💼 Career",
    description: "Resumes, cover letters, LinkedIn, internship emails.",
    role: "You are an experienced career coach helping a university student.",
    questions: [
      { id: "type", title: "What are you creating?", options: [
        { label: "📄 Resume bullet/section", value: "resume content" },
        { label: "✉️ Cover letter", value: "cover letter" },
        { label: "💼 LinkedIn post", value: "LinkedIn post" },
        { label: "📧 Internship / cold email", value: "internship or cold outreach email" },
        { label: "🤝 Networking message", value: "networking message" },
      ]},
      { id: "tone", title: "Tone?", options: [
        { label: "💼 Professional", value: "professional" },
        { label: "🚀 Confident", value: "confident and assertive" },
        { label: "😊 Natural / warm", value: "natural and warm" },
      ]},
      { id: "skills", title: "What should it highlight?", options: [
        { label: "🛠 Technical skills", value: "technical skills and tools" },
        { label: "🤝 Soft skills", value: "soft skills and leadership" },
        { label: "📊 Results / impact", value: "measurable results and impact" },
        { label: "🎓 Academic projects", value: "academic and research projects" },
      ]},
      { id: "voice", title: "Overall voice?", options: [
        { label: "🎯 Polished professional", value: "polished and professional" },
        { label: "🔥 Bold confident", value: "bold and confident" },
        { label: "🌱 Authentic student voice", value: "authentic, sounds like a real student" },
      ]},
    ],
  },
};

// Free-form template chips on the Upgrade tab.
const TEMPLATES = {
  resume:   { prompt: "Help me write a strong resume for ", category: "writing" },
  study:    { prompt: "Help me study and understand ",       category: "studying" },
  coding:   { prompt: "Help me with this coding problem: ",  category: "coding" },
  business: { prompt: "Help me build a business strategy for ", category: "business" },
};
