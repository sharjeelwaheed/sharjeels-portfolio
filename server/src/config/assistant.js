const Groq = require('groq-sdk')

/* Shared by the chat and the page agent. If Groq retires the model, set
   GROQ_MODEL in the environment instead of editing code. */
const MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b'

let groq
function getGroq() {
  if (!groq) groq = new Groq({ apiKey: process.env.GROQ_API_KEY, timeout: 18000, maxRetries: 1 })
  return groq
}

const FACTS = `About Sharjeel:
- Full Stack Developer and computer science student at GIFT University, Gujranwala, Pakistan (graduating 2027)
- Passionate about building modern, scalable, and user-friendly web applications
- Based in Gujranwala, Pakistan

Skills & Tech Stack:
- Frontend: React, TypeScript, Tailwind CSS, Framer Motion, GSAP
- Backend: Node.js, Express.js, MongoDB, REST APIs, JWT Auth
- AI/ML: Groq, OpenAI, LLM integration, Voice AI
- Tools: Figma, Vite, Firebase, Supabase, Vercel, Git

Projects:
1. Haqooqi Madadgar: AI-powered legal assistant for Pakistani citizens using Groq LLMs + voice interface
2. EduPlan AI: AI-driven academic planner
3. Caffero Coffee: Full-stack e-commerce coffee shop app
4. Aurio: concept music streaming app, eight screens and a prototype
5. Design portfolio: interfaces, posters, branding

Experience:
- Power Apps Developer Intern at TheInformersTech (Jan 2026 to Present, Remote)
- Student Ambassador at Gift University (2025 to Present)
- Freelance Web Developer (Jan 2023 to Present)

Services offered:
- Full Stack Development (React, Node.js, MongoDB)
- UI/UX Design (Figma, Framer Motion)
- AI Integration (Groq, OpenAI, LLM pipelines)
- Backend & API Engineering
- Performance & Optimization

Contact: Available for freelance projects and collaborations. Visitors can reach out via the contact section on this site.`

module.exports = { getGroq, MODEL, FACTS }
