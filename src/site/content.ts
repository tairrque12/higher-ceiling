/** Everything the site says, in one place. Source: the founder's website draft, 23 Dec 2026. */
export const EMAIL = "info@higherceiling.org";

export const site = {
  hero: {
    h1: "What you see changes what you think is possible.",
    wide: ["What you see changes", "what you think is possible."],
    narrow: ["What you see", "changes what", "you think", "is possible."],
    lede: "Higher Ceiling helps students in grades 10\u2060–\u206012 find a path, build a skill, and take a real first step after high school. Then we stay with them for the first year.",
    apply: "Apply as a student",
    partner: "Partner with us",
    how: "See how it works",
    facts: "Free for students. First cohort forming in Chambers County, Alabama.",
  },
  ceiling: {
    title: "What Higher Ceiling means",
    definition: "A ceiling is the highest future a student believes is open to them.",
    detail: "Most students didn’t choose theirs. It was set by what they’ve seen, who they know, and what their family could afford.",
    panels: [
      { quote: "“I’ve never seen that.”", answer: "Exposure", how: "Visit workplaces, meet the people who do the job, and try the work yourself." },
      { quote: "“I can’t do that.”", answer: "Skill", how: "Train for a certification that local employers hire for." },
      { quote: "“I don’t know anybody.”", answer: "Connections and mentors", how: "Meet employers, and a mentor who knows your goals." },
      { quote: "“I can’t afford it.”", answer: "Tools and funding", how: "Earn a laptop, exam fees, work clothes, or a launch grant. Planned as funding comes in." },
      { quote: "“I tried and it fell apart.”", answer: "Someone who stays", how: "The same mentor checks in for 12 months after graduation." },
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
  paths: {
    title: "Now look what’s out there.",
    lead: "Five kinds of next step. None ranks above another. We help you see them up close, compare them, and get into the one that fits.",
    items: [
      { id: "college", name: "College", body: "Compare schools and majors by cost, pay, and time to finish. Then get help applying and paying for it." },
      { id: "trade", name: "A trade", body: "Try the work, train for a certification, and get matched with a program or apprenticeship." },
      { id: "job", name: "A job", body: "Leave school with a resume, real experience, and practice interviewing for the job you want." },
      { id: "military", name: "The military", body: "Weigh it like any other option: the job, the pay, the commitment, and what comes after." },
      { id: "business", name: "A business", body: "Test an idea with a finished project, and learn how to handle the money behind it." },
    ],
  },
  facts: {
    title: "The short version",
    items: [
      { name: "Who it’s for", body: "Students in 10th, 11th, and 12th grade. You don’t need top grades or a plan." },
      { name: "What it costs", body: "Nothing. It’s free for students." },
      { name: "What it takes", body: "Two sessions a month, alongside your regular school day." },
      { name: "How long we stay", body: "Through high school and 12 months after you graduate." },
      { name: "Where", body: "Chambers County, Alabama, with some sessions online." },
    ],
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
    title: "How it works",
    line: "Each year has one job.",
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
  founder: {
    title: "Students deserve more than a guess.",
    body: [
      "I believe students are capable of more than they’ve been shown. Higher Ceiling exists to give them real experiences, honest answers, and a mentor who’s been where they want to go.",
      "I know firsthand what it’s like to decide what comes after high school without having seen what’s possible. I’m building this for the students who are in that spot now.",
    ],
    name: "Tairrque Baker",
    role: "Founder, Higher Ceiling",
  },
  involved: {
    title: "Which one are you?",
    lead: "Pick your place. Each one opens a short form, and we’ll contact you from there.",
    items: [
      { role: "student", who: "Students", line: "Take a first step.", body: "Apply for the program. It’s free, and “I don’t know yet” is a fine answer.", action: "Apply as a student" },
      { role: "family", who: "Parents and guardians", line: "Ask us anything.", body: "Find out what the program involves. You approve every trip and work placement.", action: "Ask about your student" },
      { role: "host", who: "Employers", line: "Open a door.", body: "Host a visit, offer a student work experience, or interview our graduates. We prepare the students and stay in touch with you throughout.", action: "Partner as an employer" },
      { role: "mentor", who: "Mentors", line: "Be the person who stays.", body: "Guide a student through the program and their first year out. All mentors complete a background check and training.", action: "Become a mentor" },
      { role: "school", who: "Schools and coaches", line: "Send us a student.", body: "Tell us about someone with potential who hasn’t found a direction yet. They don’t need to be a top student.", action: "Connect your school" },
      { role: "supporter", who: "Donors", line: "Fund a next step.", body: "Your gift helps pay for exam fees, laptops, work clothes, transportation, and student wages.", action: "Talk to us about giving" },
    ],
  },
  applying: {
    title: "What happens when you apply",
    steps: [
      { name: "Send the short form", body: "Your name, grade, school, how to reach you, and one thing you’re curious about." },
      { name: "We contact you both", body: "You and your parent or guardian hear from us about what comes next." },
      { name: "Your family stays in the loop", body: "A parent or guardian approves every trip and work placement." },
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
