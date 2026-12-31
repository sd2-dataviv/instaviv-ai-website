/** Facts about the organization that are the same in every language. All taken from the live site. */
export const site = {
  name: "InstaViv AI",
  legalName: "Instaviv AI Private Limited",
  parent: "Dataviv Technologies",
  phone: { display: "+91 95609 91655", href: "tel:+919560991655" },
  email: { display: "info@dataviv.in", href: "mailto:info@dataviv.in" },
  whatsapp: "https://wa.me/message/MP53QK3XCCBKK1",
  social: [
    { name: "Instagram", href: "https://www.instagram.com/instavivai" },
    { name: "YouTube", href: "https://www.youtube.com/@InstavivAi" },
    { name: "Facebook", href: "https://www.facebook.com/share/1EhbhMdFE7/" },
    { name: "X", href: "https://x.com/InstavivAI" },
  ],
} as const;

/** Set to the current date whenever the text of the privacy page changes. */
export const privacyUpdated = "2026-12-31";
