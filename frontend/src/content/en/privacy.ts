import { type PrivacyContent } from "../types";

/** Drafted to match what the software does. Not legally reviewed, see docs/CONTENT_TO_CONFIRM.md. */
export const privacy: PrivacyContent = {
  meta: {
    title: "Privacy",
    description:
      "Which details InstaViv AI stores when you send an enquiry, what they are used for, when they are deleted and how to reach us about them.",
  },
  heading: {
    title: "Privacy",
    text: "What we store when you contact us, why, and for how long. In plain words.",
  },
  updated: "Last updated on {date}",
  sections: [
    {
      title: "Who is responsible",
      paragraphs: [
        "Instaviv AI Private Limited runs this website. You reach us with every question about your data at the contact details at the end of this page.",
      ],
    },
    {
      title: "What you send us",
      paragraphs: [
        "You can read every page and use the course finder and the activities without telling us who you are. When you send the enrollment form, we store:",
      ],
      points: [
        "your name, phone number and email address",
        "the course and the language you chose",
        "that you agreed to be contacted, when, and which text you agreed to",
        "the page on which you sent the form and, if you followed one of our posts or ads, the name of that campaign",
        "the date and time of your enquiry",
      ],
    },
    {
      title: "What we use it for",
      paragraphs: [
        "We use these details to answer your enquiry by phone, WhatsApp or email. Only our team can see them. They are never shown on this website, and we do not pass them to Google.",
      ],
    },
    {
      title: "How long we keep it",
      paragraphs: [
        "Your enquiry is deleted automatically 12 months after it arrived. It may remain in our backups for up to 14 more days.",
      ],
    },
    {
      title: "Children",
      paragraphs: [
        "Enquiries for a child come from a parent or guardian. Please do not enter your child’s name, age or other details. If it happened by mistake, tell us and we will delete the enquiry.",
      ],
    },
    {
      title: "Your choices",
      paragraphs: [
        "You can ask us at any time which details we hold about you, have them corrected or deleted, or tell us not to contact you any more. Please mention the phone number or email address you used, so that we can find your enquiry.",
      ],
    },
    {
      title: "Visitor statistics",
      paragraphs: [
        "We use Google Analytics and Google Tag Manager to learn which pages people visit, which campaign brought them here and how many enquiries are sent. For this, Google stores cookies in your browser and receives technical details, such as your type of device and your approximate location, the pages you open, and the course you choose or the course finder suggests. Your name, phone number and email address are not among them.",
        "You can block these cookies in your browser. The website works without them.",
      ],
    },
    {
      title: "What our server notes",
      paragraphs: [
        "Like every web server, ours notes each visit for a short time: the internet address (IP), the time and the page. We only use this to find errors and to fend off attacks.",
      ],
    },
    {
      title: "What stays in your browser",
      paragraphs: [
        "If you arrive through a campaign link, your browser remembers the name of the campaign until you close the tab. The course finder and the activities save nothing.",
      ],
    },
  ],
  contact: "Questions about your data",
};
