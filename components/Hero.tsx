import Image from "next/image";
import { profile, tagline } from "@/lib/data";

const links = [
  { href: "#work", label: "Work" },
  { href: "#projects", label: "Projects" },
  { href: "#experience", label: "Experience" },
  { href: "#contact", label: "Contact" },
];

export default function Hero() {
  return (
    <header className="hero dark gutter" id="top" data-field-visible>
      <div className="topbar gutter">
        <a href="#top" lang="vi">
          {profile.vietnameseName}
        </a>
        <nav aria-label="Main">
          {links.map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
        </nav>
      </div>
      {/* Shown only when the particle portrait cannot run. */}
      <Image
        src={profile.photo}
        alt={`Portrait of ${profile.name}`}
        width={640}
        height={640}
        className="hero-photo"
      />
      <h1 className="display">{profile.name}</h1>
      <p>{tagline}</p>
    </header>
  );
}
