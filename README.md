# BigQuery Release Notes Hub 🚀

A modern, glassmorphic web application built with Python Flask and vanilla HTML/CSS/JS that fetches, parses, and displays the latest Google Cloud BigQuery release notes. It allows you to select any specific update and quickly share or draft a post about it to X (Twitter).

![BigQuery Release Hub Banner](https://img.shields.io/badge/BigQuery-Release%20Tracker-2563eb?style=for-the-badge&logo=google-cloud&logoColor=white)
![Stack](https://img.shields.io/badge/Flask-Vanilla%20JS%20%26%20CSS-080c14?style=for-the-badge)

---

## Features

- **Automated RSS/Atom Feed Parsing**: Fetches the official Google Cloud BigQuery feed and parses the daily aggregated release notes into separate, individual updates (Features, Issues, Changes, Deprecations) using `BeautifulSoup`.
- **Live Search & Filter Badges**: Instantly search updates by keywords or filter them by categories (Feature, Issue, Changed, Deprecated) using the interactive sidebar.
- **Glassmorphic Obsidian Dark Theme**: Sleek dashboard aesthetics built with clean typography, responsive layouts, glowing border hovers, and type-specific indicators.
- **Interactive X/Twitter Composer**:
  - Automatically loads the full update text into a Twitter draft composer.
  - **Smart Character Counter**: Emulates X's exact URL-counting rule (where any web link counts as exactly 23 characters).
  - **Dynamic Progress Ring**: Displays the character status visually in a ring that turns red when the text exceeds 280 characters.
  - **Quick Tags**: Click-to-add popular hashtags like `#BigQuery`, `#GCP`, `#GoogleCloud`.
  - **One-Click Publishing**: Securely drafts and opens the post on X using standard Twitter Web Intents.
  - **Clipboard Copy**: Easily copies draft text with interactive UI feedback.

---

## File Structure

```text
bq-releases-notes/
├── app.py                # Flask web server & feed parsing logic
├── requirements.txt      # Python dependencies
├── .gitignore            # Git exclusion rules
├── templates/
│   └── index.html        # Main dashboard structure (HTML5)
└── static/
    ├── style.css         # Modern glassmorphism styling
    └── main.js           # Filtering, local search, & composer logic
```

---

## Getting Started

### Prerequisites

- Python 3.10 or higher
- Git

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/VaibhavR2009/antigravity-event-talks-app.git
   cd bq-releases-notes
   ```

2. **Create and activate a virtual environment**:
   * **Windows**:
     ```bash
     python -m venv venv
     .\venv\Scripts\activate
     ```
   * **macOS/Linux**:
     ```bash
     python3 -m venv venv
     source venv/bin/activate
     ```

3. **Install the dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Run the Flask application**:
   ```bash
   python app.py
   ```

5. **Open in browser**:
   Navigate to [http://127.0.0.1:5000/](http://127.0.0.1:5000/) to see the dashboard.

---

## Technologies Used

- **Backend**: Python 3, Flask, `feedparser` (RSS/Atom parsing), `beautifulsoup4` (HTML segmentation & cleaning).
- **Frontend**: Vanilla HTML5, CSS3 Grid/Flexbox (with Backdrop Filter blur), Vanilla JavaScript (ES6+).
- **Assets**: Font Awesome icons, Google Fonts (Outfit, JetBrains Mono).
