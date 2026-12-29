# SlateLab

**A teacher that draws while it talks.** Type any topic and watch it explained on a chalkboard, in English, Hinglish or one of 9 Indian languages.

**[Try it: slatelab.nexdark.com](https://slatelab.nexdark.com)**

**[Watch the 2-minute demo](docs/demo.mp4)**

Built solo for the Sarvam Year-End Hackathon (Dec 25 to 30, 2026), Track 4: Learn a New Skill.

![Typing "how the human heart works" and watching the board draw it step by step](docs/screens/lesson.gif)

<sub>A real lesson recorded from the app, sped up. The voice is off in this recording.</sub>

## Why I built it

A good teacher picks up chalk. They draw one part, explain it, add the next, circle the thing that matters. Most AI tools answer a student with a wall of text. SlateLab answers with a board.

## Try it in a minute

1. Open the [live site](https://slatelab.nexdark.com) and tap one of the six starter cards. No sign-in needed.
2. Sign in with Google and type anything: `how UPI works`, `types of sharks`, `French Revolution`, `why is the sky blue`.
3. In the middle of the lesson, press **Raise Hand** and ask a question.
4. At the end, take the quiz.

## What you get

### The board fits the topic

A heart is drawn part by part. History goes on a timeline. "Types of" becomes a tree with real photos.

| Diagrams that build up | Photos of real things |
| :---: | :---: |
| ![A heart diagram with each chamber labelled](docs/screens/diagram.webp) | ![A tree of shark types, each with a photo](docs/screens/photos.webp) |
| **History on a timeline** | **Taught in your language** |
| ![A timeline of the French Revolution](docs/screens/timeline.webp) | ![How UPI works, narrated in Hinglish](docs/screens/hinglish.webp) |

### Raise your hand, get a drawing back

Ask a doubt at any point. The board clears, the answer is drawn while it is spoken, and then your lesson comes back where you left it.

![Asking why red is on the outside of a rainbow, answered with a drawing](docs/screens/raise-hand.webp)

### Snap a textbook page

Take a photo of a page and the lesson teaches that page. Below, a page of class 10 maths notes became a lesson on arithmetic progressions. The photo is not stored.

![A board teaching the nth term formula from a photographed page](docs/screens/textbook.webp)

### Works on a phone

| Lesson | Formulas | Asking a doubt |
| :---: | :---: | :---: |
| <img src="docs/screens/phone-maths.webp" width="240" alt="Squares on the sides of a triangle"> | <img src="docs/screens/phone-formula.webp" width="240" alt="Finding the long side of a right triangle"> | <img src="docs/screens/phone-ask.webp" width="240" alt="A doubt about vaccines answered in Hinglish"> |

### After the lesson

- **Your turn:** put a timeline in order, run a binary search or match a note by ear, using what the board just drew.
- **Quiz:** graded by Sarvam Prism.
- **Download notes:** a PDF revision sheet with the drawings, your doubts and the question you got wrong.
- **Share:** send a link that replays the lesson with voice. Your friend needs no account.

![The home screen](docs/screens/home.webp)

## Where Sarvam does the work

| Job | Model | Endpoint |
| :--- | :--- | :--- |
| Writes the lesson and quiz | `deepseekv4.1-flash-1017-interactive` on Token Factory | `/v2/chat/completions`, streamed JSON |
| Reads a photographed page | `deepseekv4.1-flash-1017-interactive` (vision) | `/v2/chat/completions` |
| Draws the Raise Hand answer | `deepseekv4.1-flash-1017-interactive` | `/v2/chat/completions` |
| Answers in words if drawing fails | `sarvam-105b-conversations` | `/v1/chat/completions` |
| Speaks | `bulbul:v4-flash` | `/text-to-speech` |
| Grades the quiz | `sarvam-prism` | `/v2/systemone` |
| Checks that a photo shows the right thing | `clef` | `/v2/systemone` |
| Switches language mid-lesson | `mayura:v1` | `/translate` |

## How it works

The model never draws a pixel. It sends small commands such as "add a box", "link these two" or "mark this one". The app checks each command, decides where it goes and draws it in chalk as the voice reaches it.

```mermaid
flowchart LR
  A["Topic or textbook photo"] --> B["DeepSeek streams drawing commands"]
  B --> C["Zod checks each one"]
  C --> D["Code does layout and maths"]
  D --> E["Chalk drawing on the board"]
  B --> F["Bulbul voice"]
  F -. keeps time .-> E
```

- **Code does the maths.** Binary search steps, compound interest and graph points are calculated, never guessed.
- **No model HTML and no `eval()`.** Output is validated and drawn as SVG.
- **Keys stay on the server.** Sign-in is Google only, with daily limits per account (30 lessons).

One honest limit: the facts in a lesson are written by a model and can be wrong, so check anything that matters.

## Run it yourself

You need Node.js 22 or newer and a Sarvam API key from [Indus](https://indus.sarvam.ai).

```bash
git clone https://github.com/MohammedSafwan10/slatelab.git
cd slatelab
npm install
cp .env.example .env   # add your SARVAM_API_KEY
npm run dev            # http://localhost:4321
```

Sign-in is not needed in `npm run dev`.

### Production

The `Dockerfile` builds for x86 and ARM64, listens on port 4321 and reports health at `/api/health`.

```bash
docker build -t slatelab .
docker run -p 4321:4321 --env-file .env -v slatelab-data:/data slatelab
```

| Variable | Needed | Use |
| :--- | :--- | :--- |
| `SARVAM_API_KEY` | yes | Read when the server runs, never at build time |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | yes | Google sign-in. Redirect URI: `<site>/api/auth/callback/google` |
| `BETTER_AUTH_SECRET` | yes | `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | if not slatelab.nexdark.com | The public address |
| `ADMIN_EMAILS` | for `/admin` | Comma-separated Google addresses |
| `OPENVERSE_CLIENT_ID`, `OPENVERSE_CLIENT_SECRET` | no | More lesson photos |
| `CF_ANALYTICS_TOKEN` | no | Visit counts without cookies |

Accounts, usage and shared lessons live in `/data`, so mount a volume there. Run one instance behind a proxy that sets `x-real-ip` (Coolify's Traefik does).

## Credits

Drawings looked up by name come from [OpenMoji](https://openmoji.org), licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). SlateLab redraws them in chalk and shares those versions under the same licence.

Photos are free-licensed pictures from Wikipedia, [Openverse](https://openverse.org) or Wikimedia Commons, each credited on the board.

## More

- [`AGENTS.md`](AGENTS.md): engineering and design rules
- [`HANDOFF.md`](HANDOFF.md): current state and next steps
