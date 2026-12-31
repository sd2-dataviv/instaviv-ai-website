import { type EnrollContent } from "../types";

export const enroll: EnrollContent = {
  meta: {
    title: "Enroll in an AI course",
    description:
      "Choose one of the five InstaViv AI courses, see what it covers and send a short enquiry. We contact you within 24 hours.",
  },
  heading: {
    title: "Enroll",
    text: "First check that the course fits. Then leave your contact details.",
  },
  chooseTitle: "Which course are you interested in?",
  chosenTitle: "Your course",
  change: "Choose another course",
  notSure: {
    label: "I am not sure yet",
    text: "No problem. Leave your contact details and we will help you choose. Or let the course finder suggest a course in one minute.",
  },
  topics: "What it covers",
  courseLink: "More about {course}",
  form: {
    title: "Your contact details",
    parentNote:
      "Is the course for a child? Then please enter the details of a parent or guardian, not your child’s.",
    labels: {
      course: "Course",
      name: "Your name",
      phone: "Phone number",
      email: "Email address",
      language: "In which language would you like to learn?",
      consent:
        "I agree that Instaviv AI Private Limited may contact me by phone, WhatsApp or email about this enquiry.",
    },
    hints: { phone: "With country code if you live outside India" },
    languages: { en: "English", hi: "Hindi", other: "Another language" },
    choose: "Please choose",
    privacyLink: "How we handle your data",
    errors: {
      course: "Please choose a course, or “I am not sure yet”.",
      name: "Please enter your name with at least 2 letters. Numbers and signs like & or / are not possible.",
      phone: "Please enter the phone number where we can reach you, with 10 to 15 digits.",
      email: "Please enter an email address like name@example.com.",
      language: "Please choose a language.",
      consent: "Please tick the box so that we may contact you.",
    },
    errorSummary: "Nothing was sent yet. Please check the marked fields.",
    submit: "Send enquiry",
    sending: "Sending …",
    loading: "The form is loading. If it does not appear, you can reach us directly:",
  },
  failure: {
    offline:
      "You seem to be offline, so your enquiry was not sent. Everything you typed is still here. Please try again when you are connected.",
    connection:
      "The connection was too slow or was interrupted, so we could not confirm your enquiry. Everything you typed is still here. Please try again. It will not count twice.",
    busy: "Many enquiries are arriving right now, so yours was not sent. Everything you typed is still here. Please wait a minute and try again.",
    unavailable:
      "Something went wrong on our side, so your enquiry was not sent. Everything you typed is still here. Please try again.",
    other: "You can also reach us directly:",
  },
  success: {
    title: "Thank you. Your enquiry has arrived.",
    text: "Our team will contact you within 24 hours about {course}.",
    notSureText: "Our team will contact you within 24 hours and help you choose a course.",
    another: "Send another enquiry",
    activity: "Try an activity while you wait",
  },
};
