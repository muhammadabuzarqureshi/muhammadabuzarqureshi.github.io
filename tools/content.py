"""All the words on the site. Edit here, then run: python tools/build.py"""

SITE = "https://muhammadabuzarqureshi.github.io"
NAME = "Muhammad Abu Zar Qureshi"
LI = "https://www.linkedin.com/in/muhammad-abu-zar-qureshi"
GH = "https://github.com/muhammadabuzarqureshi"
EMAIL = "abuzarq66@gmail.com"
CERTS_LI = LI + "/details/certifications/"

NAV = [("/", "Home"), ("/projects.html", "Projects"), ("/certificates.html", "Certificates"), ("/experience.html", "Experience"),
       ("/skills.html", "Skills"), ("/about.html", "About"), ("/contact.html", "Contact")]

ROLE = "Backend and AI developer"

# Shown on the Home and Contact pages and in the shell. Leave empty to show nothing.
# Example: "Open to remote backend work, part time. I reply within a day."
AVAILABILITY = ""

# group, [(icon file in assets/icons or None, label)]
STACK = [
    ("Languages", [("python", "Python"), ("rust", "Rust"), ("javascript", "JavaScript"), ("typescript", "TypeScript"), (None, "SQL"), ("html5", "HTML"), ("css", "CSS")]),
    ("Backend and web", [("fastapi", "FastAPI"), ("nodedotjs", "Node.js"), ("express", "Express"), ("react", "React"), ("vite", "Vite"), ("postgresql", "PostgreSQL"), (None, "SQL Server"), (None, "REST APIs")]),
    ("AI tools", [("ollama", "Ollama"), ("googlegemini", "Gemini"), (None, "OpenRouter"), (None, "Edge-TTS voices"), (None, "Local LLMs"), (None, "Machine learning")]),
    ("IT and platforms", [(None, "Microsoft 365"), (None, "Google Workspace"), (None, "ERP systems"), ("linux", "Linux"), ("docker", "Docker"), ("githubactions", "GitHub Actions"), ("git", "Git")]),
    ("Security and servers", [(None, "ISO/IEC 27001"), (None, "ISMS"), (None, "IT audit"), (None, "Security testing"), (None, "Server management")]),
]

# Listed on the CV only
CV_SKILLS = ("Support", "IT helpdesk, technical support, user access, network faults")

# name, image in assets/img (None = the drawn NullPath diagram), description, stack, repository
PROJECTS = [
    ("IFF-Sentinel", "iff-sentinel", "Tests login code by attacking it. It sends 14 hostile requests, such as replayed logins and tampered tokens, to a running app and reports which ones get through. An AI model on the same computer can explain each finding, so no code leaves the machine.", "Rust, Python, Qwen2.5-Coder", "IFF-Sentinel"),
    ("NullPath", None, "An experimental encrypted channel that hides message sizes. Every message becomes envelopes of exactly 1,024 bytes, and each real one is sent among decoys. It has had no outside security review.", "Rust, C bindings", "NullPath"),
    ("Jarvis", "jarvis", "A personal AI assistant that runs AI models on your own computer. It switches between local models for code, reasoning and chat, and comes with a web interface and installers.", "Python, React, Vite, Ollama", "jarvis-ai-system"),
    ("PackFocus-Bot", "packfocus", "A website chat assistant for custom packaging companies. It is told to stay on packaging topics, falls back to a second AI provider when the first fails, and can read its answers aloud.", "Node.js, Gemini, OpenRouter, Edge-TTS", "PackFocus-Bot"),
    ("Achivex Search", "achivex", "A search engine with its own crawler and index. It ranks pages by term frequency, checks them for SEO problems, and includes an AI agent.", "Node.js, Express, Cheerio, Ollama", "achivex-search-engine"),
]

# A video per project in assets/video, made in the video folder: name -> (file, seconds)
VIDEOS = {"IFF-Sentinel": ("iff-sentinel", 23), "NullPath": ("nullpath", 22), "Jarvis": ("jarvis", 22), "PackFocus-Bot": ("packfocus", 24), "Achivex Search": ("achivex", 21)}

COMPANY_WORK = [
    ("AI for Hungarian law", "Kiss Péter Pál E.V.", "Architecture, backend logic and API integration for AI software related to Hungarian law."),
    ("ERP and IT operations", "Siddiqia Rice Mills", "Keeping the ERP, databases, network and servers running, managing accounts in Microsoft 365 and Google Workspace, and automating routine tasks with AI."),
    ("Enterprise CRM and Auto Dialer Pro", "Client work", "Private software built for clients: a customer management system and an automatic calling platform."),
    ("Dispatch and fleet software", "IGET Solutions", "Put dispatch and fleet management software in place, and led IT infrastructure and security practices."),
]

PRIVATE_WORK = [
    ("AI automation systems", "Private projects", "Hungarian and personal projects, including youtube_autopilot, EGOM24-News-Publisher, Rosta-AI-HRM and ai-agent."),
    ("Automated YouTube channels", "Personal project", "A daily workflow, run from Git, that writes scripts, generates videos and schedules them using AI services."),
]

# title, organisation, dates, first month, month after the last, current, points.
# Months count from Oct 2022 = 1. The end is None for a current job.
# Use None, None to leave a job off the chart.
JOBS = [
    ("Software Developer", "Kiss Péter Pál E.V., Hungary (remote)", "Jul 2026 to present", 46, None, True, ["AI work related to Hungarian law, with an international team", "Software architecture and development", "Backend logic and API integration", "System maintenance, optimization and code quality"]),
    ("IT Manager", "Siddiqia Rice Mills (Pvt.) Ltd., Lahore", "Mar 2026 to present", 42, None, True, ["IT infrastructure, ERP and database administration, and user access", "Microsoft 365 and Google Workspace administration and user support", "Server, network and email troubleshooting", "Technology support for the export and marketing teams", "AI automation for routine work"]),
    ("Head of IT", "IGET Solutions Pvt Ltd, Lahore", "Aug 2025 to Feb 2026", 35, 42, False, ["Led IT operations, infrastructure and cybersecurity practices", "Internal software and its documentation", "Improving technical processes"]),
    ("Research and Development Engineer", "IGET Solutions Pvt Ltd, Lahore", "Apr 2025 to Feb 2026", 31, 42, False, ["Researched AI technologies", "Developed product concepts from feasibility to introduction"]),
    ("Operations Manager", "IGET Solutions Pvt Ltd, Lahore", "Apr 2023 to Feb 2026", 7, 42, False, ["Supervised daily operations", "Put dispatch and fleet management software in place", "Documented processes and supported the team"]),
    ("Construction Manager", "Zunair and Co. Constructions, Lahore", "Mar 2018 to Jul 2018", None, None, False, ["Managed residential project work, finances, inventory and quality checks"]),
]

# subject, school, dates
EDUCATION = [
    ("Avionics Engineering / Avionics Maintenance Technology", "The Superior University", "Oct 2022 to present"),
]

# title, issuer, date, verification link, image in assets/img/certs, image is a logo, alt text
FEATURED = [
    ("ISO/IEC 27001:2022 Lead Auditor", "Mastermind Assurance", "Dec 2025, valid to Dec 2028", "https://learn.mastermindassurance.com/certificates/vi8i5mjgpv", "iso27001", False, "ISO/IEC 27001:2022 Lead Auditor certificate"),
    ("Google Cybersecurity", "Google, on Coursera", "Aug 2025", "https://www.coursera.org/verify/professional-cert/BU0ZWHFURKJ6", "google-cybersecurity", False, "Google Cybersecurity professional certificate"),
    ("Certified Ethical Hacking (v12)", "LearnKartS course, on Coursera", "Jun 2025", "https://www.coursera.org/verify/specialization/WEV4ZIASSDPL", "learnkarts", False, "Certified Ethical Hacking (v12) specialization certificate"),
    ("Machine Learning with Python", "freeCodeCamp", "Feb 2025", "https://www.freecodecamp.org/certification/fcc133372dd-bf77-4428-8f12-bc583ec22179/machine-learning-with-python-v7", "freecodecamp-ml", False, "freeCodeCamp Machine Learning with Python certificate"),
    ("Introduction to Drones", "Alison", "Apr 2025", "https://alison.com/certification/check/382b885de9", "alison-drones", False, "Alison Introduction to Drones certificate"),
]
# title, issuer and date, image, and optionally the first month it is no longer valid
# (it then drops off the site at the next build)
MORE_CERTS = [
    ("Certified Ethical Hacking training course", "eHunar, Mar 2025", "ehunar"), ("Ethical Hacking Essentials", "EC-Council, Jun 2024", "eccouncil"),
    ("Communication Foundations", "Project Management Institute, Mar 2024", "pmi"), ("Learning Data Science", "LinkedIn, Feb 2024", "linkedin"),
    ("Creating a Business Plan", "NASBA, Jan 2024", "nasba"), ("Introduction to Programming Using Python", "LinkedIn, Dec 2023", "linkedin"),
    ("Google Analytics", "Google, valid to Feb 2027", "google", "2027-03"), ("Cyber Security", "The Open University, Feb 2023", "openuniversity"),
    ("Network Security", "The Open University, Feb 2023", "openuniversity"), ("Human Resources: Recruitment and Selection", "The Open University, Feb 2023", "openuniversity"),
]

USED = [
    ("Python", "The analysis side of IFF-Sentinel and the Jarvis assistant. Also a freeCodeCamp certificate in machine learning."),
    ("Rust", "The attack engine in IFF-Sentinel and the whole of NullPath."),
    ("JavaScript and Node.js", "Achivex Search and PackFocus-Bot. React and Vite for the Jarvis interface."),
    ("Backend and APIs", "Architecture, backend logic and API integration in my role at Kiss Péter Pál E.V."),
    ("AI and local models", "Ollama models in Jarvis and Achivex, Gemini and OpenRouter in PackFocus-Bot, and AI work related to Hungarian law."),
    ("ERP and databases", "Day-to-day administration at Siddiqia Rice Mills."),
    ("Networks, servers and user support", "Siddiqia Rice Mills, including Microsoft 365, Google Workspace and email. IT operations and infrastructure at IGET Solutions before that."),
    ("Security", "ISO/IEC 27001:2022 Lead Auditor and Google Cybersecurity certificates, ethical hacking courses, and two security projects in Rust."),
]

FAQ = [
    (f"Who is {NAME}?", "I'm a software developer and IT manager in Lahore, Pakistan. I work remotely for Kiss Péter Pál E.V. in Hungary and manage IT at Siddiqia Rice Mills."),
    ("How do you work with Hungary?", "Remotely from Lahore, since July 2026. The work covers software architecture, backend logic, API integration and AI related to Hungarian law."),
    ("What are you studying?", "Avionics engineering at The Superior University, since October 2022."),
]

# The manual page shown by "man abuzar" on the About page and in the shell.
MAN = [
    ("NAME", "abuzar - software developer and IT manager"),
    ("SYNOPSIS", "abuzar [--remote] [--backend] [--ai] [--security]"),
    ("DESCRIPTION", "I work where software, infrastructure and people meet. For a team in Hungary I write backend logic, connect APIs and work on AI related to Hungarian law. At Siddiqia Rice Mills I look after the ERP, the databases, the network and everyone's accounts. I also work remotely with the USA."),
    ("PROJECTS", "Mostly security tools in Rust and AI assistants, some of which run entirely on local models."),
    ("EDUCATION", "Avionics engineering at The Superior University."),
    ("LOCATION", "Lahore, Pakistan"),
    ("NOTES", "Cares about reliable systems, clear communication and changes that are written down."),
]

# Project pages, at /projects/<key>.html. Facts come from each repository's README.
CASES = {
    "iff-sentinel": {
        "name": "IFF-Sentinel",
        "lead": "It attacks your own login server the way a real attacker would, and tells you what gets through.",
        "facts": [("Built with", "Rust and Python"), ("Checks", "14"), ("Tested on", "Windows, macOS, Linux"), ("License", "MIT")],
        "figure": ("iff-sentinel", "IFF-Sentinel report viewer: 4 checks passed and 10 failed, with an explanation and a fix for the selected problem", "The report for a demo server with 10 security holes."),
        "problem": "Login code can look right, pass its tests and still let the wrong person in. So Sentinel does not read the code. It asks the running server.",
        "steps": ["A target file lists the server's addresses and a test account.",
                  "The Rust engine sends 14 attacks against OAuth logins, API keys and sessions.",
                  "Python writes a report with an explanation and a standard fix for every failed check.",
                  "An AI model on the same computer can add a second opinion. It never decides whether a check passed."],
        "result": ["The demo tests a server with 10 security holes, then the same server with the holes closed. That run is repeated on three operating systems after every change.",
                   "A check passes only when a normal request worked and the attack was clearly refused, so a server that answers everything with an error gets no passes."],
        "table": (["Demo server", "Passed", "Failed"], [["With 10 holes", "4", "10"], ["Holes closed", "14", "0"]]),
        "after": ("iff-sentinel-after", "IFF-Sentinel report viewer: all 14 checks passed", "The same server with the holes closed."),
        "limits": ["A clean report is not proof that a login is safe. These are 14 common mistakes, not all of them.",
                   "The AI's opinion can be wrong. In testing, the model once advised removing the line that closed a hole, so its text is now shown apart from the built-in fix.",
                   "It is only for systems you own or have permission to test."],
    },
    "nullpath": {
        "name": "NullPath",
        "lead": "An experimental secure channel in Rust that hides message sizes and sends decoys next to every real message.",
        "facts": [("Built with", "Rust, with a C interface"), ("Envelope size", "1,024 bytes"), ("Status", "Experimental, not reviewed"), ("License", "MIT or Apache-2.0")],
        "figure": (None, "One 6-byte message becomes four envelopes of 1,024 bytes each. One is real and three are decoys.", "One short message, sent as four envelopes. Without the key, they look the same."),
        "problem": "Encryption hides what a message says, but not how long it is. NullPath makes every message the same size.",
        "steps": ["Both sides sign a handshake of one 144-byte message each way, and derive the same root key.",
                  "The message and random padding are sealed into a 1,024-byte envelope with ChaCha20-Poly1305.",
                  "It goes out in a group with decoys. The message key decides which position is the real one.",
                  "Each key is used once and wiped, so a stolen key does not open older messages."],
        "result": ["The tests cover the handshake, late and out-of-order messages, forged and replayed packets, size limits and the C interface. They run on Linux, Windows and macOS on every push, and the C program is checked for memory errors with Valgrind.",
                   "Version 0.2.0 fixed a design fault in 0.1.0: both directions shared one key chain, so two people sending at once reused a key. Each direction now has its own keys."],
        "limits": ["It has had no outside security review. Use it to learn and experiment, not to protect people or data that matter.",
                   "It does not hide when you send, how often, or to whom.",
                   "Sending the envelopes over different routes is up to the app that uses it."],
    },
    "jarvis": {
        "name": "Jarvis",
        "lead": "A voice and chat assistant that runs AI models on your own computer.",
        "facts": [("Built with", "Python, React and Node.js"), ("Runs on", "Windows, Linux, macOS"), ("Default model", "qwen2.5-coder:1.5b"), ("License", "MIT")],
        "figure": ("jarvis", "Jarvis web app in standby, with a command box, a model menu and a voice button", "The web app, waiting for a command."),
        "problem": "With its default settings, Jarvis sends your messages only to a model on your own computer. It works as a web app, in the terminal, or in the background by voice.",
        "steps": ["The React web app talks to a small Node.js server that listens only on your computer.",
                  "In AUTO mode, a small model sorts the question into code, problem or chat, and the best installed model answers it.",
                  "Pages that Jarvis generates run in a sandbox. They cannot read the app or use the AI.",
                  "The terminal and voice versions share one Python core, with memory stored in SQLite."],
        "result": ["The tests run on Windows, Linux and macOS. They also run the installers on clean machines and ask a small real model a question.",
                   "The installers add Node.js and Ollama if they are missing, and let you choose the models."],
        "limits": ["Small models make mistakes, so important answers need checking.",
                   "Some optional features use the internet: the web app's voice button, cloud models, online speech and web search."],
    },
}
