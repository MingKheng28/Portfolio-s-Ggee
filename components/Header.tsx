import { site } from "@/content/site";

const links = [
  { href: "#about", label: "About" },
  { href: "#work", label: "Work" },
  { href: "#services", label: "Services" },
  { href: "#process", label: "Process" }
];

export function Header() {
  return <header className="site-header">
    <a className="brand" href="#home" aria-label={`${site.name}, back to top`}>{site.name}</a>
    <nav aria-label="Main navigation">{links.map(link => <a key={link.href} href={link.href}>{link.label}</a>)}</nav>
    <a className="header-cta" href="#contact">Let&apos;s talk <span aria-hidden="true">↗</span></a>
  </header>;
}
