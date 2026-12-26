export type ProsePage = { title: string; intro: string; sections: { heading: string; text?: string[]; list?: string[] }[] };

const DRAFT = "This is a working draft for the pilot. A lawyer will review it before Resonance opens to the public.";

export const PAGES = {
  about: {
    title: "Research should not depend on who you know",
    intro: "Resonance is a place where students, researchers, engineers, companies and institutions find each other and do research together.",
    sections: [
      { heading: "Why it exists", text: ["Good ideas are everywhere. Laboratories, funding and introductions are not. A student may have a sound theory and no way to test it, while someone an hour away runs a lab and is looking for a question.", "We believe research should not be limited by someone's network, institution, money or academic position. A beginner's idea deserves the same chance as an expert's."] },
      { heading: "What makes it different", list: ["People are matched by what each can do for the other, not by titles or publication counts.", "A theory, a simulation, an experiment and a replication are labelled as different things, everywhere they appear.", "A team decides who sees its work, including companies, and can change its mind.", "You never need a degree or a publication to join."] },
      { heading: "The figures", text: ["When a metal plate covered in sand vibrates, the sand gathers where the plate is still and draws a figure. Ernst Chladni showed this in the 1780s. Every frequency makes its own figure.", "On Resonance every research field has its own frequency. When two fields meet, we add their two waves and draw where the sum is still: a figure neither could make alone. On a real plate the two notes would have to be tuned to the same pitch to hold that figure steady, so read it as a picture of collaboration drawn with real mathematics."] },
      { heading: "Where we are", text: ["Resonance is preparing a pilot for about 500 people. We show no invented members, partners or numbers. If a page looks empty, that is because it is."] },
    ],
  },
  how: {
    title: "From a first sketch to real use",
    intro: "What happens at each step, who decides, and what is open today.",
    sections: [
      { heading: "1. Say what you are curious about", text: ["Joining asks three things: what you are curious about, what you can do, and what help you need. It takes about two minutes. Everything else can wait."] },
      { heading: "2. Find who you are missing", text: ["You can look for people by field and skill today. Suggestions with reasons, such as \"she lists PCB design and wants to learn biomedical work\", are being built next."] },
      { heading: "3. Ask, and be asked", text: ["You send a request with a purpose and a short message. Nothing opens until the other person accepts. Nobody is ever added to a project without agreeing."] },
      { heading: "4. Work in private", text: ["An accepted request opens a workspace for the people in it, with a chat only they can read. Files, tasks and shared notes come later."] },
      { heading: "5. Show your evidence honestly", text: ["A project moves through eleven stages, from initial idea to published or completed. Stages that make a claim need matching evidence. A simulation is never shown as an experiment. Resonance never calls a project proven or correct."] },
      { heading: "6. Reach the people who can use it", text: ["If every owner agrees, companies that follow the field can be told when a project reaches a new stage. They see only what the team chose to share."] },
      { heading: "What is open today", list: ["Accounts, profiles and privacy settings.", "Finding people by name, field and skill, and suggestions that say why two people fit.", "Collaboration requests and private workspaces with chat.", "Projects, teams, the eleven stages and links to evidence.", "Workspaces for companies, universities and laboratories: members, roles, invitations and verification.", "Blocking, reporting and appeals."] },
      { heading: "What comes next", list: ["Sharing files and papers, and adding publications to a profile.", "Notifications by email, and telling teams about related work.", "Communities, the feed, opportunities and the industry flow."] },
    ],
  },
  security: {
    title: "Security and trust",
    intro: "What we do to protect your account and your work, and what we do not claim.",
    sections: [
      { heading: "Your account", list: ["Passwords are handled by Firebase Authentication. We never see or store them.", "You can sign out of every device at once from Settings.", "Resonance staff need an authenticator app as well as a password, and a fresh code for any action that changes someone's access."] },
      { heading: "Your information", list: ["Every request is checked on our server. Hiding a button is never the only protection.", "You choose who sees each part of your profile. Hidden parts are not sent to anyone else's browser.", "Data is encrypted while it travels and where it is stored. We do not offer end-to-end encryption, and we will not say that we do.", "We use no advertising trackers."] },
      { heading: "What a badge means", text: ["A badge says exactly what was checked and when, for example \"Student status checked, March 2027\". It does not say that someone's research is right. An organisation that changes its name loses its badge until it is checked again."] },
      { heading: "What staff can see", text: ["Staff can see account details, reports and verification requests, and only the parts their role needs. No screen shows them private messages or files. Each privileged action is written to a log that cannot be edited without leaving a visible break."] },
      { heading: "Found a problem?", text: ["Email resonanceinnovation11@gmail.com with the subject \"Security\". Please give us time to fix it before you publish it. No online service can promise it will never be breached; we promise to tell you if it affects you."] },
    ],
  },
  guidelines: {
    title: "Community guidelines",
    intro: "How we treat each other here.",
    sections: [
      { heading: "Be useful and be fair", list: ["Welcome beginners. A simple question asked honestly is a good question.", "Criticise the work, never the person.", "Give credit for ideas, data, tools and time."] },
      { heading: "Be who you say you are", list: ["Use your own name. Do not pretend to be another person or organisation.", "Represent a company or institution only if it has asked you to."] },
      { heading: "Not allowed", list: ["Harassment, threats, hate or sexual content.", "Spam, or requests sent to many people without reading their profiles.", "Invented data, copied work or false claims about evidence.", "Sharing someone's private work or details without their agreement.", "Work intended to cause harm to people, animals or systems."] },
      { heading: "What happens if someone breaks these", text: ["Anyone can report a person or organisation. A moderator reads every report. Depending on what happened we may do nothing, warn, or suspend the account. A suspended member is told why and can appeal."] },
      { heading: "Draft", text: [DRAFT] },
    ],
  },
  privacy: {
    title: "Privacy",
    intro: "What we collect, why, who sees it, and how you take it back.",
    sections: [
      { heading: "Draft", text: [DRAFT] },
      { heading: "What we collect", list: ["Your email address, name and date of birth, to create your account and check that you are 18 or over.", "What you choose to write in your profile.", "The organisations you belong to and your role in them.", "Requests, reports and appeals you send us.", "The days on which you used Resonance, so we can count active members honestly."] },
      { heading: "What we do not collect", list: ["Identity numbers such as Aadhaar. Please never send one.", "Your location, contacts or browsing on other sites.", "Anything for advertising."] },
      { heading: "Under 18", text: ["The pilot is for adults. If the date of birth you enter shows you are under 18, we create no profile and keep none of what you typed."] },
      { heading: "Who sees it", text: ["You decide, section by section: everyone, members only, or nobody. Your email address and date of birth are never shown to other members. Staff who need them for their work can see your name, email address and account status."] },
      { heading: "Who processes it for us", list: ["Google Firebase, for signing in.", "A managed PostgreSQL provider and Google Cloud, for storing and serving the platform. The final list and regions will be named here before launch."] },
      { heading: "Your choices", list: ["Download your data from Settings.", "Delete your account from Settings. Your profile goes at once, and copies in backups expire on schedule. Staff action logs keep an internal number, not your name.", "Ask us anything at resonanceinnovation11@gmail.com."] },
    ],
  },
  terms: {
    title: "Terms of use",
    intro: "The agreement between you and Resonance.",
    sections: [
      { heading: "Draft", text: [DRAFT] },
      { heading: "Your account", text: ["You must be 18 or over. Use your real name, keep your sign-in safe, and hold one account. You can have several professional roles on it."] },
      { heading: "Your work stays yours", text: ["You keep every right you have in what you add. You allow us to store it and to show it to the people you choose, and nothing more. We do not sell it."] },
      { heading: "What Resonance does not do", list: ["It does not grant patents, copyright or ownership.", "Its records can help show who did what and when. They are not legal proof of invention.", "It does not certify that research is correct.", "It does not replace a legal agreement between collaborators."] },
      { heading: "Organisations", text: ["Whoever creates an organisation's workspace confirms they may act for it. Its owners decide who belongs and what they can do. Leaving an organisation does not affect your own account."] },
      { heading: "Ending", text: ["You can leave at any time. We may suspend an account that breaks the community guidelines, and we will say why. You can appeal."] },
    ],
  },
  copyright: {
    title: "Copyright and takedown",
    intro: "What to do if your work appears here without permission.",
    sections: [
      { heading: "Draft", text: [DRAFT] },
      { heading: "Before you add something", text: ["Only add files you have the right to share. If a publisher holds the rights to your paper, add a link instead."] },
      { heading: "Asking us to remove something", text: ["Email resonanceinnovation11@gmail.com with:"], list: ["what the work is and proof that it is yours", "the address of the page where it appears", "your name and how to reach you", "a statement that what you have written is true"] },
      { heading: "What happens next", text: ["We look at each request, tell the member who added the work, and remove it if the claim holds. That member can reply if they believe it is a mistake."] },
    ],
  },
  integrity: {
    title: "Research integrity",
    intro: "The rules that make evidence on Resonance worth reading.",
    sections: [
      { heading: "Draft", text: [DRAFT] },
      { heading: "Say what kind of evidence it is", list: ["Theoretical: derived, not observed.", "Computational or simulated: produced by a model.", "Experimental: observed, with the method and data.", "Replicated: seen again by someone outside the team who declares any conflict of interest."] },
      { heading: "Never", list: ["Invent, alter or leave out data to support a claim.", "Present a simulation as an experiment.", "Use someone's words, figures or code without credit.", "List someone as an author who did not contribute, or leave out someone who did."] },
      { heading: "People, animals and safety", text: ["If your work involves people, patients, animals or hazardous materials, get the approval your country and institution require before you begin, and say that you have it. Resonance does not give that approval."] },
      { heading: "When something is wrong", text: ["Correct mistakes openly. Honest errors are part of research. If you suspect misconduct, report it with what you have seen; a person will look at it, not software."] },
    ],
  },
  help: {
    title: "Help",
    intro: "Short answers to the first questions people have.",
    sections: [
      { heading: "Do I need a degree or a publication?", text: ["No. Curiosity and one thing you can do, or want to learn, are enough."] },
      { heading: "I am a student and I also work for a company. Do I need two accounts?", text: ["No. Keep one account and choose every role that fits in your profile. Your company's workspace is separate, and you can switch to it after signing in."] },
      { heading: "How do I add my company, university or lab?", text: ["Sign in, open Organisations and choose Create an organisation. You become its owner and can invite colleagues by email. They use their own accounts. It appears in public lists once we have verified it."] },
      { heading: "I left an organisation. What happens to my account?", text: ["Nothing. You lose access to that workspace and keep everything that is yours."] },
      { heading: "I did not get the confirmation email", text: ["Look in spam first. Then sign in and choose Send it again."] },
      { heading: "I forgot my password", text: ["Choose Forgot your password on the sign-in page. If you joined with Google, use the Google button instead."] },
      { heading: "Someone is bothering me", text: ["Open their profile and choose Block. You will no longer see each other. Choose Report if we should look into it."] },
      { heading: "Still stuck?", text: ["Write to resonanceinnovation11@gmail.com or call +91 7675869093."] },
    ],
  },
} satisfies Record<string, ProsePage>;
