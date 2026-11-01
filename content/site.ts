/** Edit this file to personalize the portfolio. All sample project names are illustrative. */
export const site = {
  name: "Your Name",
  role: "Independent designer & creative developer",
  email: "hello@example.com",
  location: "Based in Vietnam · Working worldwide",
  intro: "I create thoughtful digital experiences with a soft spot for beautiful details and a strong sense of purpose.",
  about: "I work where visual identity, digital design and development meet. Each project begins with curiosity, takes shape through close collaboration and ends as something considered, useful and unmistakably its own.",
  projects: [
    { number: "01", title: "Maison", type: "Brand identity · Digital", year: "2026", className: "project-maison", description: "An editorial identity for a modern place to stay." },
    { number: "02", title: "Forma", type: "Art direction · Website", year: "2025", className: "project-forma", description: "A quiet digital space for objects made to last." },
    { number: "03", title: "Noir", type: "Strategy · E-commerce", year: "2025", className: "project-noir", description: "A refined storefront shaped around the product." },
    { number: "04", title: "Aster", type: "Portfolio · Development", year: "2024", className: "project-aster", description: "A distinct online home for an independent studio." }
  ],
  services: ["Creative direction", "Visual identity", "Web design", "Development"],
  process: [
    { number: "01", title: "Discover", detail: "Listen closely, define the goal and find the story worth telling." },
    { number: "02", title: "Design", detail: "Explore the visual language and shape each interaction with intent." },
    { number: "03", title: "Deliver", detail: "Build, refine and launch an experience ready for the real world." }
  ],
  questions: [
    { question: "What kind of projects do you take on?", answer: "Brand identities, websites and digital experiences for people and teams who care about the details." },
    { question: "Do you work with clients remotely?", answer: "Yes. Collaboration can happen from anywhere, with a clear process and regular conversations along the way." },
    { question: "How can we start a project?", answer: "Send a short note with your idea, timeline and goals. I will reply with the next steps." }
  ]
} as const;
