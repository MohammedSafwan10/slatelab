import type { Lesson } from "@/lib/schemas/lesson";

const SNOWBALL_MOTION_HTML = `<style>
  .wrap{height:100%;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:16px;padding:12px 24px}
  canvas{width:100%;max-width:860px;height:320px;display:block}
  .pills{display:flex;gap:12px;flex-wrap:wrap;justify-content:center}
  .pill{font-family:'JetBrains Mono',monospace;font-size:12px;padding:6px 12px;border:1px solid var(--border);background:var(--panel);border-radius:6px;color:var(--muted);cursor:pointer;transition:border-color .2s,color .2s}
  .pill.active,.pill:hover{border-color:var(--accent);color:var(--ink)}
</style>
<div class="wrap">
  <canvas id="c"></canvas>
  <div class="pills">
    <button class="pill active" id="p0" onclick="window.slateRaiseHand('Simple vs Compound Growth')">Simple: Linear (+₹1,200/yr)</button>
    <button class="pill" id="p1" onclick="window.slateRaiseHand('Interest on Interest')">Compound: Snowball (+12% on total)</button>
  </div>
</div>
<script>
const canvas=document.getElementById('c'),ctx=canvas.getContext('2d');
let beat=0,t=0;
function resize(){const dpr=window.devicePixelRatio||1;const r=canvas.getBoundingClientRect();canvas.width=r.width*dpr;canvas.height=r.height*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);}
resize();window.addEventListener('resize',resize);
window.onBeat=function(i){beat=i;document.getElementById('p0').classList.toggle('active',i===0);document.getElementById('p1').classList.toggle('active',i>=1);};
function draw(){
  t+=0.016;
  const r=canvas.getBoundingClientRect(),W=r.width,H=r.height;
  ctx.clearRect(0,0,W,H);
  const padL=56,padR=36,padT=28,padB=38,pw=W-padL-padR,ph=H-padT-padB;
  // Axes
  ctx.strokeStyle='#3a4148';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(padL,padT);ctx.lineTo(padL,padT+ph);ctx.lineTo(padL+pw,padT+ph);ctx.stroke();
  const progress=Math.min(1,(t%7)/4.2);
  const yrs=20;
  // Simple interest line
  ctx.strokeStyle='#7c848b';ctx.lineWidth=2;ctx.setLineDash([6,6]);ctx.beginPath();
  for(let i=0;i<=40;i++){const yr=i/40*yrs*progress;const val=10000+1200*yr;const x=padL+yr/yrs*pw,y=padT+ph-(val/100000)*ph;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
  ctx.stroke();ctx.setLineDash([]);
  // Compound curve
  ctx.strokeStyle='#d99b3e';ctx.lineWidth=3.2;ctx.beginPath();
  let lastX=padL,lastY=padT+ph;
  for(let i=0;i<=60;i++){const yr=i/60*yrs*progress;const val=10000*Math.pow(1.12,yr);const x=padL+yr/yrs*pw,y=padT+ph-(Math.min(val,100000)/100000)*ph;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);lastX=x;lastY=y;}
  ctx.stroke();
  // Moving pulse dot
  ctx.fillStyle='#e5ad54';ctx.beginPath();ctx.arc(lastX,lastY,5.5,0,Math.PI*2);ctx.fill();
  ctx.font='600 18px Caveat, cursive';ctx.fillStyle='#f2efe6';
  ctx.fillText('Compound Curve',Math.min(W-150,lastX-10),Math.max(24,lastY-14));
  if(beat>=1){ctx.fillStyle='#e5ad54';ctx.fillText('Interest earns interest →',padL+pw*0.42,padT+ph*0.36);}
  ctx.font='11px JetBrains Mono, monospace';ctx.fillStyle='#8e959b';
  ctx.fillText('Year 0',padL,padT+ph+22);ctx.fillText('Year 20',padL+pw-44,padT+ph+22);
  requestAnimationFrame(draw);
}
draw();
</script>`;

const ATTENTION_MOTION_HTML = `<style>
  .stage{height:100%;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:20px;padding:16px}
  .sentence{display:flex;gap:14px;flex-wrap:wrap;justify-content:center}
  .tok{padding:10px 18px;border:1px solid var(--border);background:var(--panel);border-radius:8px;font-family:'JetBrains Mono',monospace;font-size:15px;color:var(--ink);cursor:pointer;transition:all .25s}
  .tok.focus{border-color:var(--accent);color:var(--accent-bright);transform:translateY(-3px)}
  svg{width:100%;max-width:740px;height:140px;overflow:visible}
  .hint{font-family:'Caveat',cursive;font-size:24px;color:var(--muted)}
</style>
<div class="stage">
  <div class="hint" id="h">Click any word to watch Attention weights shift live</div>
  <svg id="arcs" viewBox="0 0 740 140"></svg>
  <div class="sentence" id="row"></div>
</div>
<script>
const words=['The','river','bank','flooded','after','monsoon'];
const weights={
  bank:[0.05,0.58,0.12,0.18,0.03,0.04],
  river:[0.08,0.15,0.52,0.16,0.04,0.05],
  flooded:[0.04,0.34,0.38,0.10,0.04,0.10],
  monsoon:[0.03,0.22,0.14,0.48,0.05,0.08],
  The:[0.2,0.45,0.25,0.05,0.03,0.02],
  after:[0.04,0.08,0.10,0.36,0.12,0.30]
};
let active='bank';
const row=document.getElementById('row'),arcs=document.getElementById('arcs'),h=document.getElementById('h');
function render(){
  row.innerHTML='';arcs.innerHTML='';
  const wArr=weights[active]||weights.bank;
  const ai=words.indexOf(active);
  const step=740/words.length;
  words.forEach((w,i)=>{
    const btn=document.createElement('button');
    btn.className='tok'+(w===active?' focus':'');
    btn.textContent=w;
    btn.onclick=()=>{active=w;render();};
    btn.ondblclick=()=>window.slateRaiseHand('Attention on "'+w+'"');
    row.appendChild(btn);
    if(i!==ai){
      const x1=ai*step+step/2,x2=i*step+step/2,mx=(x1+x2)/2,my=125-Math.abs(x2-x1)*0.26;
      const p=document.createElementNS('http://www.w3.org/2000/svg','path');
      p.setAttribute('d','M '+x1+' 132 Q '+mx+' '+my+' '+x2+' 132');
      p.setAttribute('fill','none');
      p.setAttribute('stroke','#d99b3e');
      p.setAttribute('stroke-width',String(1.2+wArr[i]*8));
      p.setAttribute('stroke-opacity',String(0.18+wArr[i]*0.82));
      arcs.appendChild(p);
    }
  });
  h.textContent='"'+active+'" pulls strongest context from its brightest amber arc';
}
window.onBeat=function(b){active=b===0?'bank':b===1?'flooded':'monsoon';render();};
render();
</script>`;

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
        shortTitle: "Snowball Curve",
        title: "Simple vs Compound Growth",
        type: "motion_stage",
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
              "हर साल आपका base बड़ा होता जाता है, इसलिए शुरू में growth slow लगती है लेकिन कुछ सालों बाद curve अचानक ऊपर shoot करता है।",
            caption:
              "Each cycle expands the base — slow at first, then explosive over time.",
            estimatedSec: 7,
          },
        ],
        stageHtml: SNOWBALL_MOTION_HTML,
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
        shortTitle: "Live Arcs",
        title: "Words Define Each Other",
        type: "motion_stage",
        beats: [
          {
            id: "att-1-b1",
            narration:
              "Look at the word bank. Next to river, the brightest attention arc links bank directly to river so the model knows it means land, not finance.",
            caption:
              "Attention links 'bank' strongly to 'river' to resolve its meaning instantly.",
            estimatedSec: 7,
          },
          {
            id: "att-1-b2",
            narration:
              "Click any word on the stage to watch how every token pulls context from the entire sentence in parallel.",
            caption:
              "Click any word to inspect how self-attention re-weights context live.",
            estimatedSec: 7,
          },
        ],
        stageHtml: ATTENTION_MOTION_HTML,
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
