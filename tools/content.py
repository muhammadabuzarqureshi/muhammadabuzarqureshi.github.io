"""All the words on the site. Edit here, then run: python tools/build.py"""

SITE = "https://muhammadabuzarqureshi.github.io"
NAME = "Muhammad Abu Zar Qureshi"
LI = "https://www.linkedin.com/in/muhammad-abu-zar-qureshi"
GH = "https://github.com/muhammadabuzarqureshi"
EMAIL = "abuzarq66@gmail.com"
CERTS_LI = LI + "/details/certifications/"

NAV = [("/", "Home"), ("/projects.html", "Projects"), ("/certificates.html", "Certificates"), ("/experience.html", "Experience"),
       ("/skills.html", "Skills"), ("/blog/", "Blog"), ("/about.html", "About"), ("/contact.html", "Contact")]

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

# name, image in assets/img (None = the drawn NullPath diagram), description, stack, repository (None = private code)
PROJECTS = [
    ("Rosta", "rosta", "An HR system for Hungarian companies, from the first CV to payday. It interviews candidates with AI, spots career histories that cannot be true, and runs attendance, contracts and payroll.", "Python, FastAPI, React, TypeScript, PostgreSQL, Gemini", None),
    ("CyberSim", "cybersim", "A network lab for aircraft. You draw the links between sensors, cockpit and ground, attack them in simulation, and measure which protection works. Nine lessons teach how each system talks.", "JavaScript, SVG, ARINC 429, AFDX, ACARS, ADS-B", "aviation-cybersim"),
    ("IFF-Sentinel", "iff-sentinel", "Tests login code by attacking it. It sends 14 hostile requests, such as replayed logins and tampered tokens, to a running app and reports which ones get through. An AI model on the same computer can explain each finding, so no code leaves the machine.", "Rust, Python, Qwen2.5-Coder", "IFF-Sentinel"),
    ("Service CRM", "service-crm", "Runs a repair company's day. Customers ask for a visit online, the office sends a technician, and the job becomes an invoice and the technician's pay.", "Python, Flask, React, SQLAlchemy", None),
    ("PackFocus-Bot", "packfocus", "A website chat assistant for packaging companies. Customers upload a logo, see it on a box and ask for a quote. If one AI provider fails, it switches to another.", "Node.js, Gemini, OpenRouter, Edge-TTS", "PackFocus-Bot"),
    ("Jarvis", "jarvis", "A personal AI assistant that runs AI models on your own computer. It switches between local models for code, reasoning and chat, and comes with a web interface and installers.", "Python, React, Vite, Ollama", "jarvis-ai-system"),
    ("NullPath", None, "An experimental encrypted channel that hides message sizes. Every message becomes envelopes of exactly 1,024 bytes, and each real one is sent among decoys.", "Rust, C bindings", "NullPath"),
    ("Achivex Search", "achivex", "A search engine with its own crawler and index. It ranks pages by term frequency, checks them for SEO problems, and includes an AI agent.", "Node.js, Express, Cheerio, Ollama", "achivex-search-engine"),
]

# A video per project in assets/video, made in the video folder: name -> (file, seconds)
VIDEOS = {"Rosta": ("rosta", 30), "CyberSim": ("cybersim", 29), "Service CRM": ("service-crm", 24), "IFF-Sentinel": ("iff-sentinel", 23), "NullPath": ("nullpath", 22), "Jarvis": ("jarvis", 22), "PackFocus-Bot": ("packfocus", 28), "Achivex Search": ("achivex", 21)}

# Projects you can try in the browser
LIVE = {"CyberSim": "/cybersim/", "IFF-Sentinel": "/iff-sentinel/", "NullPath": "/nullpath/", "Achivex Search": "/achivex/"}

COMPANY_WORK = [
    ("AI for Hungarian law", "Kiss Péter Pál E.V.", "Architecture, backend logic and API integration for AI software related to Hungarian law."),
    ("ERP and IT operations", "Siddiqia Rice Mills", "Keeping the ERP, databases, network and servers running, managing accounts in Microsoft 365 and Google Workspace, and automating routine tasks with AI."),
    ("Enterprise CRM and Auto Dialer Pro", "Client work", "Private software built for clients: a customer management system and an automatic calling platform."),
    ("Dispatch and fleet software", "IGET Solutions", "Put dispatch and fleet management software in place, and led IT infrastructure and security practices."),
]

PRIVATE_WORK = [
    ("AI automation systems", "Private projects", "Hungarian and personal projects, including youtube_autopilot, EGOM24-News-Publisher and ai-agent."),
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
    ("Python", "The Rosta HR system, the server side of the Service CRM, the analysis side of IFF-Sentinel and the Jarvis assistant. Also a freeCodeCamp certificate in machine learning."),
    ("Rust", "The attack engine in IFF-Sentinel and the whole of NullPath."),
    ("JavaScript and Node.js", "CyberSim, Achivex Search and PackFocus-Bot. React and Vite for the Jarvis, Rosta and CRM interfaces."),
    ("Backend and APIs", "Architecture, backend logic and API integration in my role at Kiss Péter Pál E.V."),
    ("AI and local models", "Ollama models in Jarvis and Achivex, Gemini and OpenRouter in PackFocus-Bot and Rosta, and AI work related to Hungarian law."),
    ("ERP and databases", "Day-to-day administration at Siddiqia Rice Mills."),
    ("Networks, servers and user support", "Siddiqia Rice Mills, including Microsoft 365, Google Workspace and email. IT operations and infrastructure at IGET Solutions before that."),
    ("Security", "ISO/IEC 27001:2022 Lead Auditor and Google Cybersecurity certificates, ethical hacking courses, and two security projects in Rust."),
]

FAQ = [
    (f"Who is {NAME}?", "I'm a software developer and IT manager in Lahore, Pakistan. My name is also written Muhammad Abuzar Qureshi. I work remotely for Kiss Péter Pál E.V. in Hungary and manage IT at Siddiqia Rice Mills."),
    ("How do you work with Hungary?", "Remotely from Lahore, since July 2026. The work covers software architecture, backend logic, API integration and AI related to Hungarian law."),
    ("What are you studying?", "Avionics engineering at The Superior University, since October 2022."),
]

# The manual page shown by "man abuzar" on the About page and in the shell.
MAN = [
    ("NAME", "abuzar - software developer and IT manager"),
    ("SYNOPSIS", "abuzar [--remote] [--backend] [--ai] [--security]"),
    ("DESCRIPTION", "I work where software, infrastructure and people meet. For a team in Hungary I write backend logic, connect APIs and work on AI related to Hungarian law. At Siddiqia Rice Mills I look after the ERP, the databases, the network and everyone's accounts. I also work remotely with the USA."),
    ("PROJECTS", "An HR system, an aircraft network lab, a repair company's CRM, security tools in Rust and AI assistants, some of which run entirely on local models."),
    ("EDUCATION", "Avionics engineering at The Superior University."),
    ("LOCATION", "Lahore, Pakistan"),
    ("NOTES", "Cares about reliable systems, clear communication and changes that are written down."),
]

# Project pages, at /projects/<key>.html. Facts come from each repository's README.
CASES = {
    "rosta": {
        "name": "Rosta",
        "lead": "An HR system for Hungarian companies that covers the whole job, from the first CV to payday.",
        "facts": [("Built with", "Python, FastAPI, React"), ("Languages", "Hungarian, English, German"), ("Automated tests", "113 passing"), ("Code", "Private")],
        "figure": ("rosta", "Rosta reports page for a demo company: payroll cost, gross pay, net pay and taxes, with a chart by month", "Payroll reports. Every person and figure shown here is made up."),
        "problem": "Hiring, staff records, attendance and payroll often live in separate places, so the same details get typed again and again. Rosta keeps them together: a hired candidate becomes an employee, and recorded hours become a payslip.",
        "steps": ["A candidate uploads a CV and takes a voice interview with an AI, which asks about that CV.",
                  "Fixed rules, not AI, check whether the career history is possible. The HR team gets a report and makes the decision.",
                  "Employees clock in and out and ask for leave. Managers approve it.",
                  "Payroll works out gross pay, taxes and net pay, and points out anything unusual before a person approves the month.",
                  "It then makes the payslips, the bank payment file and the monthly tax return file."],
        "result": ["In a trial month for a made-up company of 11 people, Rosta flagged a 42.7% jump in one person's net pay, the 49.5 hours of overtime behind it, and 32 missing hours for someone else.",
                   "One demo employee had an invalid bank account number, and Rosta refused to make the payment file until it was corrected. The finished file held 11 payments, and its total matched the payroll."],
        "table": (["On a made-up CV", "Hours a week"], [["Full-time degree", "35"], ["Full-time job", "40"], ["Second full-time job", "40"], ["All at once, for 22 months", "115"]]),
        "after": ("rosta-payroll", "Rosta payroll page listing three findings: missing hours, a jump in net pay and high overtime", "What Rosta found before the month was approved."),
        "limits": ["It does not send tax returns to the Hungarian tax authority. It makes the file, and a person submits it.",
                   "A payroll accountant should confirm the pay rules before a company relies on them.",
                   "The interviews and other AI features need a key from an AI provider such as Gemini."],
    },
    "cybersim": {
        "name": "CyberSim",
        "lead": "Build an aircraft's data network, attack it in simulation, and find out what protects it.",
        "facts": [("Built with", "JavaScript, no libraries"), ("Covers", "ARINC 429, AFDX, ACARS, ADS-B"), ("Lessons", "9, each with a live lab"), ("Automated tests", "34 passing")],
        "figure": ("cybersim", "CyberSim lesson: an infected tablet makes the captain's display show 15,396 ft while the aircraft is really at 12,397 ft", "An infected device has changed the altitude on the display, and nothing warns the pilots."),
        "problem": "Aircraft systems were designed to survive faults, not attackers, and students rarely get to see one attacked. CyberSim does for aircraft what Cisco Packet Tracer does for office networks. The first version won a prize at my university, and this one is rebuilt from the start.",
        "steps": ["You place sensors, switches, displays and radios on a sheet and join them.",
                  "You put an attacker inside a cable, on a switch or on a radio channel.",
                  "Every frame moves through the network in time order. You can open any of them and see its bits.",
                  "The screens show what the pilots and the controller would see, next to what is true.",
                  "The results page repeats the attack against each protection in turn and compares them."],
        "result": ["No result is made up. The simulator knows which frames are real and compares the screens with the truth 50 times a second. The table comes from the final lab, where five attackers work on one aircraft.",
                   "The tests decode published ADS-B messages to their known values, play every lesson to the end, and check 100 quiet runs for false alarms. There were none."],
        "table": (["Protection", "Wrong altitude, no warning"], [["None", "12.0 s"], ["Port binding", "4.8 s"], ["Comparing three sensors", "0 s"], ["Everything on", "0 s"]]),
        "after": ("cybersim-results", "CyberSim results page comparing protections by seconds of wrong altitude, lost data, false messages and ghost aircraft", "Each protection is tested alone, five times."),
        "limits": ["It is for learning. It is not a certified model of a real aircraft.",
                   "It never transmits anything and cannot reach real equipment.",
                   "Signed sensor data is an experiment. AFDX does not have it today."],
    },
    "service-crm": {
        "name": "Service CRM",
        "lead": "It runs a repair company's day, from the customer's first request to the technician's pay.",
        "facts": [("Built with", "Python, Flask, React"), ("Used by", "Admins, dispatchers, technicians"), ("Type", "Client work"), ("Code", "Private")],
        "figure": ("service-crm", "CRM dashboard for a made-up appliance repair company", "The dashboard. The company, people and amounts shown here are made up."),
        "problem": "A repair company has to follow every visit, who did it, which parts were used, whether the customer paid, and how much of that belongs to the technician. This keeps all of it in one place.",
        "steps": ["A customer asks for a repair on a public form, or the office enters it.",
                  "A dispatcher gives the job to a technician, who sees it in their own schedule.",
                  "After the visit, the technician makes the invoice from the job.",
                  "The system works out the technician's share of labor and parts, and what the company owes back for expenses.",
                  "Admins follow payments, leave requests and staff from one dashboard."],
        "result": ["It was checked with a made-up company. For 32 invoices, commission, refunds and totals were worked out a second time by a separate script, and all 32 matched."],
        "after": ("service-crm-invoice", "Invoice for a washer repair from the made-up company Northside Appliance Repair", "An invoice for a made-up customer."),
        "limits": ["The code and the client's name are private.",
                   "Everything shown here uses a demo company, never real customers."],
    },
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
    "packfocus-bot": {
        "name": "PackFocus-Bot",
        "lead": "A chat assistant that lets a packaging company's customers see their logo on a box before they ask for a quote.",
        "facts": [("Built with", "Node.js"), ("Added with", "One line of HTML"), ("AI", "Gemini, then OpenRouter"), ("License", "MIT")],
        "figure": ("packfocus", "PackFocus-Bot chat window on a demo website, showing a drawn box with the Siddiqia Rice Mills logo", "The assistant on a demo website, with a drawn mockup."),
        "problem": "It is hard to order a custom box from a description. PackFocus-Bot shows the customer a picture first, then passes their details to the sales team.",
        "steps": ["The customer uploads a logo and picks the box type, material, print style and size.",
                  "Gemini makes a realistic picture of the box. Without a Gemini key, the server draws a simple one.",
                  "The customer asks for a quote, and their details are saved and can be emailed to the team.",
                  "For chat, it tries Gemini, then free OpenRouter models, then fixed replies, so there is always an answer."],
        "result": ["The automated tests run on GitHub after every change. The whole path, from logo to quote form, has also been tried in a browser without any AI keys.",
                   "Uploads are turned into new PNG files, which removes scripts hidden in SVG images. Logos and mockups are deleted after 24 hours."],
        "after": ("packfocus-box", "A realistic brown cardboard box printed with the Siddiqia Rice Mills logo", "The same logo on a realistic picture made with Gemini."),
        "limits": ["It is told to stay on packaging topics, but that is an instruction. An unusual message can still get an off-topic answer.",
                   "Prices in the chat are estimates. The team sends the real quote.",
                   "Realistic pictures need a Gemini key."],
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
    "nullpath": {
        "name": "NullPath",
        "lead": "An experimental secure channel in Rust that hides message sizes and sends decoys next to every real message.",
        "facts": [("Built with", "Rust, with a C interface"), ("Envelope size", "1,024 bytes"), ("Status", "Experimental"), ("License", "MIT or Apache-2.0")],
        "figure": (None, "One 6-byte message becomes four envelopes of 1,024 bytes each. One is real and three are decoys.", "One short message, sent as four envelopes. Without the key, they look the same."),
        "problem": "Encryption hides what a message says, but not how long it is. NullPath makes every message the same size.",
        "steps": ["Both sides sign a handshake of one 144-byte message each way, and derive the same root key.",
                  "The message and random padding are sealed into a 1,024-byte envelope with ChaCha20-Poly1305.",
                  "It goes out in a group with decoys. The message key decides which position is the real one.",
                  "Each key is used once and wiped, so a stolen key does not open older messages."],
        "result": ["The tests cover the handshake, late and out-of-order messages, forged and replayed packets, size limits and the C interface. They run on Linux, Windows and macOS on every push, and the C program is checked for memory errors with Valgrind.",
                   "Version 0.2.0 fixed a design fault in 0.1.0: both directions shared one key chain, so two people sending at once reused a key. Each direction now has its own keys."],
        "limits": ["It is an experiment. Use it to learn, not to protect people or data that matter.",
                   "It does not hide when you send, how often, or to whom.",
                   "Sending the envelopes over different routes is up to the app that uses it."],
    },
}

# Blog posts: one page each under /blog/. Newest first. Every fact comes from a real run or the
# project's own code and README. A string is a paragraph, ("h", text) a heading, ("ul", [...]) a list.
TOPICS = ["Cybersecurity", "AI", "Software development"]

ARTICLES = [
    {
        "slug": "rust-security-tools-in-the-browser",
        "title": "Running my Rust security tools in the browser",
        "desc": "How I compiled NullPath and IFF-Sentinel to WebAssembly without changing their code, the three problems on the way, and how I proved the browser versions give the same answers.",
        "date": "2026-12-19",
        "topic": "Software development",
        "tags": ["Rust", "WebAssembly", "Testing"],
        "project": ("IFF-Sentinel", "/projects/iff-sentinel.html"),
        "image": ("try-iff", "IFF-Sentinel running in the browser: the demo server's holes on the left, the results of the 14 checks on the right"),
        "body": [
            "My portfolio runs on GitHub Pages, which can only send files to the browser. Two of my projects are Rust programs: NullPath, an encrypted channel, and IFF-Sentinel, which attacks login servers. I wanted visitors to try both without installing anything, using the real code, not a mock-up.",
            "The rule I set myself: the project code stays unchanged. Only a thin bridge between the browser and the Rust library is new.",
            ("h", "Problem 1: there is no clock"),
            "The first build of NullPath compiled, then stopped the moment a message arrived. The reason was its replay protection, which notes when each message was seen. In the plain WebAssembly target, asking Rust's standard library for the time stops the program.",
            "The fix was to build for WASI instead, a standard set of system calls for WebAssembly. NullPath then needed only six of them: the clock, random bytes, environment variables, writing output and exiting. The page provides each one in a few lines, backed by the browser's own clock and crypto.getRandomValues.",
            ("h", "Problem 2: there is no network"),
            "IFF-Sentinel sends its attacks with reqwest, a Rust HTTP library that needs sockets. A browser page has none, and the attacks should not leave the page anyway: they go to a deliberately weak demo server.",
            "So I wrote a small crate called reqwest with the same calls IFF-Sentinel uses: a client, requests with headers, forms and JSON, and responses. Instead of the network, it hands each request to the page, where a JavaScript copy of IFF-Sentinel's demo server answers it. Cargo's patch feature swaps it in without touching IFF-Sentinel. One detail cost me a build: Cargo ignored my crate until it declared the same feature names as the real reqwest.",
            ("h", "Problem 3: there are no threads"),
            "IFF-Sentinel's rate limit check sends its burst of 20 requests from eight threads. The browser build has none. That check alone is replaced with a version that sends the same requests one after another, then calls IFF-Sentinel's own verdict function. The page says so.",
            ("h", "Proving it still gives the same answers"),
            "A port is only useful if it behaves like the original, so each one has a test that compares the two:",
            ("ul", ["<b>IFF-Sentinel:</b> with every hole open, the browser version gives the same 14 verdicts as the run saved in the repository: 4 passed, 10 failed. With every hole closed, all 14 pass, as in the saved run. Closing any one hole changes exactly one check, its own.",
                    "<b>NullPath:</b> 400 messages each way arrive intact. A replayed message and a changed byte in the real envelope are refused, a changed decoy is ignored, and the real envelope lands in each position about equally often.",
                    "<b>Achivex Search,</b> my search engine, is JavaScript, so its index and SEO audit moved to the browser directly. On eight pages of this site, the browser version and the real server gave the same titles, text, SEO scores and search scores, with no differences at all."]),
            "The two WebAssembly files are about 180 KB for NullPath and 700 KB for IFF-Sentinel.",
            ("h", "Try them"),
            'All three run on this site: <a href="/iff-sentinel/">IFF-Sentinel</a>, <a href="/nullpath/">NullPath</a> and <a href="/achivex/">Achivex Search</a>. The bridges are in this site\'s <a href="https://github.com/muhammadabuzarqureshi/muhammadabuzarqureshi.github.io/tree/main/tools" rel="noopener">tools folder</a>.',
        ],
    },
    {
        "slug": "what-14-login-attacks-taught-me",
        "title": "What 14 login attacks taught me about testing security",
        "desc": "IFF-Sentinel attacks a running login server instead of reading its code. Why I built it that way, the rule that stops false passes, and the 10 mistakes its demo server makes.",
        "date": "2026-12-19",
        "topic": "Cybersecurity",
        "tags": ["OAuth", "API keys", "Sessions", "Rust"],
        "project": ("IFF-Sentinel", "/projects/iff-sentinel.html"),
        "image": ("iff-sentinel", "IFF-Sentinel report viewer: 4 checks passed and 10 failed"),
        "body": [
            "Login code can look right, pass its unit tests, and still let the wrong person in. Most of the mistakes I have seen are not in one line of code. They are in how the pieces work together: a token that is checked but never expires, a logout that only clears the browser.",
            "So IFF-Sentinel does not read code. It asks the running server, the way an attacker would, and reports what gets through.",
            ("h", "The 14 checks"),
            ("ul", ["<b>OAuth login (6):</b> a callback used twice, a code exchanged without its PKCE secret, an unknown return address, a callback address leaking to other sites, an old refresh token used again, and forged ID tokens, including one with no signature at all.",
                    "<b>API keys (4):</b> a read-only key that can write, a key that is easy to guess, error messages that reveal internals, and no limit on bursts of requests.",
                    "<b>Sessions (4):</b> a session planted before login that still works after it, another website changing a logged-in user's data, guessable session IDs, and a logout that does not end the session on the server."]),
            ("h", "The rule that matters most"),
            "A naive security check has a quiet flaw: a server that refuses every request looks perfectly secure. Every attack is refused, so every check passes.",
            "Now a check may only say PASS after it has seen the normal request work. Then the attack must be clearly refused, with a status such as 401 or 403. A 404 or a server error proves nothing, so it becomes ERROR, not PASS. A server that answers everything with an error gets no passes at all.",
            ("h", "A practice target with 10 holes"),
            "To show the checks working, IFF-Sentinel ships a small demo server with 10 marked security holes. With the holes open, 4 checks pass and 10 fail. With them closed, all 14 pass. That pair of runs is repeated on Windows, macOS and Linux after every change, so a check that stops working shows up at once.",
            ("h", "Careful by default"),
            ("ul", ["It refuses targets that are not on your own computer unless you add <code>--allow-remote</code>, because these are real attacks.",
                    "Secrets such as codes and tokens are removed from the saved evidence.",
                    "A local AI model can add a second opinion on each finding, but it never decides whether a check passed, and no code leaves your computer."]),
            "A clean report is not proof that a login is safe. It means these 14 common mistakes were not found.",
            ("h", "Try it"),
            '<a href="/iff-sentinel/">Run the 14 checks in your browser</a> against the demo server, close its holes one by one, and run them again. The code is on <a href="https://github.com/muhammadabuzarqureshi/IFF-Sentinel" rel="noopener">GitHub</a>.',
        ],
    },
    {
        "slug": "hiding-message-size",
        "title": "Why NullPath makes every message 1,024 bytes",
        "desc": "Encryption hides what a message says, not how long it is. How NullPath pads messages, hides the real one among decoys, and the key-reuse flaw I found in my own first version.",
        "date": "2026-12-19",
        "topic": "Cybersecurity",
        "tags": ["Cryptography", "Privacy", "Rust"],
        "project": ("NullPath", "/projects/nullpath.html"),
        "image": ("try-nullpath", "NullPath in the browser: Alice and Bob's messages, and the eavesdropper's view of four identical-looking envelopes"),
        "body": [
            "Encryption hides what a message says. It does not hide how long it is. With ordinary authenticated encryption, \"Hi Bob\" becomes 34 bytes on the wire and a long sentence becomes over a hundred. Someone watching can often guess a lot from sizes and timing alone.",
            "NullPath is my experiment in hiding that. It is written in Rust and uses well-known cryptography libraries, but the way it combines them is my own design, so I treat it as a learning project.",
            ("h", "Three ideas"),
            ("ul", ["<b>One size.</b> Every message is sealed into an envelope of exactly 1,024 bytes, whether it holds 1 byte or 992. The rest is random padding, encrypted with ChaCha20-Poly1305.",
                    "<b>Decoys.</b> Each message leaves as a group of envelopes. One is real, the others are encrypted random data. Without the key, they look the same. The message key decides which position is real, so the receiver knows where to look.",
                    "<b>A new key every time.</b> After a signed handshake, each message gets its own key, derived from the last and then wiped. A stolen key does not open older messages."]),
            ("h", "Two flaws I found in my own design"),
            "Version 0.1.0 had both directions share one chain of keys. That works when people take turns. When Alice and Bob sent at the same moment, both took the next key from the chain: a key was reused and the channel broke.",
            "It had a second, quieter flaw. To open messages that arrive late, NullPath keeps their keys for a while. In 0.1.0 those kept keys were the chain keys themselves, so one of them was enough to work out every later key.",
            "Version 0.2.0 fixes both. Each direction has its own chain, derived from the root key with a different label, and the key that opens a message is derived separately from the chain key, so keeping it reveals nothing about later ones. The tests now include both sides sending at the same time and a long conversation in both directions, out of order.",
            ("h", "What it does not hide"),
            "Being clear about limits is part of the design:",
            ("ul", ["When people talk, how often, and to whom.",
                    "How many messages they send, because each one is a visible group.",
                    "Which routes the envelopes take. Sending each one a different way is the application's job, and someone watching every route can still group them."]),
            "If you need to hide who talks to whom, Tor or a mix network is the right tool.",
            ("h", "Try to beat it"),
            'In the <a href="/nullpath/">browser demo</a>, NullPath\'s real Rust code runs on the page. You play the eavesdropper: guess which envelope is real, change a byte, or replay a message, and see what the receiver does. The code is on <a href="https://github.com/muhammadabuzarqureshi/NullPath" rel="noopener">GitHub</a>.',
        ],
    },
    {
        "slug": "where-i-let-ai-decide",
        "title": "Where I let AI decide, and where I don't",
        "desc": "In Rosta, IFF-Sentinel and Jarvis, AI does real work but never has the final word. The rule I use to decide what AI may do, with examples from payroll and security.",
        "date": "2026-12-19",
        "topic": "AI",
        "tags": ["AI", "HR", "Security", "Local models"],
        "project": ("Rosta", "/projects/rosta.html"),
        "image": ("rosta-payroll", "Rosta payroll page listing three findings before the month is approved"),
        "body": [
            "I use AI in most of what I build. I also keep it away from some decisions on purpose. My rule is simple: AI may suggest, explain and draft. When a wrong answer costs someone money, a job or their security, fixed rules check the facts and a person decides.",
            ("h", "Hiring: AI asks, rules check"),
            "Rosta, my HR system for Hungarian companies, interviews candidates by voice with an AI that asks about their own CV. That is a good use: the questions can be flexible, and a weak question costs little.",
            "But whether a career history is possible is checked by fixed rules, not AI. On one made-up CV, a full-time degree, a full-time job and a second full-time job overlapped for 22 months: 115 hours a week. A model might explain that away. A rule simply adds the hours. The HR team gets the report and makes the decision.",
            ("h", "Payroll: flag, don't fix"),
            "In a trial month for a made-up company of 11 people, Rosta pointed out a 42.7% jump in one person's net pay, the 49.5 hours of overtime behind it, and 32 missing hours for someone else. It did not correct anything. A person approves the month.",
            "It also refused to make the bank payment file while one employee's account number was invalid. That is a rule too, not a judgement call.",
            ("h", "Security: AI as a second opinion"),
            "IFF-Sentinel attacks login servers and reports what gets through. A small model running on the same computer, Qwen2.5-Coder 7B in my demo, can explain each finding in plain words. It never decides whether a check passed, and it never replaces the built-in explanation and fix. Nothing leaves the computer.",
            ("h", "Local first"),
            "Jarvis, my personal assistant, sends messages only to models on your own computer by default. A small model sorts each question into code, problem or chat, and the best installed model answers it. Small models make mistakes, so the important answers still need checking.",
            ("h", "The pattern"),
            ("ul", ["Let AI do the parts where a mistake is cheap and easy to see: questions, drafts, explanations.",
                    "Use fixed rules for facts that can be counted: hours, totals, account numbers.",
                    "Keep a person on the final decision, and show them why the system raised something."]),
            'More about <a href="/projects/rosta.html">Rosta</a>, <a href="/projects/iff-sentinel.html">IFF-Sentinel</a> and <a href="/projects/jarvis.html">Jarvis</a>.',
        ],
    },
    {
        "slug": "packet-tracer-for-aircraft",
        "title": "How I built a Packet Tracer for aircraft networks",
        "desc": "Why I built CyberSim, a browser lab where you attack an aircraft's data network in simulation, and how I made sure its results are measured, not made up.",
        "date": "2026-12-19",
        "topic": "Software development",
        "tags": ["Aviation", "Simulation", "JavaScript", "Testing"],
        "project": ("CyberSim", "/projects/cybersim.html"),
        "image": ("cybersim", "CyberSim lesson: an infected tablet makes the captain's display show the wrong altitude"),
        "body": [
            "Students who learn office networks get Cisco Packet Tracer. They can build a network, break it and watch what happens. Students who learn aircraft systems get diagrams. I wanted the Packet Tracer experience for the networks inside an aircraft, so I built CyberSim.",
            "The first version won a prize at my university. I lost its final code with an old laptop, so I rebuilt it from the start. This is what I learned doing that.",
            ("h", "Four ways an aircraft talks"),
            "CyberSim covers four systems, because each one fails in a different way:",
            ("ul", ["<b>ARINC 429</b>: one wire, one sender, many listeners. Each message is a 32-bit word. Nothing checks who sent it.",
                    "<b>AFDX</b>: switched Ethernet for aircraft. Every stream has a fixed path and a fixed share of the network, and every frame travels twice, over two separate networks.",
                    "<b>ACARS</b>: short text messages between the aircraft and the airline, by radio.",
                    "<b>ADS-B</b>: each aircraft broadcasts its position. Anyone can listen, and anyone with a radio can send."]),
            "In CyberSim you draw these networks yourself: sensors, switches, cockpit displays and radios. Then you put an attacker somewhere: inside a cable, on a switch or on a radio channel.",
            ("h", "The rule: no made-up numbers"),
            "A security simulator is only useful if its results can be trusted. So every frame in CyberSim carries a hidden note saying whether it is real. No device in the simulation can read that note. Only the results page can.",
            "Fifty times every simulated second, CyberSim compares what the cockpit screens show with what is true. That gives plain numbers: how many seconds the altitude was wrong without a warning, how much data was lost, how many false messages arrived, and how long a ghost aircraft stayed on the controller's screen.",
            "The simulation moves frames in time order, to the microsecond, and any randomness, like sensor noise, comes from a fixed seed. The same network always gives the same result, so two protections can be compared fairly.",
            ("h", "What the final lab shows"),
            "In the last lesson, five attackers work on one aircraft at the same time. These are the results:",
            ("ul", ["With no protection, the captain's altitude is wrong for 12.0 seconds with no warning, 20% of the data is lost, 3 false messages arrive, and a ghost aircraft stays on the controller's screen for 14.1 seconds.",
                    "Port binding alone, where a switch accepts each stream only on its own port, cuts the wrong-altitude time to 4.8 seconds.",
                    "With every protection on, all of these are zero."]),
            "The lesson I take from it: one protection rarely solves everything. Each one closes a specific door, and you only see which door by measuring.",
            ("h", "Bugs that taught me the most"),
            "The interesting bugs were the ones that made results look better than they were.",
            ("ul", ["My ACARS decoder found the end of a message by looking for a special character. A checksum byte can have the same value, so some messages were cut short. It now uses a fixed position, and a test decodes 20,000 random messages.",
                    "AFDX sends every frame twice. A second copy that arrived very late was counted as a new value, which hid real losses. Now each real value counts once.",
                    "A display chose its main sensor by whichever spoke first. Results then depended on timing luck. Now the order is fixed."]),
            "None of these would show up in a demo. They showed up because the tests compare against known answers: published ADS-B messages decode to their published values, every lesson is played to the end, and 100 runs on quiet networks must raise no false alarm.",
            ("h", "Try it"),
            'CyberSim runs in your browser and is free. <a href="/cybersim/">Open CyberSim</a>, or read the <a href="https://github.com/muhammadabuzarqureshi/aviation-cybersim" rel="noopener">code on GitHub</a>. It is for learning only: it never transmits anything, and it is not a certified model of a real aircraft.',
        ],
    },
]
