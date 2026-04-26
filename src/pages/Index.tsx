import extensionIcon from "@/assets/extension-icon.png";

const Index = () => {
  const downloadZip = () => {
    fetch("/prompt-upgrade-assistant.zip")
      .then((res) => {
        if (!res.ok) throw new Error(`Download failed: ${res.status}`);
        return res.blob();
      })
      .then((blob) => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "prompt-upgrade-assistant.zip";
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(a.href);
      })
      .catch((err) => alert(err.message));
  };

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  const navItems = [
    { label: "Overview", id: "overview" },
    { label: "D2L Brightspace", id: "d2l" },
    { label: "How It Works", id: "how" },
    { label: "Student Modes", id: "modes" },
    { label: "Privacy", id: "privacy" },
    { label: "Install", id: "install" },
  ];

  const platforms = [
    { name: "ChatGPT", icon: "🤖" },
    { name: "Claude", icon: "🧡" },
    { name: "Gemini", icon: "✨" },
    { name: "Copilot", icon: "🪟" },
    { name: "Perplexity", icon: "🔎" },
  ];

  const benefits = [
    { icon: "💬", title: "Better discussion posts", desc: "Generate thoughtful, well-structured class discussion replies in seconds." },
    { icon: "📚", title: "Study faster for exams", desc: "Turn topics into flashcards, study guides, or practice quizzes instantly." },
    { icon: "🔬", title: "Stronger research prompts", desc: "Get outlines, theses, and annotated bibliographies in your citation style." },
    { icon: "💻", title: "Clearer coding help", desc: "Debug, explain, or pseudocode with prompts tuned for your skill level." },
    { icon: "💼", title: "Career-ready writing", desc: "Polish resumes, cover letters, internship emails, and LinkedIn posts." },
    { icon: "⏱", title: "Save time, no expertise", desc: "Skip prompt-engineering tutorials. Just answer a few questions." },
  ];

  const d2lBenefits = [
    { icon: "📋", title: "Understands assignment instructions", desc: "Pulls the full prompt and submission type straight from the D2L page." },
    { icon: "🎯", title: "Builds prompts around rubrics", desc: "When a rubric is on the page, the AI is told to prioritize it." },
    { icon: "⏰", title: "Tracks imported due dates", desc: "Sorts your work by Due Today, Tomorrow, This Week, and Upcoming." },
    { icon: "🚨", title: "Helps prioritize urgent work", desc: "Urgent assignments add a 'be efficient and clear' instruction automatically." },
    { icon: "🔒", title: "Works locally and privately", desc: "All academic data stays on your device. No password, no upload." },
    { icon: "🎓", title: "Designed for university students", desc: "First-class support for D2L Brightspace at the University of Arizona." },
  ];

  const modes = [
    { icon: "📝", title: "Assignment", desc: "Essays, discussion posts, reflections, homework." },
    { icon: "📚", title: "Study", desc: "Flashcards, study guides, practice quizzes, tutoring." },
    { icon: "🔬", title: "Research", desc: "Outlines, theses, annotated bibliographies, source summaries." },
    { icon: "💻", title: "Coding", desc: "Debugging, explanations, pseudocode, test cases." },
    { icon: "💼", title: "Career", desc: "Resumes, cover letters, LinkedIn, internship emails." },
  ];

  const howItWorks = [
    { n: "1", title: "Type your basic prompt", desc: "Anything goes — even a half-formed idea." },
    { n: "2", title: "Answer a few questions", desc: "3–5 multiple-choice taps. No typing required." },
    { n: "3", title: "Get an upgraded prompt", desc: "Structured, role-aware, and citation-ready when needed." },
    { n: "4", title: "Send it to your AI", desc: "One click injects it into ChatGPT, Claude, Gemini, Copilot, or Perplexity." },
  ];

  const installSteps = [
    "Click Download Extension above and unzip the file.",
    "Open chrome://extensions in Chrome (or Edge, Brave, Arc, Opera).",
    "Toggle Developer mode on (top-right corner).",
    "Click Load unpacked and select the unzipped folder.",
    "Open D2L (d2l.arizona.edu) and go to any assignment page.",
    "Click 'Import This D2L Assignment' — then generate a stronger prompt.",
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* RED UTILITY BAR */}
      <div className="bg-az-red text-white">
        <div className="mx-auto max-w-7xl px-6 h-12 flex items-center justify-between">
          <span className="text-sm font-semibold tracking-wide uppercase">
            The University of Arizona
          </span>
          <span className="text-xs opacity-90 hidden sm:inline">
            Prompt Upgrade Assistant
          </span>
        </div>
      </div>

      {/* WHITE HEADER WITH LOGO + NAV */}
      <header className="bg-background border-b border-border">
        <div className="mx-auto max-w-7xl px-6 py-5 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <img
              src={extensionIcon}
              alt="Prompt Upgrade Assistant"
              width={48}
              height={48}
              className="rounded-md"
            />
            <div className="leading-tight">
              <div className="text-lg font-bold text-az-blue">
                Prompt Upgrade Assistant
              </div>
              <div className="text-xs text-muted-foreground">
                For University of Arizona Students
              </div>
            </div>
          </div>
          <div className="hidden md:block text-xs text-muted-foreground">
            v1.2 · D2L Brightspace ready
          </div>
        </div>
        <nav className="border-t border-border bg-background">
          <div className="mx-auto max-w-7xl px-6">
            <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 py-3 text-sm font-semibold text-az-blue">
              {navItems.map((item) => (
                <li key={item.id}>
                  <button
                    onClick={() => scrollTo(item.id)}
                    className="hover:text-az-red transition-colors"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      </header>

      {/* HERO with blue overlay panel */}
      <section className="relative bg-az-blue overflow-hidden">
        <div
          className="absolute inset-0 opacity-40"
          style={{
            background:
              "radial-gradient(circle at 20% 30%, hsl(var(--az-azurite)), transparent 55%), radial-gradient(circle at 85% 80%, hsl(var(--az-oasis) / 0.7), transparent 55%)",
          }}
        />
        <div className="relative mx-auto max-w-7xl px-6 py-20 md:py-28 grid md:grid-cols-2 gap-10 items-center">
          <div className="text-white">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold mb-5 bg-az-sky/20 text-az-sky border border-az-sky/40 uppercase tracking-wider">
              Built for University of Arizona Students
            </span>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold mb-5 tracking-tight leading-[1.05]">
              Turn weak prompts into stronger AI results.
            </h1>
            <p className="text-lg text-white/85 max-w-xl mb-8">
              A student-focused browser extension that imports your D2L Brightspace
              assignments, due dates, and rubrics — then turns them into stronger prompts
              for ChatGPT, Claude, Gemini, Copilot, and Perplexity.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={downloadZip}
                className="px-7 py-3.5 rounded-md bg-az-red text-white font-semibold hover:bg-az-red-dark transition-colors shadow-[var(--shadow-glow)]"
              >
                ⬇ Download Extension
              </button>
              <button
                onClick={() => scrollTo("install")}
                className="px-7 py-3.5 rounded-md font-semibold border-2 border-white/40 text-white hover:bg-white/10 transition-colors"
              >
                View Install Guide
              </button>
            </div>
            <div className="flex flex-wrap gap-2 mt-8">
              {platforms.map((p) => (
                <span
                  key={p.name}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border border-white/30 bg-white/10 text-white/90"
                >
                  <span>{p.icon}</span> {p.name}
                </span>
              ))}
            </div>
          </div>
          <div className="hidden md:flex justify-center">
            <div className="relative">
              <div
                className="absolute inset-0 rounded-full blur-3xl opacity-50"
                style={{ background: "hsl(var(--az-oasis))" }}
              />
              <img
                src={extensionIcon}
                alt=""
                className="relative w-64 h-64 rounded-3xl shadow-2xl"
              />
            </div>
          </div>
        </div>
      </section>

      {/* SKY-BLUE ANNOUNCEMENT STRIP */}
      <section className="bg-az-sky">
        <div className="mx-auto max-w-7xl px-6 py-6 flex flex-col md:flex-row items-center justify-between gap-3 text-az-blue">
          <p className="font-semibold">
            🎓 New: Import any D2L assignment in one click — rubric, due date, and instructions included.
          </p>
          <button
            onClick={() => scrollTo("d2l")}
            className="text-sm font-bold underline underline-offset-4 hover:text-az-red transition-colors"
          >
            Learn how →
          </button>
        </div>
      </section>

      {/* OVERVIEW / BENEFITS */}
      <section id="overview" className="py-20 bg-background">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-3xl mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-az-blue mb-3">
              Built for how students actually work
            </h2>
            <p className="text-muted-foreground text-lg">
              From discussion posts to dissertations — get more out of every AI tool you already use.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {benefits.map((b) => (
              <div
                key={b.title}
                className="rounded-lg p-6 bg-background border border-border hover:border-az-red transition-colors shadow-[var(--shadow-card)]"
              >
                <div className="text-3xl mb-3">{b.icon}</div>
                <h3 className="font-bold text-az-blue mb-2">{b.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{b.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* D2L SECTION — warm gray bg */}
      <section id="d2l" className="py-20 bg-az-warm-gray">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-3xl mb-12">
            <span className="inline-block text-az-red text-sm font-bold uppercase tracking-wider mb-3">
              D2L Brightspace
            </span>
            <h2 className="text-3xl md:text-4xl font-bold text-az-blue mb-3">
              Built for D2L/Brightspace students
            </h2>
            <p className="text-muted-foreground text-lg">
              Import assignment instructions, due dates, rubrics, and course context from
              D2L/Brightspace so your prompts match what your professor actually assigned.
              First-class support for the University of Arizona's D2L instance.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {d2lBenefits.map((b) => (
              <div
                key={b.title}
                className="rounded-lg p-6 bg-background border border-border shadow-[var(--shadow-card)]"
              >
                <div className="text-3xl mb-3">{b.icon}</div>
                <h3 className="font-bold text-az-blue mb-2 text-base">{b.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{b.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="py-20 bg-background">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-3xl mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-az-blue mb-3">How it works</h2>
            <p className="text-muted-foreground text-lg">Four steps from blank box to upgraded prompt.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {howItWorks.map((s) => (
              <div
                key={s.n}
                className="rounded-lg p-6 bg-background border border-border shadow-[var(--shadow-card)]"
              >
                <div className="w-12 h-12 rounded-full flex items-center justify-center font-bold text-white mb-4 bg-az-red">
                  {s.n}
                </div>
                <h3 className="font-bold text-az-blue mb-2">{s.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* STUDENT MODES — cool gray bg */}
      <section id="modes" className="py-20 bg-az-cool-gray">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-3xl mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-az-blue mb-3">5 student modes built in</h2>
            <p className="text-muted-foreground text-lg">
              Skip generic prompts. Pick a mode and the questions are already tuned for it.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {modes.map((m) => (
              <div
                key={m.title}
                className="rounded-lg p-5 bg-background border border-border text-center shadow-[var(--shadow-card)]"
              >
                <div className="text-4xl mb-3">{m.icon}</div>
                <h3 className="font-bold text-az-blue text-sm mb-1">{m.title}</h3>
                <p className="text-xs text-muted-foreground leading-snug">{m.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PRIVACY — blue band */}
      <section id="privacy" className="py-20 bg-az-blue text-white">
        <div className="mx-auto max-w-7xl px-6 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <span className="inline-block text-az-sky text-sm font-bold uppercase tracking-wider mb-3">
              Privacy
            </span>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Privacy-first by design</h2>
            <p className="text-white/80 text-lg">
              Your prompts and academic data never leave your device. No accounts, no cloud
              storage, no tracking — ever.
            </p>
          </div>
          <ul className="space-y-3 text-white/90">
            <li className="flex gap-3"><span className="text-az-sky font-bold">✓</span> Your last 3 prompts are saved <strong className="text-white">only on your device</strong></li>
            <li className="flex gap-3"><span className="text-az-sky font-bold">✓</span> <strong className="text-white">No account</strong> required, ever</li>
            <li className="flex gap-3"><span className="text-az-sky font-bold">✓</span> <strong className="text-white">No cloud storage</strong>, no backend, no tracking</li>
            <li className="flex gap-3"><span className="text-az-sky font-bold">✓</span> Clear your prompt history anytime from the Recent tab</li>
          </ul>
        </div>
      </section>

      {/* INSTALL */}
      <section id="install" className="py-20 bg-background scroll-mt-8">
        <div className="mx-auto max-w-4xl px-6">
          <span className="inline-block text-az-red text-sm font-bold uppercase tracking-wider mb-3">
            Get Started
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-az-blue mb-8">Install in 6 steps</h2>
          <ol className="space-y-5 mb-10">
            {installSteps.map((step, i) => (
              <li key={i} className="flex gap-4">
                <span className="flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm text-white bg-az-red">
                  {i + 1}
                </span>
                <span className="pt-1.5 text-foreground">{step}</span>
              </li>
            ))}
          </ol>
          <button
            onClick={downloadZip}
            className="px-8 py-3.5 rounded-md bg-az-red text-white font-semibold hover:bg-az-red-dark transition-colors shadow-[var(--shadow-glow)]"
          >
            ⬇ Download Extension (.zip)
          </button>
          <p className="text-xs text-muted-foreground mt-10 leading-relaxed max-w-2xl">
            Note: This tool helps improve clarity and natural writing. Always review and edit
            AI outputs to match your own voice and your school's academic integrity policies.
          </p>
        </div>
      </section>

      {/* FOOTER — Arizona blue */}
      <footer className="bg-az-midnight text-white/80 py-10 border-t-4 border-az-red">
        <div className="mx-auto max-w-7xl px-6 flex flex-col md:flex-row items-center justify-between gap-4 text-sm">
          <div>
            <div className="font-bold text-white mb-1">Prompt Upgrade Assistant</div>
            <div className="text-white/60 text-xs">
              Built with ❤️ for students. Fully local. No accounts, no tracking, no API keys required.
            </div>
          </div>
          <div className="text-xs text-white/60">
            Designed for University of Arizona students.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
