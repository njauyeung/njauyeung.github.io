// Add a project: copy one block, drop its cover image in /covers, and push.
// New projects fill the grid left to right, three per row.
// Keep each description to 15 words or fewer. "link", "youtube" and "tag" are optional.
// "youtube" is the video id (the part after youtu.be/); the card plays it in a popup.
window.PROJECTS = [
  {
    name: "Market Research",
    description: "Daily market dashboard, commentary and screener research, refreshed automatically every weekday.",
    cover: "covers/market-research.jpg?v=2",
    link: "https://njauyeung.github.io/market-research/"
  },
  {
    name: "Sobolev",
    description: "Won 3rd place at Terminal X26 Hackathon. Voice AI prediction market tool.",
    cover: "covers/sobolev.jpg",
    youtube: "w0KGDXar9Bo",
    tag: "3rd place"
  },
  {
    name: "Somnia Magna",
    description: "A photo map of curated experiences and travels.",
    cover: "covers/somnia-magna.jpg",
    link: "https://somniamagna.ca"
  },
  {
    name: "Sports Analysis",
    description: "Monte Carlo NBA and NCAAB simulations with Kelly sizing.",
    cover: "covers/sports-analysis.jpg?v=3",
    link: "https://nba-bet.streamlit.app"
  },
  {
    name: "MRKR",
    description: "Voice-first podcast notes: pause, clip and timestamp ideas.",
    cover: "covers/mrkr.jpg?v=2",
    link: "https://njauyeung.github.io/x26-hackathon/"
  },
  {
    name: "Bookshelf",
    description: "Some of the things I'm reading, and some of the things I've read.",
    cover: "covers/virtual-bookshelf.jpg?v=5",
    link: "https://njauyeung.github.io/virtual-bookshelf/"
  },
  {
    name: "UI/UX Library",
    description: "A curated library (with credit) of UI components, charts and fonts I've found.",
    cover: "covers/ui-ux-library.jpg?v=2",
    link: "https://njauyeung.github.io/ui-ux-library/"
  },
  {
    name: "Transitions",
    description: "Eight high-craft micro-interactions, rebuilt live: toggles, menus, loaders and more.",
    cover: "covers/transitions.jpg",
    link: "https://njauyeung.github.io/ui-ux-library/transitions/"
  }
];

// Socials shown beside your name. Leave a url empty ("") to hide that link.
window.SOCIALS = {
  linkedin: "https://www.linkedin.com/in/njauyeung",
  x: "",
  email: "njauyeung@gmail.com",
  calendly: "https://calendly.com/njauyeung/new-meeting-2"
};
