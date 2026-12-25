import type { Lesson } from "@/lib/schemas/lesson";

export const SHOWCASE_LESSONS: Lesson[] = [
  {
    id: "compound-interest",
    topic: "Compound Interest",
    subtitle: "Why money bends upward sharply after year ten",
    language: "enhi",
    level: "college",
    scenes: [
      {
        id: "ci-1",
        indexLabel: "01",
        shortTitle: "Snowball Loop",
        title: "How Interest Earns Interest",
        type: "vector_board",
        beats: [
          {
            id: "ci-1-b1",
            narration:
              "मान लो आपने ₹10,000 bank में डाले। पहले साल आपको 12% यानी ₹1,200 का ब्याज मिलता है।",
            caption:
              "Start with ₹10,000 — Year 1 earns ₹1,200 at 12% interest.",
            estimatedSec: 8,
          },
          {
            id: "ci-1-b2",
            narration:
              "Compound Interest का magic यह है कि वो ₹1,200 वापस आपके principal में जुड़ जाता है, तो अगले साल ब्याज ₹11,200 पर मिलता है।",
            caption:
              "Interest feeds back into your balance — so Year 2 earns interest on ₹11,200.",
            estimatedSec: 9,
          },
          {
            id: "ci-1-b3",
            narration:
              "यही loop हर साल repeat होता है — शुरू में slow लगता है, लेकिन 15 साल बाद ₹10,000 बढ़कर ₹54,736 बन जाता है।",
            caption:
              "Repeating the loop turns ₹10,000 into ₹54,736 by Year 15.",
            estimatedSec: 9,
          },
        ],
        board: {
          nodes: [
            {
              id: "n1",
              icon: "coins",
              label: "Principal",
              sublabel: "Starting deposit",
              badge: "₹10,000",
              col: 1,
              row: 2,
              beatIndex: 0,
              at: 0.0,
              accent: true,
            },
            {
              id: "n2",
              icon: "bank",
              label: "12% Rate",
              sublabel: "Annual return",
              badge: "+₹1,200",
              col: 3,
              row: 1,
              beatIndex: 0,
              at: 0.5,
            },
            {
              id: "n3",
              icon: "repeat",
              label: "New Base",
              sublabel: "Interest rejoins",
              badge: "₹11,200",
              col: 3,
              row: 3,
              beatIndex: 1,
              at: 0.2,
              accent: true,
            },
            {
              id: "n4",
              icon: "trending",
              label: "Year 15 Total",
              sublabel: "Exponential curve",
              badge: "₹54,736",
              col: 5,
              row: 2,
              beatIndex: 2,
              at: 0.35,
              accent: true,
            },
          ],
          arrows: [
            {
              id: "a1",
              from: "n1",
              to: "n2",
              label: "earns 12%",
              beatIndex: 0,
              at: 0.25,
              pulse: true,
            },
            {
              id: "a2",
              from: "n2",
              to: "n3",
              label: "adds back",
              beatIndex: 1,
              at: 0.05,
              pulse: true,
            },
            {
              id: "a3",
              from: "n3",
              to: "n1",
              label: "repeats yearly",
              beatIndex: 1,
              at: 0.55,
              pulse: true,
              dashed: true,
            },
            {
              id: "a4",
              from: "n3",
              to: "n4",
              label: "15 cycles",
              beatIndex: 2,
              at: 0.15,
              pulse: true,
            },
          ],
          cues: [
            { beatIndex: 0, focusNodeId: "n1", statValue: "₹10,000", statLabel: "PRINCIPAL" },
            { beatIndex: 1, focusNodeId: "n3", statValue: "₹11,200", statLabel: "YEAR 2 BASE" },
            { beatIndex: 2, focusNodeId: "n4", statValue: "5.5×", statLabel: "15-YEAR GROWTH" },
          ],
        },
      },
      {
        id: "ci-2",
        indexLabel: "02",
        shortTitle: "Lab",
        title: "Compound Interest",
        type: "interactive_lab",
        beats: [
          {
            id: "ci-2-b1",
            narration:
              "Notice करो कि Year 10 के बाद curve कितनी तेजी से bend होता है — ₹10,000, 12% पर 15 साल में ₹54,736 बन जाता है।",
            caption: "Notice how the curve bends sharply after year ten.",
            estimatedSec: 7,
          },
          {
            id: "ci-2-b2",
            narration:
              "अब right side के Interactive Lab sliders को drag करो और देखो सिर्फ 5 साल extra रखने से total amount कितना jump करता है।",
            caption:
              "Drag the sliders in the Interactive Lab to feel how time bends the curve.",
            estimatedSec: 6,
          },
        ],
        lab: {
          mode: "quantitative",
          title: "INTERACTIVE LAB",
          formulaLatex: "A = P\\left(1 + \\frac{r}{n}\\right)^{nt}",
          formulaTerms: [
            { id: "tA", symbol: "A", meaning: "Future value", accent: true },
            { id: "tP", symbol: "P", meaning: "Principal", accent: true },
            { id: "tr", symbol: "r", meaning: "Rate", accent: true },
            { id: "tn", symbol: "n", meaning: "Compounding", accent: false },
            { id: "tt", symbol: "t", meaning: "Years", accent: false },
          ],
          xAxisLabel: "Time (Years)",
          yAxisLabel: "Amount (₹)",
          xVar: "t",
          xMin: 0,
          xMax: 20,
          curveExpression: "P * (1 + (r / 100)) ^ t",
          resultExpression: "P * (1 + (r / 100)) ^ years",
          resultLabel: "Total Accumulated (A)",
          resultPrefix: "₹",
          resultSuffix: "",
          secondaryLabel: "Interest",
          secondaryExpression: "P * (1 + (r / 100)) ^ years - P",
          highlightXSliderId: "years",
          curveAnnotation: "Exponential Growth",
          sliders: [
            {
              id: "P",
              label: "Principal",
              min: 2000,
              max: 50000,
              step: 1000,
              defaultValue: 10000,
              prefix: "₹",
              unit: "",
            },
            {
              id: "r",
              label: "Rate",
              min: 4,
              max: 24,
              step: 1,
              defaultValue: 12,
              prefix: "",
              unit: "%",
            },
            {
              id: "years",
              label: "Years",
              min: 1,
              max: 20,
              step: 1,
              defaultValue: 15,
              prefix: "",
              unit: "",
            },
          ],
        },
      },
      {
        id: "ci-3",
        indexLabel: "03",
        shortTitle: "Check",
        title: "Quick Mastery Check",
        type: "mastery_check",
        beats: [
          {
            id: "ci-3-b1",
            narration:
              "चलो एक quick check करते हैं — आपके हिसाब से Compound Interest में सबसे बड़ा multiplier कौन सा variable है और क्यों?",
            caption:
              "Quick check: why does time outperform almost every other variable?",
            estimatedSec: 6,
          },
        ],
        check: {
          id: "ci-q1",
          prompt:
            "Why does starting 5 years earlier often beat doubling your initial investment later?",
          expectedConcept:
            "Because time sits in the exponent (nt), so extra years multiply the entire accumulated balance exponentially rather than linearly.",
          quickChoices: [
            "Time is in the exponent, so later years compound a much larger base",
            "Banks give higher interest rates to older accounts",
            "Principal never affects the final amount",
          ],
          hint: "Look at where t sits in A = P(1 + r/n)^nt.",
        },
      },
    ],
  },
  {
    id: "ai-attention",
    topic: "How AI Attention Works",
    subtitle: "How Transformers read every word in context simultaneously",
    language: "en-IN",
    level: "college",
    scenes: [
      {
        id: "att-1",
        indexLabel: "01",
        shortTitle: "Context Flow",
        title: "How Tokens Pull Context",
        type: "vector_board",
        beats: [
          {
            id: "att-1-b1",
            narration:
              "Every word enters the Transformer and projects into three learned vectors: a Query asking what it needs, a Key advertising what it holds, and a Value carrying meaning.",
            caption:
              "Each token splits into Query (Q), Key (K), and Value (V) vectors.",
            estimatedSec: 9,
          },
          {
            id: "att-1-b2",
            narration:
              "Comparing Queries against Keys scores relevance across the whole sentence — linking 'bank' directly to 'river' instead of finance.",
            caption:
              "Scaled dot-product QKᵀ / √d_k scores pairwise relevance in parallel.",
            estimatedSec: 8,
          },
          {
            id: "att-1-b3",
            narration:
              "Softmax turns those scores into weights that blend the Value vectors into a crisp, context-aware representation.",
            caption:
              "Softmax weights blend Value vectors into disambiguated meaning.",
            estimatedSec: 8,
          },
        ],
        board: {
          nodes: [
            {
              id: "n1",
              icon: "book",
              label: "Input Tokens",
              sublabel: "'river bank flooded'",
              col: 1,
              row: 2,
              beatIndex: 0,
              at: 0.0,
            },
            {
              id: "n2",
              icon: "search",
              label: "Query & Key",
              sublabel: "Match relevance",
              badge: "QKᵀ / √d",
              col: 3,
              row: 1,
              beatIndex: 0,
              at: 0.5,
              accent: true,
            },
            {
              id: "n3",
              icon: "filter",
              label: "Softmax",
              sublabel: "Attention weights",
              badge: "Σ = 1.0",
              col: 3,
              row: 3,
              beatIndex: 1,
              at: 0.35,
            },
            {
              id: "n4",
              icon: "brain",
              label: "Context Output",
              sublabel: "'bank' = riverbank",
              col: 5,
              row: 2,
              beatIndex: 2,
              at: 0.25,
              accent: true,
            },
          ],
          arrows: [
            { id: "a1", from: "n1", to: "n2", label: "project Q, K", beatIndex: 0, at: 0.25, pulse: true },
            { id: "a2", from: "n2", to: "n3", label: "scale scores", beatIndex: 1, at: 0.1, pulse: true },
            { id: "a3", from: "n3", to: "n4", label: "blend Values", beatIndex: 2, at: 0.05, pulse: true },
          ],
          cues: [
            { beatIndex: 0, focusNodeId: "n2", statValue: "Q · K · V", statLabel: "3 VECTORS" },
            { beatIndex: 1, focusNodeId: "n3", statValue: "O(N²)", statLabel: "PAIRWISE SCORES" },
            { beatIndex: 2, focusNodeId: "n4", statValue: "100%", statLabel: "PARALLEL PASS" },
          ],
        },
      },
      {
        id: "att-2",
        indexLabel: "02",
        shortTitle: "Scaling Lab",
        title: "Quadratic Context Scaling",
        type: "interactive_lab",
        beats: [
          {
            id: "att-2-b1",
            narration:
              "Because every token attends to every other token, compute grows with the square of sequence length.",
            caption:
              "Every token compares with every other token — creating O(N²) scaling.",
            estimatedSec: 6,
          },
        ],
        lab: {
          mode: "quantitative",
          title: "INTERACTIVE LAB",
          formulaLatex: "\\text{Pairs} = H \\cdot N^2",
          formulaTerms: [
            { id: "tH", symbol: "H", meaning: "Attention heads", accent: true },
            { id: "tN", symbol: "N", meaning: "Tokens (in K)", accent: true },
          ],
          xAxisLabel: "Context Length (K tokens)",
          yAxisLabel: "Attention Ops (M)",
          xVar: "x",
          xMin: 1,
          xMax: 32,
          curveExpression: "heads * x * x",
          resultExpression: "heads * tokens * tokens",
          resultLabel: "Attention Pairs",
          resultPrefix: "",
          resultSuffix: "M ops",
          secondaryLabel: "Per Head",
          secondaryExpression: "tokens * tokens",
          highlightXSliderId: "tokens",
          curveAnnotation: "Quadratic O(N²)",
          sliders: [
            {
              id: "heads",
              label: "Heads (H)",
              min: 4,
              max: 64,
              step: 4,
              defaultValue: 16,
              prefix: "",
              unit: "",
            },
            {
              id: "tokens",
              label: "Context (K)",
              min: 2,
              max: 32,
              step: 2,
              defaultValue: 16,
              prefix: "",
              unit: "K",
            },
          ],
        },
      },
      {
        id: "att-3",
        indexLabel: "03",
        shortTitle: "Check",
        title: "Quick Mastery Check",
        type: "mastery_check",
        beats: [
          {
            id: "att-3-b1",
            narration:
              "Quick check: why do Transformers divide Q K transpose by the square root of d_k before Softmax?",
            caption: "Quick check: what happens if we skip dividing by √d_k?",
            estimatedSec: 5,
          },
        ],
        check: {
          id: "att-q1",
          prompt:
            "Why does Scaled Dot-Product Attention divide QKᵀ by √d_k before Softmax?",
          expectedConcept:
            "Large dot-product values push Softmax into extreme 0/1 regions with vanishing gradients; scaling by √d_k keeps variance near 1.",
          quickChoices: [
            "Prevents large dot products from saturating Softmax and killing gradients",
            "Reduces the number of tokens in the prompt",
            "Converts text directly into audio",
          ],
          hint: "Think about what Softmax does when inputs are huge like +100 vs +1.",
        },
      },
    ],
  },
];
