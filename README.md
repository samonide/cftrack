# CFtrack 🎯

A modern web application for tracking your competitive programming progress through **Dr. Mostafa Saad Ibrahim's Codeforces Junior Training Sheet**. Features real-time progress tracking via the Codeforces API with a clean, responsive interface.

![Problems](https://img.shields.io/badge/Problems-657-brightgreen) ![License](https://img.shields.io/badge/License-MIT-blue)

## 🚀 Quick Start

```bash
python3 -m http.server 8000
# Open http://localhost:8000/index.html
```

Enter your Codeforces handle → Load Profile → Start solving! 🎉

## ✨ Key Features

- **Real-time Progress Tracking** - Auto-sync with Codeforces API
- **657 Curated Problems** - Beginner to Expert (Sheets A-D3)
- **Smart Filtering** - By status, name search, and category tags
- **Analytics Dashboard** - Visualize progress and statistics
- **Theme Support** - Light/dark mode toggle
- **Responsive Design** - Works seamlessly on all devices
- **Zero Setup** - No login, data stored in browser localStorage

## 📚 Problem Sheets

| Sheet | Difficulty | Problems | Focus |
|-------|-----------|----------|-------|
| **A** | Beginner | 186 | Implementation & basics |
| **B** | Easy | 142 | Data structures fundamentals |
| **C1** | Medium | 100 | Algorithm techniques |
| **C2** | Medium+ | 98 | Advanced problem-solving |
| **D1** | Hard | 47 | Complex algorithms |
| **D2** | Hard+ | 36 | Expert techniques |
| **D3** | Expert | 48 | Advanced competitive programming |

## 📁 Project Structure

```
CFtrack/
├── index.html              # Main tracker page
├── analytics.html          # Progress analytics & charts
├── about.html              # About page
├── app.js                  # Core logic & CF API integration
├── analytics.js            # Analytics & visualization
├── theme.js                # Theme management
├── style.css               # Styling
└── problems_database.json  # 657 problems database
```

## 🔧 Technology Stack

- **Vanilla JavaScript** - No frameworks, pure performance
- **HTML5 & CSS3** - Modern web standards
- **Codeforces API** - Real-time data fetching
- **LocalStorage** - Persistent user preferences

## 🎯 How It Works

1. **Fetch** user submissions from Codeforces API
2. **Match** solved problems with training sheet database
3. **Display** real-time progress with instant client-side filtering
4. **Persist** data locally for offline viewing

## 🙏 Credits

**Problem Sheet**: [Dr. Mostafa Saad Ibrahim](https://www.youtube.com/@ArabicCompetitiveProgramming) - Creator of the renowned Junior Training Sheet V7.0, a comprehensive competitive programming curriculum that has helped thousands of programmers advance from beginner to expert level.

**Platform**: [Codeforces](https://codeforces.com/) - The world's leading competitive programming platform

## 🔐 Privacy

- No server-side data storage
- No tracking or analytics
- All data stays in your browser
- Direct API calls to Codeforces

## 📝 License

Open source under MIT License - free for educational and personal use.

---

**Made with ❤️ for the competitive programming community**
