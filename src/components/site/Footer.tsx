const links = [
  { label: "LinkedIn", href: "https://www.linkedin.com/in/shubham-kumar-pandey-iitp/" },
  { label: "GitHub", href: "https://github.com/AICyberShubham" },
];

export function Footer() {
  return (
    <footer className="mt-16 border-t-2 border-border">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-8 font-mono text-xs">
        <p>© 2026 Shubham Kumar Pandey. All rights reserved.</p>
        <div className="flex gap-5">
          {links.map((link) => (
            <a key={link.label} href={link.href} target="_blank" rel="noreferrer" className="underline underline-offset-4">
              {link.label}
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}
