# Khadija Azhar — Personal Portfolio

Portfolio of a **Senior Software Engineer (6+ years)** specialising in **LLM evaluation, benchmark quality control, backend engineering and cloud delivery**. Featured projects: VeriAnvil, SentinelQA, DataForge, InferGate, SecurePipe, AegisOps and ReliefGrid PK.

The website was created as a lightweight static site using:

* **HTML5** for structure
* **CSS3** for styling, responsive layouts, animations, and visual effects
* **Vanilla JavaScript** for interactions, scroll effects, navigation, and the interactive **Boss Mode** portrait
* **Git & GitHub** for version control
* **Netlify** for deployment and hosting

## About the Design

The portfolio is built to read as an engineering portfolio, with every claim traceable to a repository or the CV.

The visual direction combines a **dark executive-tech aesthetic** with subtle feminine and futuristic elements. The interface uses deep black, aubergine, plum, violet, and soft accent tones, along with editorial typography and interactive details.

Some of the custom features include:

* Interactive **Boss Mode** portrait
* Animated hero text
* Responsive navigation
* Scroll-reveal animations
* Interactive project sections
* Career timeline
* Technology stack section
* Custom favicon
* Mobile-responsive layouts
* Reduced-motion accessibility support

Clone the repository:

```bash
git clone https://github.com/KhadijaAzhar902/khadija-portfolio.git
```

Open the project folder in VS Code and launch `index.html` using **Live Server**, or simply open `index.html` directly in your browser.

## Deployment

The source code is stored and version-controlled on **GitHub**.

The completed static website is deployed through **Netlify**, which is used as the hosting and continuous deployment platform. Netlify is not used to build the website itself.

Changes follow this workflow:

```text
VS Code → Git → GitHub → Netlify
```

Whenever changes are pushed to the main GitHub branch, Netlify automatically publishes the updated version of the website.

## Contact Form Backend

The contact form posts to a small Netlify Function (`netlify/functions/contact.mjs`, served at `/api/contact`). It checks the input, blocks spam (hidden field and rate limit), saves each message in Netlify Blobs and emails it through [Resend](https://resend.com). It reports success only when Resend accepts the email; failures are written to the function log.

Set these in Netlify under **Site configuration → Environment variables**:

| Variable | Needed | Purpose |
|---|---|---|
| `RESEND_API_KEY` (or `resend`) | For email | API key from Resend. Without it, messages are saved but the visitor is told sending failed. Redeploy after changing it. |
| `CONTACT_TO` | No | Where messages are sent. Defaults to the address on the site. |
| `CONTACT_FROM` | No | Sender address. The default test sender only delivers to the Resend account's own email. |

Run the backend tests with `npm test`. The form needs Netlify (or `netlify dev`) to send; with Live Server it offers the email app instead.

## Live Portfolio

**khadijaazhar.netlify.app**

## Author

**Khadija Azhar**
**KhadijaAzhar902**

---

Designed as a personal space to document what I build, what I learn, and where I am heading in technology.
