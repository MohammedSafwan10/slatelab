/**
 * The six lessons behind the home board's starter cards, written by hand.
 * `build.ts` turns this into public/starters/: it looks up the drawings and photos and records the voice.
 *
 * Each step is [English, Hinglish, ops, chapter?]. Board text is English in both.
 * `answer` is the index of the right choice.
 */
const add = (id, kind, props = {}) => ({ op: "add", id, kind, ...props });
const set = (id, props) => ({ op: "set", id, ...props });
const remove = (...ids) => ({ op: "remove", ids });
const note = (id, label, at = "bottom") => add(id, "note", { label, at });

export const LESSONS = [
  {
    slug: "binary-search",
    topic: "How binary search works",
    steps: [
      [
        "A dictionary has about a thousand pages, so how do you find one word in seconds?",
        "एक dictionary में करीब thousand pages होते हैं, फिर भी एक word seconds में कैसे मिल जाता है?",
        [add("p", "photo", { label: "One word, 1000 pages", wiki: ["Dictionary"], pics: ["book"] })],
        "The puzzle",
      ],
      [
        "You never start at page one. You open the middle and throw half the book away.",
        "आप page one से शुरू नहीं करते। बीच से खोलते हो, और आधी book हटा देते हो।",
        [remove("p"), add("a", "array", { values: [3, 8, 12, 17, 23, 31, 44, 56, 68, 72, 81] })],
      ],
      [
        "Here are eleven sorted numbers, and our job is to find sixty eight.",
        "ये रहे ग्यारह sorted numbers, और हमें ढूँढना है sixty eight।",
        [{ op: "mark", ids: ["a"] }, note("goal", "Find 68. The list is sorted.", "top")],
        "The hunt",
      ],
      [{ op: "search", id: "a", target: 68 }],
      [
        "Every check throws away half of what is left, and that is the whole trick.",
        "हर check बचे हुए numbers का आधा हिस्सा हटा देता है, बस यही पूरी trick है।",
        [remove("a", "a_verdict", "goal"), add("t", "tree", { labels: ["11 items", "5 left", "2 left", "1 left"], values: [-1, 0, 1, 2], show: 4 })],
        "Why it is fast",
      ],
      [
        "Now try a million items. Halving them needs only twenty checks at most.",
        "अब ten lakh items सोचो। आधा-आधा करने पर ज़्यादा से ज़्यादा सिर्फ़ twenty checks लगते हैं।",
        [remove("t"), add("b", "bars", { values: [1000000, 20], labels: ["one by one", "halving"], highlight: [1] })],
      ],
      [
        "But remember the one condition: the list must be sorted, or halving makes no sense.",
        "पर एक शर्त याद रखो: list sorted होनी चाहिए, वरना आधा हटाने का कोई मतलब नहीं।",
        [remove("b"), add("s", "compare", { labels: ["Sorted", "Unsorted"], left: ["Halve safely", "20 checks"], right: ["Cannot skip", "Check all"] })],
        "The rule",
      ],
    ],
    /** Spoken over the steps the search itself produces. */
    search: {
      "en-IN": [
        "The middle number is thirty one. Ours is bigger, so the whole left half goes.",
        "Now the middle is sixty eight. Found it, in just two checks.",
      ],
      enhi: [
        "बीच का number thirty one है। हमारा number बड़ा है, इसलिए पूरा left वाला आधा हिस्सा गया।",
        "अब बीच में है sixty eight। मिल गया, सिर्फ़ two checks में।",
      ],
    },
    quiz: {
      answer: 1,
      "en-IN": {
        intro: "Your turn. Think about halving, then pick one.",
        prompt: "A phone book has 1,000 sorted names. About how many checks does binary search need at most?",
        choices: ["About 500, half of them", "About 10, halving each time", "All 1,000, one by one"],
        explain: "Each check halves the list, and ten halvings take 1,000 down to one.",
        hint: "Halve 1,000 again and again until one name is left.",
      },
      enhi: {
        intro: "अब आपकी बारी। Halving के बारे में सोचो और एक चुनो।",
        prompt: "एक phone book में 1,000 sorted names हैं। Binary search को ज़्यादा से ज़्यादा कितने checks लगेंगे?",
        choices: ["करीब 500, यानी आधे names", "करीब 10, क्योंकि हर बार आधा होता है", "पूरे 1,000, एक-एक करके"],
        explain: "हर check list को आधा कर देता है, और दस बार आधा करने पर 1,000 से एक बचता है।",
        hint: "1,000 को बार-बार आधा करो जब तक एक name न बच जाए।",
      },
    },
  },
  {
    slug: "internet-history",
    topic: "How the internet started",
    steps: [
      [
        "The very first message sent between two computers far apart crashed after two letters.",
        "दूर रखे दो computers के बीच भेजा गया पहला message सिर्फ़ दो letters के बाद crash हो गया था।",
        [add("p", "photo", { label: "The first router", wiki: ["Interface Message Processor"], pics: ["desktop computer"] })],
        "A broken hello",
      ],
      [
        "In 1969 a student tried to type LOGIN, but only L and O arrived.",
        "1969 में एक student ने LOGIN type करना चाहा, पर सिर्फ़ L और O पहुँचे।",
        [remove("p"), add("f", "flow", { labels: ["UCLA", "Stanford lab"], label: "L O ...", pics: ["desktop computer", "desktop computer"], of: "device" })],
      ],
      [
        "That small network was called ARPANET, and it joined a few American research computers.",
        "उस छोटे network का नाम ARPANET था, और वो America के कुछ research computers को जोड़ता था।",
        [remove("f"), add("t", "timeline", { labels: ["ARPANET", "TCP/IP", "World Wide Web", "Browsers", "India online"], values: ["1969", "1983", "1989", "1993", "1995"], wiki: ["ARPANET", "Vint Cerf", "Tim Berners-Lee", "Mosaic (web browser)", ""], pics: ["satellite antenna", "handshake", "spider web", "desktop computer", "mobile phone"], of: "step", show: 1, highlight: [0] })],
        "Five leaps",
      ],
      [
        "Soon many networks existed, but they could not talk until everyone adopted one language, TCP/IP.",
        "जल्द ही कई networks बन गए, पर सबने एक भाषा TCP/IP अपनाई, तभी वो आपस में बात कर पाए।",
        [set("t", { show: 2, highlight: [1] })],
      ],
      [
        "In 1989 Tim Berners-Lee proposed the Web: pages with links that jump to other pages.",
        "1989 में Tim Berners-Lee ने Web का idea दिया: ऐसे pages जिनके links दूसरे pages पर ले जाते हैं।",
        [set("t", { show: 3, highlight: [2] })],
      ],
      [
        "Then browsers like Mosaic put pictures and clicking in front of ordinary people.",
        "फिर Mosaic जैसे browsers ने pictures और click करना आम लोगों तक पहुँचा दिया।",
        [set("t", { show: 4, highlight: [3] })],
      ],
      [
        "And on Independence Day in 1995, public internet service opened in India.",
        "और 1995 के Independence Day पर India में आम लोगों के लिए internet service शुरू हुई।",
        [set("t", { show: 5, highlight: [4] })],
      ],
      [
        "Remember this: the internet is the roads, and the Web is what travels on them.",
        "याद रखो: internet सड़कें हैं, और Web उन सड़कों पर चलने वाली चीज़ है।",
        [remove("t"), add("c", "compare", { labels: ["Internet", "Web"], left: ["Cables and routers", "Started 1969", "Moves any data"], right: ["Pages and links", "Proposed 1989", "Runs on top"] })],
        "The rule",
      ],
    ],
    quiz: {
      answer: 2,
      "en-IN": {
        intro: "Quick check: roads, or what runs on them?",
        prompt: "You send a voice call over mobile data without opening any web page. What are you using?",
        choices: ["The Web, but not the internet", "Neither, it is only the phone tower", "The internet, but not the Web"],
        explain: "The internet carries any data. The Web is only the linked pages that travel over it.",
        hint: "Which one is the road, and which one is a kind of traffic?",
      },
      enhi: {
        intro: "Quick check: सड़क, या सड़क पर चलने वाली चीज़?",
        prompt: "आप बिना कोई web page खोले mobile data से voice call करते हो। आप क्या इस्तेमाल कर रहे हो?",
        choices: ["Web, पर internet नहीं", "दोनों में से कुछ नहीं, बस phone tower", "Internet, पर Web नहीं"],
        explain: "Internet कोई भी data ले जाता है। Web सिर्फ़ links वाले pages हैं जो उस पर चलते हैं।",
        hint: "कौन सी सड़क है और कौन सा उस पर चलने वाला traffic?",
      },
    },
  },
  {
    slug: "tcp-vs-udp",
    topic: "TCP vs UDP",
    steps: [
      [
        "Why can a video call glitch and carry on, while a downloaded file never loses a byte?",
        "Video call अटककर भी चलती रहती है, पर download हुई file का एक byte भी क्यों नहीं खोता?",
        [add("v", "box", { label: "Video call", sub: "may glitch", icon: "phone", at: "left" }), add("d", "box", { label: "Download", sub: "must be exact", icon: "package", at: "right" })],
        "Two promises",
      ],
      [
        "Both travel as small packets, and on the way some packets can simply get lost.",
        "दोनों छोटे-छोटे packets में चलते हैं, और रास्ते में कुछ packets खो भी सकते हैं।",
        [remove("v", "d"), add("s", "scene", { cast: [{ id: "a", who: "laptop", at: "left", label: "Sender" }, { id: "k", who: "package", at: "middle", count: 4, label: "Packets" }, { id: "b", who: "mobile phone", at: "right", label: "Receiver" }], moves: [{ from: "a", to: "k" }, { from: "k", to: "b" }] })],
      ],
      [
        "TCP first shakes hands: are you there, yes I am, great, let us begin.",
        "TCP पहले handshake करता है: सुन रहे हो? हाँ सुन रहा हूँ। ठीक है, शुरू करते हैं।",
        [remove("s"), add("h", "flow", { labels: ["SYN", "SYN-ACK", "ACK"], label: "3-way handshake", pics: ["waving hand", "waving hand", "handshake"], of: "step" })],
        "TCP: the careful one",
      ],
      [
        "Then it numbers every packet, waits for a receipt, and sends lost ones again.",
        "फिर वो हर packet पर number लगाता है, receipt का wait करता है, और खोए packet दोबारा भेजता है।",
        [remove("h"), add("r", "scene", { cast: [{ id: "a", who: "laptop", at: "left", label: "Sender" }, { id: "k", who: "package", at: "middle", count: 3, label: "1, 2, 3", fx: "tick" }, { id: "b", who: "mobile phone", at: "right", label: "Got it" }], moves: [{ from: "a", to: "k", label: "resend 2" }, { from: "b", to: "a", label: "receipt" }] })],
      ],
      [
        "UDP skips all of that. It just keeps throwing packets and never looks back.",
        "UDP ये सब छोड़ देता है। वो बस packets फेंकता जाता है और पीछे मुड़कर नहीं देखता।",
        [remove("r"), add("u", "scene", { cast: [{ id: "a", who: "laptop", at: "left", label: "Sender" }, { id: "k", who: "package", at: "middle", count: 5, label: "Keep going" }, { id: "x", who: "package", at: "bottom", label: "Lost", fx: "cross" }, { id: "b", who: "mobile phone", at: "right", label: "Receiver" }], moves: [{ from: "a", to: "k" }, { from: "k", to: "b", label: "no waiting" }] })],
        "UDP: the fast one",
      ],
      [
        "In a live call, a late packet is useless, so it is better to skip it.",
        "Live call में देर से आया packet बेकार है, इसलिए उसे छोड़ देना ही बेहतर है।",
        [remove("u"), add("c", "compare", { labels: ["TCP", "UDP"], left: ["Handshake first", "Resends lost data", "Files, web, banking"], right: ["No handshake", "Never resends", "Calls, games, live"], show: 3 })],
      ],
      [
        "The rule: if every byte matters choose TCP, and if time matters choose UDP.",
        "Rule सीधा है: हर byte ज़रूरी हो तो TCP, और time ज़रूरी हो तो UDP।",
        [{ op: "mark", ids: ["c"] }],
        "The rule",
      ],
    ],
    quiz: {
      answer: 0,
      "en-IN": {
        intro: "Now you decide which one fits.",
        prompt: "An online cricket game sends each player's position many times a second. Which fits best?",
        choices: ["UDP, a newer position replaces a lost one", "TCP, every old position must arrive", "TCP, because UDP cannot send numbers"],
        explain: "A lost position is soon out of date, so resending it would only add delay.",
        hint: "Is an old position still useful half a second later?",
      },
      enhi: {
        intro: "अब आप तय करो कौन सा सही बैठेगा।",
        prompt: "एक online cricket game हर second कई बार player की position भेजता है। कौन सा बेहतर है?",
        choices: ["UDP, क्योंकि नई position खोई हुई की जगह ले लेती है", "TCP, क्योंकि हर पुरानी position पहुँचनी चाहिए", "TCP, क्योंकि UDP numbers नहीं भेज सकता"],
        explain: "खोई हुई position जल्दी ही पुरानी हो जाती है, उसे दोबारा भेजने से बस delay बढ़ता है।",
        hint: "क्या आधा second पुरानी position अब भी काम की है?",
      },
    },
  },
  {
    slug: "sound-pitch",
    topic: "How sound makes high and low notes",
    steps: [
      [
        "Why does a short flute sing high while a big drum booms low?",
        "छोटी बाँसुरी ऊँचा क्यों गाती है, और बड़ा drum धीमी भारी आवाज़ क्यों करता है?",
        [add("p", "photo", { label: "Flute: a high voice", wiki: ["Bansuri"], pics: ["flute"] })],
        "Two voices",
      ],
      [
        "Every sound starts with something shaking, and that shake pushes the air in waves.",
        "हर आवाज़ किसी चीज़ के काँपने से शुरू होती है, और वो कंपन हवा को waves में धकेलता है।",
        [remove("p"), add("w", "wave", { a: 0.6, b: 2, label: "Air pushed in waves" })],
      ],
      [
        "Shake slowly and you get few waves each second, which your ear hears as low.",
        "धीरे काँपे तो हर second कम waves बनती हैं, और कान को आवाज़ नीची लगती है।",
        [set("w", { b: 2, label: "Few waves: low note" })],
        "Count the waves",
      ],
      [
        "Shake faster, pack in more waves, and the very same air now sounds high.",
        "तेज़ काँपे, ज़्यादा waves भर दो, और वही हवा अब ऊँचा सुर सुनाती है।",
        [set("w", { b: 7, label: "Many waves: high note" })],
      ],
      [
        "This count per second is called frequency. The tuning note A is 440 every second.",
        "हर second की इस गिनती को frequency कहते हैं। Tuning वाला note A हर second 440 बार काँपता है।",
        [note("hz", "A = 440 waves each second", "top")],
      ],
      [
        "Taller waves do not change the note. They only make the same note louder.",
        "Waves को ऊँचा करने से note नहीं बदलता। वही सुर बस ज़्यादा ज़ोर से सुनाई देता है।",
        [remove("hz"), set("w", { a: 1, b: 7, label: "Taller: louder, same note" })],
        "Loud is different",
      ],
      [
        "Short, tight and light things shake fast, so press a guitar string and its note climbs.",
        "छोटी, कसी हुई और हल्की चीज़ें तेज़ काँपती हैं, इसलिए guitar की string दबाते ही सुर ऊपर जाता है।",
        [remove("w"), add("g", "compare", { labels: ["High note", "Low note"], left: ["Short string", "Tight string", "Thin string"], right: ["Long string", "Loose string", "Thick string"] })],
      ],
      [
        "Remember: faster shaking means a higher note, and bigger shaking means a louder one.",
        "याद रखो: तेज़ कंपन मतलब ऊँचा सुर, और बड़ा कंपन मतलब ज़ोरदार आवाज़।",
        [remove("g"), add("x", "compare", { labels: ["Faster shaking", "Bigger shaking"], left: ["Higher note"], right: ["Louder note"] })],
        "The rule",
      ],
    ],
    quiz: {
      answer: 1,
      "en-IN": {
        intro: "Listen with your head now.",
        prompt: "You pluck a guitar string harder without changing its length or tightness. What changes?",
        choices: ["The note goes higher", "It gets louder, the note stays", "The note goes lower"],
        explain: "A harder pluck makes taller waves. The number of waves each second stays the same.",
        hint: "Harder changes how big the shake is, not how fast it is.",
      },
      enhi: {
        intro: "अब दिमाग से सुनो।",
        prompt: "आप guitar की string को ज़ोर से छेड़ते हो, उसकी length और कसाव वही रहते हैं। क्या बदलेगा?",
        choices: ["Note ऊँचा हो जाएगा", "आवाज़ तेज़ होगी, note वही रहेगा", "Note नीचा हो जाएगा"],
        explain: "ज़ोर से छेड़ने पर waves ऊँची होती हैं। हर second की waves की गिनती वही रहती है।",
        hint: "ज़ोर से कंपन बड़ा होता है, तेज़ नहीं।",
      },
    },
  },
  {
    slug: "pythagoras",
    topic: "Pythagorean theorem",
    steps: [
      [
        "A ladder stands three metres from a wall and reaches four metres up. How long is it?",
        "एक सीढ़ी दीवार से three metre दूर रखी है और four metre ऊपर पहुँचती है। सीढ़ी कितनी लंबी है?",
        [add("t", "triangle", { a: 3, b: 4 })],
        "The ladder",
      ],
      [
        "Look at the shape: ground and wall meet at a right angle, and the ladder closes it.",
        "Shape देखो: ज़मीन और दीवार right angle बनाती हैं, और सीढ़ी triangle पूरा करती है।",
        [{ op: "mark", ids: ["t"] }],
      ],
      [
        "Now build a square on each side. Their areas hide a beautiful secret.",
        "अब हर side पर एक square बनाओ। इनके areas में एक कमाल का राज़ छिपा है।",
        [set("t", { squares: true })],
        "Three squares",
      ],
      [
        "The two smaller squares hold nine and sixteen little tiles.",
        "दोनों छोटे squares में nine और sixteen छोटी tiles आती हैं।",
        [note("n1", "9 + 16", "right")],
      ],
      [
        "Together that is twenty five, exactly the tiles in the big square.",
        "दोनों मिलाकर twenty five, ठीक उतनी जितनी बड़े square में हैं।",
        [remove("n1"), add("f", "formula", { latex: "3^2 + 4^2 = 25 = 5^2", at: "bottom" })],
      ],
      [
        "So the big square has side five, and the ladder is five metres long.",
        "तो बड़े square की side five है, यानी सीढ़ी five metre लंबी है।",
        [add("ans", "verdict", { label: "ladder = 5 m", at: "right" })],
        "Solved",
      ],
      [
        "Stretch the triangle to six and eight, and the rule still holds: the answer is ten.",
        "Triangle को six और eight कर दो, rule फिर भी सही रहता है: जवाब ten आता है।",
        [remove("ans"), set("t", { a: 6, b: 8 }), set("f", { latex: "6^2 + 8^2 = 100 = 10^2" })],
      ],
      [
        "Remember, in a right triangle, the two short sides squared add up to the long side squared.",
        "याद रखो, right triangle में दो छोटी sides के squares जोड़ो तो सबसे लंबी side का square मिलता है।",
        [set("f", { latex: "a^2 + b^2 = c^2" })],
        "The rule",
      ],
    ],
    quiz: {
      answer: 2,
      "en-IN": {
        intro: "One for you. Square, add, then take the root.",
        prompt: "A TV screen is 12 units wide and 5 units tall. How long is its diagonal?",
        choices: ["17, just add the sides", "7, the difference of the sides", "13, since 144 + 25 = 169"],
        explain: "Square each side, add to get 169, and 13 times 13 is 169.",
        hint: "Square 12 and 5 first, then add.",
      },
      enhi: {
        intro: "अब एक आपके लिए। Square करो, जोड़ो, फिर root लो।",
        prompt: "एक TV screen 12 units चौड़ी और 5 units ऊँची है। उसका diagonal कितना होगा?",
        choices: ["17, बस sides जोड़ दो", "7, दोनों sides का फ़र्क", "13, क्योंकि 144 + 25 = 169"],
        explain: "हर side का square लो, जोड़कर 169 आता है, और 13 गुना 13 होता है 169।",
        hint: "पहले 12 और 5 का square लो, फिर जोड़ो।",
      },
    },
  },
  {
    slug: "water-cycle",
    topic: "The water cycle",
    steps: [
      [
        "The water in your glass may once have been drunk by a dinosaur. How?",
        "आपके glass का पानी कभी किसी dinosaur ने भी पिया हो सकता है। कैसे?",
        [add("p", "photo", { label: "Very old water", wiki: ["Tyrannosaurus"], pics: ["sauropod"] })],
        "Old water",
      ],
      [
        "Earth keeps reusing the same water, and the sun is the engine that moves it.",
        "धरती उसी पानी को बार-बार इस्तेमाल करती है, और सूरज वो engine है जो उसे घुमाता है।",
        [remove("p"), add("c", "cycle", { labels: ["Evaporation", "Clouds", "Rain", "Rivers and sea"], label: "Sun powers it", show: 1, highlight: [0] })],
      ],
      [
        "Sunlight warms seas and ponds, and water rises into the air as invisible vapour.",
        "धूप समुद्र और तालाबों को गरम करती है, और पानी बिना दिखे भाप बनकर हवा में उठता है।",
        [set("c", { show: 1, highlight: [0] })],
        "Going up",
      ],
      [
        "High up the air is cold, so the vapour turns into tiny drops we call clouds.",
        "ऊपर हवा ठंडी होती है, इसलिए भाप नन्ही बूँदों में बदलती है जिन्हें हम बादल कहते हैं।",
        [set("c", { show: 2, highlight: [1] })],
      ],
      [
        "The drops bump and grow until they are too heavy to float, and down comes rain.",
        "बूँदें टकराकर बड़ी होती हैं, इतनी भारी कि तैर न सकें, और बारिश गिरती है।",
        [set("c", { show: 3, highlight: [2] })],
        "Coming down",
      ],
      [
        "Rivers and groundwater carry it back to the sea, ready to rise again.",
        "नदियाँ और ज़मीन के अंदर का पानी उसे वापस समुद्र ले जाते हैं, फिर से उठने के लिए।",
        [set("c", { show: 4, highlight: [3] })],
      ],
      [
        "In India this loop arrives as the monsoon, which fills our fields and reservoirs.",
        "India में यही चक्कर monsoon बनकर आता है, जो हमारे खेत और बाँध भरता है।",
        [remove("c"), add("m", "photo", { label: "Monsoon", wiki: ["Rain"], pics: ["cloud with rain"] })],
      ],
      [
        "Salt stays behind when seawater evaporates, so rain is fresh. No new water, only a new journey.",
        "समुद्र का पानी उड़ता है तो नमक पीछे रह जाता है, इसलिए बारिश मीठी होती है। पानी नया नहीं, सफ़र नया है।",
        [remove("m"), add("f", "flow", { labels: ["Salty sea", "Pure vapour", "Fresh rain"], label: "Salt stays behind", pics: ["water wave", "cloud", "cloud with rain"], of: "step" })],
        "The rule",
      ],
    ],
    quiz: {
      answer: 0,
      "en-IN": {
        intro: "Think about what leaves the sea and what stays.",
        prompt: "The sea is salty. Why is the rain that comes from it not salty?",
        choices: ["Only water evaporates, the salt stays in the sea", "Clouds filter the salt out as they drift", "Cold air destroys the salt high up"],
        explain: "Evaporation lifts water as vapour and leaves the dissolved salt behind.",
        hint: "What is left in a pan after salty water boils away?",
      },
      enhi: {
        intro: "सोचो समुद्र से क्या ऊपर जाता है और क्या पीछे रह जाता है।",
        prompt: "समुद्र खारा है, फिर उससे बनी बारिश खारी क्यों नहीं होती?",
        choices: ["सिर्फ़ पानी उड़ता है, नमक समुद्र में रह जाता है", "बादल चलते-चलते नमक छान देते हैं", "ऊपर की ठंडी हवा नमक को खत्म कर देती है"],
        explain: "Evaporation में पानी भाप बनकर उठता है और घुला हुआ नमक पीछे रह जाता है।",
        hint: "खारा पानी उबालकर उड़ाने पर बर्तन में क्या बचता है?",
      },
    },
  },
];
