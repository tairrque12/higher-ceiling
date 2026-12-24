/** The landing page's words, exactly as Tairrque approved them on 24 Dec 2026. Don't edit without asking. */
export const launch = {
  hero: {
    soon: "Coming soon",
    title: "Who opened the door for you?",
    turn: "Now open one for a student.",
    body: "Students can’t aim for work they’ve never seen. Higher Ceiling is bringing together people who are exceptional at what they do to show high school students what’s possible, and how to get there.",
    cta: "Become a guide",
  },
  mission: {
    title: "Our mission",
    body: "Higher Ceiling exists so that no student’s future is limited by what they’ve been exposed to. We pair high school students in under-resourced communities with people who’ve walked the path they want to take. Together, they choose a direction, build the skills, and take the first step.",
    turn: "Guides make that happen.",
  },
  guides: {
    title: "Guides are mentors who raise the ceiling.",
    body: "They help students set goals they never thought to set, stay motivated when it gets hard, and believe in their limitless potential.",
  },
  who: {
    title: "Who we’re looking for",
    body: [
      "We’re looking for people who are great at what they do and remember what it took to get there. You’ll be paired with one high school student who wants to follow a path like yours, and you’ll show them the work, share what you’ve learned, and help them take their first real step.",
      "It matters because one person who’s done it can change what a student believes is possible. And when that student makes it, they become the proof for the next one.",
    ],
  },
  sign: { title: "Open the door.", name: "Name", email: "Email", work: "What do you do?", submit: "Sign the door", note: "Signing means you’re interested. We’ll talk before you commit." },
  signed: {
    title: (first: string) => `Your name’s on the door, ${first}.`,
    body: "We’ll be in touch as our first group of guides comes together.",
    ask: "Who else belongs on this door?",
    share: "Send them this.",
  },
} as const;

/** Working text the approved copy doesn't cover: form errors, status, and link sharing. */
export const working = {
  sending: "Signing…",
  saving: "Sending…",
  byHand: "Sign by hand",
  typed: "Use typed name",
  clear: "Clear",
  draw: "Now sign on the door.",
  getPoster: "Get your poster",
  nameError: "Enter your first and last name.",
  emailError: "Enter your email address.",
  workError: "Tell us what you do.",
  copied: "Link copied",
  emailed: (email: string) => `A confirmation email is on its way to ${email}.`,
  notEmailed: "Your name is saved, but the confirmation email didn’t send. You don’t need to sign again.",
} as const;

/** New wording, not yet part of the approved copy. */
export const posterWords = {
  line: "MY NAME’S ON THE DOOR.",
  ask: "Who opened the door for you?",
  title: "Your poster",
  body: "Save it now. When you join as a guide, post it and ask who opened the door for them.",
  save: "Download my poster",
  share: "Share it",
  privacy: "Your poster is made on your device. We never see your handwriting.",
  failed: "Your browser couldn’t make the poster. Your name is still saved.",
} as const;
export const more = {
  title: "Help us match you",
  body: "All optional. Your answers help us find the right student for you.",
  location: "City and state",
  phone: "Phone",
  website: "A link to your work",
  offer: "What could you show a student?",
  send: "Send my answers",
  done: "Thank you. We’ve added this to your signup.",
  empty: "Answer at least one question, or leave this for later.",
  websiteError: "Enter a link like example.com.",
  failed: "We couldn’t save your answers. Please try again. Your signup is still saved.",
} as const;

export const EMAIL = "info@higherceiling.org";

export function splitName(name: string): { first: string; last: string } {
  const [first = "", ...rest] = name.trim().split(/\s+/);
  return { first, last: rest.join(" ") };
}
