// ==========================================================================
// Cadence — Versioned Exam Packs (classic script, zero build step)
// Provides ready-made syllabi, exam patterns, typical exam months, and
// suggested weekly targets for GATE CS, CAT, and UPSC Prelims.
// Never fabricates a specific calendar exam date.
// ==========================================================================
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.DFTExamPacks = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const EXAM_PACKS = [
    {
      id: "gate",
      version: 1,
      shortName: "GATE CS",
      name: "GATE Computer Science",
      typicalMonth: "February",
      pattern: "65 Qs · 100 marks · 3h",
      goalMinutes: 360,
      subjects: [
        "Algorithms & DS",
        "Operating Systems",
        "DBMS",
        "Computer Networks",
        "TOC & Compilers",
        "COA & Digital",
        "Math",
        "Aptitude",
      ],
      labelTargets: {
        "Algorithms & DS": 420,
        "Operating Systems": 300,
        DBMS: 300,
        "Computer Networks": 300,
        "TOC & Compilers": 300,
        "COA & Digital": 300,
        Math: 360,
        Aptitude: 240,
      },
      topics: [
        // Algorithms & DS (4)
        { packTopicKey: "gate-algo-complexity", subject: "Algorithms & DS", name: "Asymptotic Analysis & Recurrences", weightage: 5 },
        { packTopicKey: "gate-algo-trees-graphs", subject: "Algorithms & DS", name: "Trees, Heaps & Graph Traversal", weightage: 5 },
        { packTopicKey: "gate-algo-greedy-dp", subject: "Algorithms & DS", name: "Greedy & Dynamic Programming", weightage: 5 },
        { packTopicKey: "gate-algo-sorting-hashing", subject: "Algorithms & DS", name: "Sorting, Searching & Hashing", weightage: 4 },
        // Operating Systems (4)
        { packTopicKey: "gate-os-processes-sched", subject: "Operating Systems", name: "Processes, Threads & CPU Scheduling", weightage: 5 },
        { packTopicKey: "gate-os-sync-deadlocks", subject: "Operating Systems", name: "Synchronization & Deadlocks", weightage: 5 },
        { packTopicKey: "gate-os-memory-paging", subject: "Operating Systems", name: "Memory Management & Paging", weightage: 5 },
        { packTopicKey: "gate-os-files-disk", subject: "Operating Systems", name: "File Systems & Disk Scheduling", weightage: 3 },
        // DBMS (4)
        { packTopicKey: "gate-dbms-er-norm", subject: "DBMS", name: "ER Model & Normalization", weightage: 4 },
        { packTopicKey: "gate-dbms-sql-ra", subject: "DBMS", name: "SQL & Relational Algebra", weightage: 5 },
        { packTopicKey: "gate-dbms-transactions", subject: "DBMS", name: "Transactions & Concurrency Control", weightage: 5 },
        { packTopicKey: "gate-dbms-indexing", subject: "DBMS", name: "Indexing & B/B+ Trees", weightage: 4 },
        // Computer Networks (3)
        { packTopicKey: "gate-cn-ip-routing", subject: "Computer Networks", name: "IPv4 Addressing, Subnetting & Routing", weightage: 5 },
        { packTopicKey: "gate-cn-transport", subject: "Computer Networks", name: "TCP/UDP, Flow & Congestion Control", weightage: 5 },
        { packTopicKey: "gate-cn-link-app", subject: "Computer Networks", name: "Error Control, MAC & App Protocols", weightage: 4 },
        // TOC & Compilers (3)
        { packTopicKey: "gate-toc-fa-regex", subject: "TOC & Compilers", name: "Finite Automata & Regular Languages", weightage: 5 },
        { packTopicKey: "gate-toc-cfg-decidability", subject: "TOC & Compilers", name: "CFGs, PDAs & Decidability", weightage: 5 },
        { packTopicKey: "gate-comp-parsing-opt", subject: "TOC & Compilers", name: "Lexing, Parsing & Code Optimization", weightage: 4 },
        // COA & Digital (4)
        { packTopicKey: "gate-coa-digital-logic", subject: "COA & Digital", name: "Boolean Algebra, K-Maps & Sequential Logic", weightage: 4 },
        { packTopicKey: "gate-coa-pipeline", subject: "COA & Digital", name: "Instruction Pipelining & Hazards", weightage: 5 },
        { packTopicKey: "gate-coa-cache", subject: "COA & Digital", name: "Cache Mapping & Memory Hierarchy", weightage: 5 },
        { packTopicKey: "gate-coa-alu-io", subject: "COA & Digital", name: "Number Representation & I/O", weightage: 3 },
        // Math (3)
        { packTopicKey: "gate-math-discrete", subject: "Math", name: "Discrete Math, Logic & Graph Theory", weightage: 5 },
        { packTopicKey: "gate-math-linear-alg", subject: "Math", name: "Linear Algebra & Matrices", weightage: 4 },
        { packTopicKey: "gate-math-prob-calc", subject: "Math", name: "Probability, Stats & Calculus", weightage: 4 },
        // Aptitude (3)
        { packTopicKey: "gate-apt-quant", subject: "Aptitude", name: "Quantitative & Numerical Ability", weightage: 4 },
        { packTopicKey: "gate-apt-verbal", subject: "Aptitude", name: "Verbal Ability & Reading", weightage: 3 },
        { packTopicKey: "gate-apt-spatial", subject: "Aptitude", name: "Analytical & Spatial Reasoning", weightage: 3 },
      ],
    },
    {
      id: "cat",
      version: 1,
      shortName: "CAT",
      name: "CAT",
      typicalMonth: "November",
      pattern: "66 Qs · 2h · 3 sections",
      goalMinutes: 240,
      subjects: ["VARC", "DILR", "Quant"],
      labelTargets: {
        VARC: 540,
        DILR: 540,
        Quant: 600,
      },
      topics: [
        // VARC (7)
        { packTopicKey: "cat-varc-rc-inference", subject: "VARC", name: "RC: Main Idea & Inference", weightage: 5 },
        { packTopicKey: "cat-varc-rc-tone", subject: "VARC", name: "RC: Author Tone & Structure", weightage: 4 },
        { packTopicKey: "cat-varc-rc-critical", subject: "VARC", name: "RC: Strengthen / Weaken Arguments", weightage: 4 },
        { packTopicKey: "cat-varc-parajumbles", subject: "VARC", name: "Para Jumbles (TITA)", weightage: 4 },
        { packTopicKey: "cat-varc-parasummary", subject: "VARC", name: "Para Summary", weightage: 4 },
        { packTopicKey: "cat-varc-odd-sentence", subject: "VARC", name: "Odd Sentence Out", weightage: 3 },
        { packTopicKey: "cat-varc-para-completion", subject: "VARC", name: "Para Completion", weightage: 3 },
        // DILR (7)
        { packTopicKey: "cat-dilr-arrangements", subject: "DILR", name: "Linear & Circular Arrangements", weightage: 5 },
        { packTopicKey: "cat-dilr-matrices", subject: "DILR", name: "Distribution & Grid Puzzles", weightage: 5 },
        { packTopicKey: "cat-dilr-venn", subject: "DILR", name: "Venn Diagrams & Set Theory", weightage: 4 },
        { packTopicKey: "cat-dilr-games", subject: "DILR", name: "Games & Tournaments", weightage: 4 },
        { packTopicKey: "cat-dilr-routes", subject: "DILR", name: "Routes, Networks & Scheduling", weightage: 4 },
        { packTopicKey: "cat-dilr-charts", subject: "DILR", name: "Tables, Bar & Line Charts", weightage: 4 },
        { packTopicKey: "cat-dilr-caselets", subject: "DILR", name: "Quant-Based Reasoning Caselets", weightage: 5 },
        // Quant (7)
        { packTopicKey: "cat-qa-arithmetic-pct", subject: "Quant", name: "Percentages, Profit-Loss & SI/CI", weightage: 5 },
        { packTopicKey: "cat-qa-arithmetic-tsd", subject: "Quant", name: "Time-Speed-Distance & Work", weightage: 5 },
        { packTopicKey: "cat-qa-ratios-mix", subject: "Quant", name: "Ratios, Averages & Mixtures", weightage: 5 },
        { packTopicKey: "cat-qa-algebra-eq", subject: "Quant", name: "Linear & Quadratic Equations", weightage: 5 },
        { packTopicKey: "cat-qa-algebra-func", subject: "Quant", name: "Inequalities, Functions & Logs", weightage: 4 },
        { packTopicKey: "cat-qa-geometry", subject: "Quant", name: "Geometry & Mensuration", weightage: 4 },
        { packTopicKey: "cat-qa-numbers-pnc", subject: "Quant", name: "Number System, P&C & Probability", weightage: 3 },
      ],
    },
    {
      id: "upsc",
      version: 1,
      shortName: "UPSC Prelims",
      name: "UPSC CSE Prelims",
      typicalMonth: "May–June",
      pattern: "GS Paper I + CSAT · 2 papers · 2h each",
      goalMinutes: 480,
      subjects: ["Polity", "Economy", "History", "Geography", "Current Affairs", "CSAT"],
      labelTargets: {
        Polity: 720,
        Economy: 600,
        History: 600,
        Geography: 480,
        "Current Affairs": 540,
        CSAT: 420,
      },
      topics: [
        // Polity (5)
        { packTopicKey: "upsc-pol-rights", subject: "Polity", name: "Fundamental Rights, DPSP & Duties", weightage: 5 },
        { packTopicKey: "upsc-pol-parliament", subject: "Polity", name: "Parliament & State Legislatures", weightage: 5 },
        { packTopicKey: "upsc-pol-judiciary", subject: "Polity", name: "Supreme Court, High Courts & Writs", weightage: 4 },
        { packTopicKey: "upsc-pol-federal", subject: "Polity", name: "Federalism & Local Governance (PRI)", weightage: 4 },
        { packTopicKey: "upsc-pol-bodies", subject: "Polity", name: "Constitutional & Statutory Bodies", weightage: 4 },
        // Economy (4)
        { packTopicKey: "upsc-eco-monetary", subject: "Economy", name: "Banking, RBI & Monetary Policy", weightage: 5 },
        { packTopicKey: "upsc-eco-fiscal", subject: "Economy", name: "Budget, Fiscal Policy & Taxation", weightage: 5 },
        { packTopicKey: "upsc-eco-external", subject: "Economy", name: "Balance of Payments & Trade", weightage: 4 },
        { packTopicKey: "upsc-eco-growth", subject: "Economy", name: "Inflation, GDP & Inclusive Growth", weightage: 4 },
        // History (5)
        { packTopicKey: "upsc-his-ancient", subject: "History", name: "Ancient India & Culture", weightage: 4 },
        { packTopicKey: "upsc-his-medieval", subject: "History", name: "Medieval India & Bhakti-Sufi", weightage: 3 },
        { packTopicKey: "upsc-his-modern-1857", subject: "History", name: "Modern India (1757–1885)", weightage: 4 },
        { packTopicKey: "upsc-his-freedom", subject: "History", name: "Freedom Struggle (1885–1947)", weightage: 5 },
        { packTopicKey: "upsc-his-art", subject: "History", name: "Architecture, Painting & Music", weightage: 4 },
        // Geography (4)
        { packTopicKey: "upsc-geo-physical", subject: "Geography", name: "Geomorphology & Climatology", weightage: 4 },
        { packTopicKey: "upsc-geo-indian", subject: "Geography", name: "Indian Drainage, Monsoon & Soils", weightage: 5 },
        { packTopicKey: "upsc-geo-env", subject: "Geography", name: "Biodiversity, Protected Areas & Climate", weightage: 5 },
        { packTopicKey: "upsc-geo-maps", subject: "Geography", name: "World & India Mapping", weightage: 4 },
        // Current Affairs (4)
        { packTopicKey: "upsc-ca-schemes", subject: "Current Affairs", name: "Government Schemes & Policies", weightage: 5 },
        { packTopicKey: "upsc-ca-ir", subject: "Current Affairs", name: "International Orgs & Reports", weightage: 4 },
        { packTopicKey: "upsc-ca-scitech", subject: "Current Affairs", name: "Science, Space & Emerging Tech", weightage: 4 },
        { packTopicKey: "upsc-ca-env-news", subject: "Current Affairs", name: "Environment Laws & Summits", weightage: 4 },
        // CSAT (4)
        { packTopicKey: "upsc-csat-rc", subject: "CSAT", name: "Reading Comprehension Passages", weightage: 5 },
        { packTopicKey: "upsc-csat-quant", subject: "CSAT", name: "Number System & Basic Numeracy", weightage: 5 },
        { packTopicKey: "upsc-csat-reasoning", subject: "CSAT", name: "Logical Reasoning & Syllogisms", weightage: 4 },
        { packTopicKey: "upsc-csat-data", subject: "CSAT", name: "Data Interpretation & Sufficiency", weightage: 3 },
      ],
    },
  ];

  function getExamPackById(id) {
    if (typeof id !== "string") {
      return null;
    }
    const target = id.trim().toLowerCase();
    for (let i = 0; i < EXAM_PACKS.length; i += 1) {
      if (EXAM_PACKS[i].id === target) {
        return EXAM_PACKS[i];
      }
    }
    return null;
  }

  function listExamPacks() {
    return EXAM_PACKS.slice();
  }

  return {
    EXAM_PACKS: EXAM_PACKS,
    getExamPackById: getExamPackById,
    listExamPacks: listExamPacks,
  };
});
