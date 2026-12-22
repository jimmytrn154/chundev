import { contact, profile } from "@/lib/data";

export default function Contact() {
  return (
    <footer
      className="contact dark gutter"
      id="contact"
      data-stage={5}
      data-field-visible
    >
      <a className="display contact-email" href={`mailto:${contact.email}`}>
        {contact.email}
      </a>
      <div className="contact-row">
        <a href={contact.github} target="_blank" rel="noreferrer">
          GitHub
        </a>
        <a href={contact.linkedin} target="_blank" rel="noreferrer">
          LinkedIn
        </a>
        <span>© 2026 {profile.name}</span>
      </div>
    </footer>
  );
}
