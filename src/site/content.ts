/** Everything the site says, in one place. Source: the founder's website draft, 23 Dec 2026. */
export const EMAIL = "info@higherceiling.org";

export const site = {
  hero: {
    h1: "What you see changes what you think is possible.",
    wide: ["What you see changes", "what you think is possible."],
    narrow: ["What you see", "changes what", "you think", "is possible."],
    lede: "Higher Ceiling helps students in grades 10–12 find a path, build a skill, and take a real first step after high school. Then we stay with them for the first year.",
    apply: "Apply as a student",
    partner: "Partner with us",
  },
  ceiling: {
    title: "What Higher Ceiling means",
    definition: "A ceiling is the highest future a student believes is open to them.",
    detail: "Most students didn’t choose theirs. It was set by what they’ve seen, who they know, and what their family could afford.",
    panels: [
      { quote: "“I’ve never seen that.”", answer: "Exposure" },
      { quote: "“I can’t do that.”", answer: "Skill" },
      { quote: "“I don’t know anybody.”", answer: "Connections and mentors" },
      { quote: "“I can’t afford it.”", answer: "Tools and funding" },
      { quote: "“I tried and it fell apart.”", answer: "Someone who stays" },
    ],
    payoff: "The ceiling is low. The student isn’t.",
    payoffWide: ["The ceiling is low.", "The student isn’t."],
    payoffNarrow: ["The ceiling", "is low.", "The student", "isn’t."],
    job: "Our job is to move what’s in the way.",
  },
  belief: {
    title: "No student’s future should be limited by what they’ve been exposed to.",
    wide: ["No student’s future", "should be limited by what", "they’ve been exposed to."],
    narrow: ["No student’s", "future should", "be limited by", "what they’ve been", "exposed to."],
    body: "Higher doesn’t mean more status. It means more real choices, whether a student picks college, a trade, a job, the military, or a business.",
  },
  mission: {
    title: "Our mission",
    body: "Higher Ceiling prepares high school students in under-resourced communities for life after graduation. Through career exposure, skills training, and committed mentorship, we help every student choose a path, take the first step, and stay on it.",
  },
  why: {
    title: "Why we exist",
    body: [
      "Students are asked to choose a future they may never have seen. College costs real money, work is changing fast, and the best options are easy to miss when nobody around you has taken them.",
      "Seeing a career is a start. Students also need a chance to try it, a skill to bring, help getting in, and someone to call when it gets hard.",
    ],
  },
  program: {
    title: "Each year has one job.",
    body: "Students join a cohort and move through it together, alongside their regular school day.",
    stages: [
      {
        id: "explore", word: "EXPLORE", when: "10th grade", wdth: 138,
        promise: "Find out what’s out there and what you’re good at.",
        points: [
          "Visit workplaces, meet the people who do the job, and try the work yourself",
          "Learn how today’s grades, classes, and choices affect your options later",
          "Start using AI to research careers and solve problems",
        ],
        finish: "You finish with three career fields worth a closer look.",
      },
      {
        id: "build", word: "BUILD", when: "11th grade", wdth: 112,
        promise: "Get good at something people will pay for.",
        points: [
          "Train for a certification local employers hire for, with the exam fee covered when you’re ready",
          "Get work experience with a local employer",
          "Build a resume and a finished project using AI in your field",
        ],
        finish: "You finish with a skill, a resume, and real experience.",
      },
      {
        id: "land", word: "LAND", when: "12th grade", wdth: 84,
        promise: "Choose your path and secure your spot.",
        points: [
          "Compare colleges, majors, trades, and jobs by cost, pay, and time to finish",
          "Get help with applications, financial aid, and interviews",
          "Get matched with schools, programs, and employers",
        ],
        finish: "You finish with a secured next step before graduation.",
      },
      {
        id: "stay", word: "STAY", when: "First year out", wdth: 54,
        promise: "We don’t disappear after graduation.",
        points: [
          "Regular check-ins with the same mentor for 12 months",
          "Help with the things that make people quit, such as transportation, paperwork, money, or a bad fit",
          "Help changing direction if the first path isn’t right",
        ],
        finish: "You finish your first year still moving forward.",
      },
    ],
    alwaysTitle: "In every year",
    always: [
      { name: "Mentorship", body: "A consistent adult who knows your goals and gives you honest feedback" },
      { name: "AI skills", body: "Used in every stage, from career research to interview practice" },
      { name: "Life skills", body: "Money, health, communication, and handling pressure" },
    ],
  },
  promise: {
    title: "Every student who completes the program graduates with four things.",
    items: [
      { name: "A plan", body: "that fits their strengths, their goals, and their budget" },
      { name: "A skill", body: "they can show an employer or a school" },
      { name: "A place to go", body: "a college, trade program, apprenticeship, job, military path, or business" },
      { name: "A person", body: "who checks in for 12 months after graduation" },
    ],
  },
  tools: {
    title: "Tools students earn",
    body: "Cost shouldn’t stop a student who is doing the work. Support arrives when it’s needed for the next step.",
    status: "Planned for our first cohort as funding comes in.",
    rows: [
      { name: "Laptop", when: "Starts skills training with good attendance" },
      { name: "Certification exam voucher", when: "Passes the practice exam" },
      { name: "Professional clothing", when: "Has a first interview or work placement coming up" },
      { name: "Launch grant for tools, fees, or travel", when: "Has a secured next step after graduation" },
    ],
  },
  ask: {
    title: "You don’t need top grades or a plan. You need to show up.",
    items: [
      "Attend two sessions a month, with at least 80% attendance",
      "Finish one project each semester",
      "Be honest with your mentor, especially when things aren’t going well",
    ],
  },
  involved: {
    title: "Get involved",
    items: [
      { role: "host", who: "Employers", line: "Open a door.", body: "Host a visit, offer a student work experience, or interview our graduates. We prepare the students and stay in touch with you throughout.", action: "Partner as an employer" },
      { role: "mentor", who: "Mentors", line: "Be the person who stays.", body: "Guide a student through the program and their first year out. All mentors complete a background check and training.", action: "Become a mentor" },
      { role: "school", who: "Schools and coaches", line: "Send us a student.", body: "Tell us about someone with potential who hasn’t found a direction yet. They don’t need to be a top student.", action: "Connect your school" },
      { role: "supporter", who: "Donors", line: "Fund a next step.", body: "Your gift helps pay for exam fees, laptops, work clothes, transportation, and student wages.", action: "Talk to us about giving" },
    ],
  },
  questions: {
    title: "Questions families ask",
    items: [
      { q: "Do you push students toward college?", a: "No. We help each student compare college, trades, work, the military, and business, then choose what fits." },
      { q: "What if my child has no idea what they want?", a: "That’s who this is for. The first stage is about trying things and ruling things out." },
      { q: "Does it replace school?", a: "No. It runs alongside high school, and staying on track to graduate is part of the plan." },
      { q: "Do you guarantee a job or admission?", a: "No. We guarantee preparation, introductions, and support. Employers and schools make the final decision." },
      { q: "How do you keep students safe?", a: "Mentors pass a background check, and a parent or guardian approves every trip and work placement." },
    ],
  },
  start: {
    title: "Your next step starts here.",
    wide: ["Your next step", "starts here."],
    narrow: ["Your next", "step starts", "here."],
    body: "We’re building our first cohort in Chambers County, Alabama. It’s free for students. Apply and we’ll contact you and your parent or guardian about what comes next.",
  },
} as const;

export type Stage = (typeof site.program.stages)[number];
