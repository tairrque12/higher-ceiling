/** The landing page's words, approved by Tairrque on 24 Dec 2026. Don't edit without asking. */
export const launch = {
  hero: {
    soon: "Coming soon",
    title: "Who opened the door for you?",
    turn: "Now open one for a student.",
    body: "Higher Ceiling pairs high school students with people who already do the work they want to do.",
    cta: "Become a guide",
    door: ["Become a", "founding", "guide"],
  },
  mission: {
    title: "Students can’t walk through a door they’ve never seen.",
    body: "So we pair students in under-resourced communities with someone already in the room. Together, they see the work up close, build the skills, and walk in.",
    turn: "Guides make that happen.",
  },
  guides: {
    title: ["Guides open the door.", "Students find a", "higher ceiling."],
    body: "Guides help students",
    lines: ["set goals they never thought to set,", "stay motivated when it gets hard,", "and believe they belong in the room."],
  },
  who: {
    title: ["We’re looking for founding guides who are", "great at what they do", "and remember what it took."],
    body: "No degree required. If you’re serious about mentoring, we’ll pair you with a student who’s interested in work like yours. Show them what you do, share what you’ve learned, and help them see themselves doing it.",
    turn: "Help raise the ceiling for the next generation.",
  },
  founder: {
    title: "Potential deserves more than a guess.",
    body: [
      "In the small town where I grew up, you became what you could see. Then I started seeing more. Every new opportunity showed me the same thing: my potential was limitless. I just hadn’t been exposed to enough to know it.",
      "I’m building Higher Ceiling so the next generation finds that out sooner. Now I’m looking for our founding guides to help them find their door.",
    ],
    name: "Tairrque Baker",
    role: "Founder",
  },
  sign: { title: "Become a guide.", name: "Name", email: "Email", work: "Job title", offer: "What could you help a student see, learn, or do?", submit: "Sign the door", note: "Signing is an expression of interest.", next: "It isn’t a commitment. We’ll email program details soon, then schedule a conversation.", safety: "Questions about student safety?" },
  signed: {
    line: ["They were never", "the limit.", "The room was."],
    body: "Program details for our founding guides are coming soon. We’ll email them to you, then schedule a conversation.",
    ask: "Who else belongs on this door?",
    share: "Send them this.",
  },
} as const;

/** Working text the approved copy doesn't cover: form errors, status, and link sharing. */
export const working = {
  sending: "Signing…",
  skip: "Skip the animation",
  skipToSign: "Skip to sign the door",
  saving: "Sending…",
  byHand: "Sign by hand",
  typed: "Use typed name",
  clear: "Clear",
  draw: "Now sign on the door.",
  getPoster: "Get your poster",
  nameError: "Enter your first and last name.",
  emailError: "Enter your email address.",
  workError: "Enter your job title.",
  offerHint: "One sentence is plenty.",
  offerError: "Share one thing. A sentence is plenty.",
  copied: "Link copied",
  emailed: (email: string) => `A confirmation email is on its way to ${email}.`,
  notEmailed: "Your name is saved, but the confirmation email didn’t send. You don’t need to sign again.",
} as const;

/** New wording, not yet part of the approved copy. */
export const posterWords = {
  line: "MY NAME’S ON THE DOOR.",
  ask: "Who opened the door for you?",
  thanks: (who: string) => `${who} opened the door for me.`,
  openerHint: "Add their name to your poster.",
  title: "Your poster",
  body: "Save it now. When you join as a guide, post it and ask who opened the door for them.",
  save: "Download my poster",
  share: "Share it",
  privacy: "Your poster is made on your device. We never see your handwriting or this name.",
  failed: "Your browser couldn’t make the poster. Your name is still saved.",
  again: "Try again",
} as const;
/** For everyone who isn't a guide. New wording, not yet part of the approved copy. */
export const others = {
  link: ["Not a guide?", "Tell us who you are."],
  title: "Tell us who you are.",
  roles: [
    { id: "student", label: "I’m a student", organization: "" },
    { id: "family", label: "I’m a parent or guardian", organization: "" },
    { id: "school", label: "I work at a school", organization: "School (optional)" },
    { id: "host", label: "I’m an employer", organization: "Company (optional)" },
    { id: "supporter", label: "I want to help another way", organization: "" },
  ],
  studentNote: "Ask a parent or guardian before you send this.",
  name: "Your name",
  email: "Your email",
  adult: "Parent, guardian, or school contact",
  contact: "Their phone number or email",
  adultError: "Enter the name of an adult we can contact.",
  contactError: "Enter their phone number or email.",
  send: "Send",
  close: "Close",
  thanks: (first: string) => `Thank you, ${first}.`,
  notEmailed: "Your details are saved, but the confirmation email didn’t send. You don’t need to send them again.",
} as const;
export const more = {
  title: "Help us match you",
  body: "All optional. Your answers help us find the right student for you.",
  location: "City and state",
  phone: "Phone",
  website: "A link to your work",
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
