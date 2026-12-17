"""All the words on the site. Edit here, then run: python tools/build.py"""

SITE = "https://muhammadabuzarqureshi.github.io"
NAME = "Muhammad Abu Zar Qureshi"
LI = "https://www.linkedin.com/in/muhammad-abu-zar-qureshi"
GH = "https://github.com/muhammadabuzarqureshi"
CERTS_LI = LI + "/details/certifications/"

NAV = [("/", "Home"), ("/projects.html", "Projects"), ("/certificates.html", "Certificates"), ("/experience.html", "Experience"),
       ("/skills.html", "Skills"), ("/about.html", "About"), ("/contact.html", "Contact")]

ROLES = ["Software Developer", "IT Manager", "AI Automation", "Cybersecurity"]

# group, [(icon file in assets/icons or None, label)]
STACK = [
    ("Languages", [("python", "Python"), ("rust", "Rust"), ("javascript", "JavaScript"), ("typescript", "TypeScript"), (None, "SQL"), ("html5", "HTML"), ("css", "CSS")]),
    ("Backend and web", [("fastapi", "FastAPI"), ("nodedotjs", "Node.js"), ("express", "Express"), ("react", "React"), ("vite", "Vite"), ("postgresql", "PostgreSQL"), (None, "SQL Server"), (None, "REST APIs")]),
    ("AI tools", [("ollama", "Ollama"), ("googlegemini", "Gemini"), (None, "OpenRouter"), (None, "Edge-TTS voices"), (None, "Local LLMs"), (None, "Machine learning")]),
    ("IT and platforms", [(None, "Microsoft 365"), (None, "Google Workspace"), (None, "ERP systems"), ("linux", "Linux"), ("docker", "Docker"), ("githubactions", "GitHub Actions"), ("git", "Git")]),
    ("Support and security", [(None, "IT helpdesk"), (None, "Technical support"), (None, "User access"), (None, "Network faults"), (None, "Server management"), (None, "ISO/IEC 27001"), (None, "ISMS"), (None, "IT audit")]),
]

# name, image in assets/img (None = drawn radar), description, stack, repository
PROJECTS = [
    ("IFF-Sentinel", None, "Tests login code by attacking it. It sends 14 hostile requests, such as replayed logins and tampered tokens, to a running app and reports which ones get through. A local AI model then explains each finding, so no code leaves the machine.", "Rust, Python, Qwen2.5-Coder", "IFF-Sentinel"),
    ("NullPath", "nullpath", "An encrypted channel that also hides traffic patterns. Every message is padded to the same size and can travel over several paths, so an observer learns less from packet sizes and timing.", "Rust, C bindings", "NullPath"),
    ("Jarvis", "jarvis", "A personal AI assistant that runs on your own computer. It switches between local models for code, reasoning and chat, and comes with a web interface and installers.", "Python, React, Vite, Ollama", "jarvis-ai-system"),
    ("PackFocus-Bot", "packfocus", "A website chat assistant for custom packaging companies. It stays on packaging topics, falls back to a second AI provider when the first fails, and can read its answers aloud.", "Node.js, Gemini, OpenRouter, Edge-TTS", "PackFocus-Bot"),
    ("Achivex Search", "achivex", "A search engine with its own crawler and index. It ranks pages by term frequency, checks them for SEO problems, and includes an AI agent.", "Node.js, Express, Cheerio, Ollama", "achivex-search-engine"),
]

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
# Months count from Oct 2022 = 1. Use None, None to leave a job off the chart.
JOBS = [
    ("Software Developer", "Kiss Péter Pál E.V., Hungary (remote)", "Jul 2026 to present", 46, 52, True, ["AI work related to Hungarian law, with an international team", "Software architecture and development", "Backend logic and API integration", "System maintenance, optimization and code quality"]),
    ("IT Manager", "Siddiqia Rice Mills (Pvt.) Ltd., Lahore", "Mar 2026 to present", 42, 52, True, ["IT infrastructure, ERP and database administration, and user access", "Microsoft 365 and Google Workspace administration and user support", "Server, network and email troubleshooting", "Technology support for the export and marketing teams", "AI automation for routine work"]),
    ("Head of IT", "IGET Solutions Pvt Ltd, Lahore", "Aug 2025 to Feb 2026", 35, 42, False, ["Led IT operations, infrastructure and cybersecurity practices", "Internal software and its documentation", "Improving technical processes"]),
    ("Research and Development Engineer", "IGET Solutions Pvt Ltd, Lahore", "Apr 2025 to Feb 2026", 31, 42, False, ["Researched AI technologies", "Developed product concepts from feasibility to introduction"]),
    ("Operations Manager", "IGET Solutions Pvt Ltd, Lahore", "Apr 2023 to Feb 2026", 7, 42, False, ["Supervised daily operations", "Put dispatch and fleet management software in place", "Documented processes and supported the team"]),
    ("Construction Manager", "Zunair and Co. Constructions, Lahore", "Mar 2018 to Jul 2018", None, None, False, ["Managed residential project work, finances, inventory and quality checks"]),
]

# subject, school, dates
EDUCATION = [
    ("Avionics Engineering / Avionics Maintenance Technology", "The Superior University", "Oct 2022 to present"),
    ("Chartered Accountancy (Accounts)", "Rise School of Accountancy / ICAP", ""),
]

# title, issuer, date, verification link, image in assets/img/certs, image is a logo, alt text
FEATURED = [
    ("ISO/IEC 27001:2022 Lead Auditor", "Mastermind Assurance", "Dec 2025, valid to Dec 2028", "https://learn.mastermindassurance.com/certificates/vi8i5mjgpv", "iso27001", False, "ISO/IEC 27001:2022 Lead Auditor certificate"),
    ("Google Cybersecurity", "Google, on Coursera", "Aug 2025", "https://www.coursera.org/account/accomplishments/professional-cert/certificate/BU0ZWHFURKJ6", "google", True, "Google logo"),
    ("Certified Ethical Hacking (v12)", "LearnKartS, on Coursera", "Jun 2025", "https://www.coursera.org/verify/specialization/WEV4ZIASSDPL", "learnkarts", False, "Certified Ethical Hacking (v12) specialization certificate"),
    ("Machine Learning with Python", "freeCodeCamp", "Feb 2025", "https://www.freecodecamp.org/certification/fcc133372dd-bf77-4428-8f12-bc583ec22179/machine-learning-with-python-v7", "freecodecamp", True, "freeCodeCamp logo"),
    ("Introduction to Drones", "Alison", "Apr 2025", "https://alison.com/certification/check/382b885de9", "alison", True, "Alison logo"),
]
MORE_CERTS = [
    ("Certified Ethical Hacking (CEH)", "eHunar, Mar 2025", "ehunar"), ("Ethical Hacking Essentials", "EC-Council, Jun 2024", "eccouncil"),
    ("Communication Foundations", "Project Management Institute, Mar 2024", "pmi"), ("Learning Data Science", "LinkedIn, Feb 2024", "linkedin"),
    ("Creating a Business Plan", "NASBA, Jan 2024", "nasba"), ("Introduction to Programming Using Python", "LinkedIn, Dec 2023", "linkedin"),
    ("Google Analytics", "Google, Feb 2023 to Feb 2027", "google"), ("Cyber Security", "The Open University, Feb 2023", "openuniversity"),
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
    (f"Who is {NAME}?", "A software developer and IT manager in Lahore, Pakistan. He works remotely for Kiss Péter Pál E.V. in Hungary and manages IT at Siddiqia Rice Mills."),
    ("How does he work with Hungary?", "Remotely from Lahore, since July 2026. The work covers software architecture, backend logic, API integration and AI related to Hungarian law."),
    ("What is he studying?", "Avionics engineering at The Superior University, since October 2022. He also studied accountancy at Rise School of Accountancy."),
]

# The manual page shown by "man abuzar" on the About page and in the shell.
MAN = [
    ("NAME", "abuzar - software developer and IT manager"),
    ("SYNOPSIS", "abuzar [--remote] [--backend] [--ai] [--security]"),
    ("DESCRIPTION", "I work where software, infrastructure and people meet. For a team in Hungary I write backend logic, connect APIs and work on AI related to Hungarian law. At Siddiqia Rice Mills I look after the ERP, the databases, the network and everyone's accounts. I also work remotely with the USA."),
    ("PROJECTS", "Mostly security tools in Rust and AI assistants, some of which run entirely on local models."),
    ("EDUCATION", "Avionics engineering at The Superior University. Accountancy at Rise School of Accountancy."),
    ("LOCATION", "Lahore, Pakistan"),
    ("NOTES", "Cares about reliable systems, clear communication and changes that are written down."),
]
