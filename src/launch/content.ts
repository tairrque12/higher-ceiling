/** Every word on the landing page. The program hasn't started, so plans are written as plans. */
export const launch = {
  hero: {
    title: "Help a student see how far they can go.",
    lede: "Higher Ceiling is a new program for high school students in Chambers County, Alabama. They’ll try real careers, build a skill, and have a mentor through their first year after graduation.",
    ask: "We’re looking for the people who will build it with us.",
    cta: "Add my name",
    more: "See the program",
    note: "It takes about a minute, and it isn’t a commitment.",
  },
  why: {
    title: "A ceiling is the highest future a student believes is open to them.",
    body: "Most students didn’t choose theirs. It was set by what they’ve seen, who they know, and what their family could afford.",
    turn: "The ceiling is low. The student isn’t.",
  },
  programTitle: "The program, year by year",
  stages: [
    { mark: "10th grade", when: "10th grade", word: "Explore", body: "Students will visit workplaces, meet the people who do the job, and try the work themselves.", you: "Guides show them what the work is really like." },
    { mark: "11th grade", when: "11th grade", word: "Build", body: "They’ll train for a certification local employers hire for, and get real work experience.", you: "Employers open a door. Supporters help cover the cost." },
    { mark: "12th grade", when: "12th grade", word: "Land", body: "They’ll compare college, trades, jobs, the military, and business, then secure a next step before graduation.", you: "Mentors help them weigh it honestly." },
    { mark: "first year", when: "First year out", word: "Stay", body: "The first year out is when plans fall apart. The same mentor will keep checking in for 12 months.", you: "Someone still picks up the phone." },
  ],
  youLabel: "Where you come in",
  help: {
    title: "Every student needs more than one person in their corner.",
    lead: "Pick the one that sounds like you.",
    roles: [
      { id: "mentor", name: "Mentor", line: "Be the person who stays.", body: "Get to know one student, be honest with them, and stick with them through their first year after graduation. Includes a background check and training.", action: "I’d like to mentor" },
      { id: "guide", name: "Guide", line: "Show them what you know.", body: "Give a talk, lead a hands-on afternoon, or run a practice interview. Share your work without mentoring long term.", action: "I’d like to be a guide" },
      { id: "host", name: "Employer", line: "Open a door.", body: "Host a workplace visit, offer a student work experience, or interview our graduates.", action: "My workplace can help" },
      { id: "supporter", name: "Supporter", line: "Fund a next step.", body: "Help with exam fees, laptops, work clothes, or rides. Or introduce us to someone who can.", action: "I’d like to support" },
    ],
  },
  founder: {
    quote: "I know firsthand what it’s like to decide what comes after high school without having seen what’s possible. I’m building this for the students who are in that spot now.",
    name: "Tairrque Baker",
    role: "Founder, Higher Ceiling",
  },
  sign: {
    title: "Make your mark.",
    lead: "Add your name and we’ll contact you as the first cohort comes together.",
    roleLabel: "I’m interested as a",
    roles: [
      { id: "mentor", label: "Mentor" },
      { id: "guide", label: "Guide" },
      { id: "supporter", label: "Supporter" },
      { id: "host", label: "Employer" },
      { id: "school", label: "School or coach" },
      { id: "family", label: "Parent or student" },
    ],
    familyNote: "Students, please ask a parent or guardian to fill this out with you.",
    first: "First name",
    last: "Last name",
    email: "Email",
    field: "What do you do, or what could you share?",
    optional: "optional",
    submit: "Add my name",
    sending: "Adding your name…",
    privacy: "We’ll only use this to contact you about Higher Ceiling.",
    roleError: "Choose the one that fits best.",
    ghost: "your name",
  },
  done: {
    title: "You’re on the frame",
    next: "What happens next",
    share: "Know someone who should be here too?",
    shareAction: "Share Higher Ceiling",
    copied: "Link copied",
    shareText: "Higher Ceiling is looking for mentors, guides, and supporters to help high school students see how far they can go.",
  },
  questions: {
    title: "Good to know",
    items: [
      { q: "Has the program started?", a: "Not yet. We’re building the first cohort now. Signing up shows us who’s ready to help and how much we can take on." },
      { q: "What am I agreeing to?", a: "Nothing yet. Adding your name tells us you’re interested. We’ll talk with you before we ask for anything." },
      { q: "What’s the difference between a mentor and a guide?", a: "A mentor stays with one student for the long run. A guide shares what they know with a group, once or now and then." },
      { q: "How will you keep students safe?", a: "Mentors will pass a background check, and a parent or guardian will approve every trip and work placement." },
      { q: "Do you push students toward college?", a: "No. We’ll help each student compare college, trades, work, the military, and business, then choose what fits." },
    ],
  },
} as const;

export const EMAIL = "info@higherceiling.org";
export type LaunchRole = (typeof launch.sign.roles)[number]["id"];
export function isLaunchRole(value: string | null): value is LaunchRole {
  return launch.sign.roles.some((role) => role.id === value);
}
