# ScholarSync: 12th-Grade Student Dashboard & Analytics Hub

ScholarSync is a premium student dashboard web application built using **Python Flask**, **Vanilla HTML5**, **CSS3 (Custom Glassmorphism)**, and **Vanilla JavaScript**. 

The app features:
1. **Academic Modules Sidebar (Left)**: Interactive study checklist for 12th-grade Science and Computer Science courses (Mathematics, Physics, Chemistry, Computer Science).
2. **BigQuery Live Release Feed (Center Top)**: Dynamically fetches, parses, and structures the Google Cloud BigQuery release notes XML feed (`https://docs.cloud.google.com/feeds/bigquery-release-notes.xml`) into clear categories (Features, Issues, Announcements, Changes, Deprecations) with full search and filter controls.
3. **Practice Quiz Box (Center Bottom)**: Contextual multiple-choice practice quizzes tied to the currently selected active subject on the left panel, featuring instant visual feedback, explanation text, dynamic question routing, timer, and score submission.
4. **Interactive Progress Tracker**: Comprehensive metrics showing overall syllabus completion, quiz accuracy percentage, study streak days, and individual subject progress bars, backed by `localStorage` persistence.
5. **Advanced Scientific Calculator (Right)**: Fully functional advanced calculator with trigonometric functions (`sin`, `cos`, `tan`), logarithmic utilities (`log`, `ln`), square root, exponentiation, constants (`π`, `e`), brackets, and a clickable calculation history.

---

## Technical Stack & Architecture

- **Backend**: Python Flask 3.x
- **Frontend**: Plain HTML5, CSS3, ES6+ Javascript
- **Data Source**: Live Atom XML feed parsed via Python's standard `xml.etree.ElementTree` and regular expressions.
- **Dependencies**: `flask`, `requests` (installed under user-scope)

---

## Directory Structure

```text
C:\Users\ELCOT\OneDrive\Avtigravity\ags-cli-projects\
├── app.py                  # Flask application server & feed parser
├── requirements.txt        # Backend dependencies
├── run.ps1                 # Launch script using user-scope packages
├── templates/
│   └── index.html          # Dashboard HTML structure
└── static/
    ├── css/
    │   └── style.css       # Custom glassmorphic styling & styling variables
    └── js/
        └── app.js          # Main frontend logic, quiz controllers, and calculator engine
```

---

## How to Run the Application

A convenience PowerShell script `run.ps1` is provided in the project folder to install dependencies and run the server.

1. Open a terminal (such as PowerShell) in the project directory.
2. Execute the run script:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\run.ps1
   ```
3. Open your browser and navigate to:
   ```text
   http://127.0.0.1:5000
   ```
