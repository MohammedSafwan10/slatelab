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
        shortTitle: "Snowball Effect",
        title: "Simple vs Compound Growth",
        type: "compare_metric",
        beats: [
          {
            id: "ci-1-b1",
            narration:
              "Simple interest में सिर्फ आपके original Principal पर ब्याज मिलता है, लेकिन Compound Interest में आपका ब्याज भी नया ब्याज कमाता है।",
            caption:
              "Simple interest grows in a straight line; compound interest bends upward.",
            estimatedSec: 7,
          },
          {
            id: "ci-1-b2",
            narration:
              "हर साल आपका base बड़ा होता जाता है, इसलिए शुरू में growth slow लगती है लेकिन 15–20 साल बाद gap massive हो जाता है।",
            caption:
              "Each cycle expands the base — slow at first, then explosive over time.",
            estimatedSec: 7,
          },
        ],
        compare: {
          left: {
            title: "Simple Interest",
            tag: "Linear",
            accent: false,
            points: [
              "Interest is calculated only on the original ₹10,000 principal",
              "Adds the exact same ₹1,200 every single year",
              "Predictable straight line with zero acceleration",
            ],
          },
          right: {
            title: "Compound Interest",
            tag: "Exponential",
            accent: true,
            points: [
              "Previous years' interest joins the principal base every cycle",
              "Year 15 earns ₹5,864 in interest alone — nearly 5× Year 1",
              "Time sits in the exponent, turning patience into a multiplier",
            ],
          },
          metrics: [
            {
              label: "Balance at Year 5 (12% on ₹10k)",
              leftValue: 48,
              rightValue: 54,
              leftDisplay: "₹16,000",
              rightDisplay: "₹17,623",
              beatIndex: 0,
            },
            {
              label: "Balance at Year 15",
              leftValue: 29,
              rightValue: 57,
              leftDisplay: "₹28,000",
              rightDisplay: "₹54,736",
              beatIndex: 1,
            },
            {
              label: "Balance at Year 20",
              leftValue: 35,
              rightValue: 100,
              leftDisplay: "₹34,000",
              rightDisplay: "₹96,463",
              beatIndex: 1,
            },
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
        shortTitle: "Attention Flow",
        title: "How Tokens Pull Context",
        type: "pulse_flow",
        beats: [
          {
            id: "att-1-b1",
            narration:
              "Each token projects into three learned vectors: a Query asking what it needs, a Key advertising what it holds, and a Value carrying its meaning.",
            caption:
              "Every token splits into Query (Q), Key (K), and Value (V) vectors.",
            estimatedSec: 7,
          },
          {
            id: "att-1-b2",
            narration:
              "Multiplying Queries by Keys and dividing by square root of d_k scores how relevant every word is — like linking bank directly to river.",
            caption:
              "Scaled dot-product QKᵀ / √d_k scores pairwise relevance across the sentence.",
            estimatedSec: 7,
          },
          {
            id: "att-1-b3",
            narration:
              "Softmax turns those scores into weights that blend the Value vectors into a context-aware representation in a single parallel pass.",
            caption:
              "Softmax weights blend Value vectors into a context-aware output.",
            estimatedSec: 7,
          },
        ],
        flow: {
          subtitle: "Scaled Dot-Product Self-Attention inside every Transformer layer",
          nodes: [
            {
              id: "n1",
              stepLabel: "01",
              title: "Q, K, V Projections",
              subtitle: "Each word emits a Query, Key, and Value vector",
              metric: "Linear W_q, W_k, W_v",
              accent: false,
              beatIndex: 0,
            },
            {
              id: "n2",
              stepLabel: "02",
              title: "Relevance Scores",
              subtitle: "Dot-product QKᵀ scaled by 1/√d_k prevents saturation",
              metric: "O(N²) pairs",
              accent: true,
              beatIndex: 1,
            },
            {
              id: "n3",
              stepLabel: "03",
              title: "Softmax Weights",
              subtitle: "Normalizes scores into sharp probability weights",
              metric: "Σ weights = 1",
              accent: true,
              beatIndex: 2,
            },
            {
              id: "n4",
              stepLabel: "04",
              title: "Weighted Context",
              subtitle: "Blends Value vectors into disambiguated meaning",
              metric: "'bank' -> river",
              accent: false,
              beatIndex: 2,
            },
          ],
          edgeLabels: ["dot product", "softmax", "mix V"],
          takeaway:
            "Unlike RNNs that read word-by-word, self-attention connects every token to every other token in parallel.",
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
