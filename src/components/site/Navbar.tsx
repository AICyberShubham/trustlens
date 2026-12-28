import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  ShieldCheck,
  Menu,
  X,
  Search,
  Home,
  Upload,
  LayoutDashboard,
  History,
  Info,
  ArrowRight,
} from "lucide-react";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";

const links = [
  { to: "/", label: "Home", icon: Home },
  { to: "/upload", label: "Verify", icon: Upload },
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/history", label: "History", icon: History },
  { to: "/about", label: "About", icon: Info },
] as const;

export function Navbar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Close drawer on route change.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Scroll condense.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // ⌘K / Ctrl+K to open command palette.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (to: string) => {
    setCmdOpen(false);
    navigate({ to });
  };

  return (
    <>
      <header className="sticky top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4">
        <div
          className={`mx-auto max-w-6xl rounded-lg neo transition-all ${
            scrolled ? " border-primary/30" : ""
          }`}
        >
          <div className="flex h-14 items-center justify-between gap-3 px-3 sm:px-4">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2 group shrink-0">
              <div
                className="relative flex h-8 w-8 items-center justify-center rounded-lg"
                style={{ background: "var(--primary)" }}
              >
                <ShieldCheck className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="font-display text-[15px] font-bold tracking-tight">
                TruthLens<span className="text-primary">AI</span>
              </span>
            </Link>

            {/* Desktop nav — animated active pill */}
            <nav data-tour="navlinks" className="hidden md:flex items-center gap-0.5 rounded-md border border-border bg-muted p-1">
              {links.map((l) => {
                const active = pathname === l.to;
                return (
                  <Link
                    key={l.to}
                    to={l.to}
                    className={`relative rounded-md px-3.5 py-1.5 text-sm transition-colors ${
                      active
                        ? "text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="nav-pill"
                        className="absolute inset-0 rounded-md"
                        style={{
                          background: "var(--primary)",
                        }}
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      />
                    )}
                    <span className="relative">{l.label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Right actions */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-tour="search"
                onClick={() => setCmdOpen(true)}
                aria-label="Open command menu"
                className="hidden sm:inline-flex items-center gap-2 rounded-lg border border-border bg-muted px-2.5 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:border-primary/30 transition-colors"
              >
                <Search className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">Search</span>
                <kbd className="hidden lg:inline rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                  ⌘K
                </kbd>
              </button>

              <Link
                to="/upload"
                data-tour="verify"
                className="hidden md:inline-flex items-center gap-1.5 rounded-md px-4 py-1.5 text-xs font-semibold text-primary-foreground transition-transform hover:scale-[1.03]"
                style={{ background: "var(--primary)" }}
              >
                Verify <ArrowRight className="h-3 w-3" />
              </Link>

              <button
                type="button"
                data-tour="search-mobile"
                onClick={() => setCmdOpen(true)}
                className="sm:hidden flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground"
                aria-label="Search"
              >
                <Search className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                className="md:hidden flex h-9 w-9 items-center justify-center rounded-lg border border-primary/30 text-primary"
                aria-label="Menu"
                aria-expanded={open}
              >
                {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Mobile scrolling sub-nav — always visible on mobile so navigation is one tap away */}
          <div data-tour="navlinks-mobile" className="md:hidden border-t border-border px-3 py-2.5">
            <div
              className="flex items-center gap-5 overflow-x-auto"
              style={{
                scrollbarWidth: "none",
                maskImage:
                  "linear-gradient(to right, transparent, black 6%, black 94%, transparent)",
              }}
            >
              {links.map((l) => {
                const active = pathname === l.to;
                return (
                  <Link
                    key={l.to}
                    to={l.to}
                    data-tour={l.to === "/upload" ? "verify-mobile" : undefined}
                    className={`relative shrink-0 py-1 text-sm font-medium transition-colors ${
                      active ? "text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {l.label}
                    {active && (
                      <motion.span
                        layoutId="nav-dot-mobile"
                        className="absolute -bottom-0.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-md bg-primary"
                        style={{ boxShadow: "0 0 8px var(--primary)" }}
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        {/* Mobile full drawer */}
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="md:hidden mx-auto mt-2 max-w-6xl rounded-lg border border-primary/25 bg-card p-3 shadow-2xl"
            >
              <div className="grid grid-cols-2 gap-2">
                {links.map((l) => {
                  const active = pathname === l.to;
                  const Icon = l.icon;
                  return (
                    <Link
                      key={l.to}
                      to={l.to}
                      className={`flex items-center gap-2.5 rounded-xl border p-3 transition-colors ${
                        active
                          ? "border-primary/40 bg-primary/10 text-foreground"
                          : "border-border bg-muted text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                          active ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="text-sm font-medium">{l.label}</span>
                    </Link>
                  );
                })}
              </div>
              <Link
                to="/upload"
                className="mt-3 flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-primary-foreground"
                style={{ background: "var(--primary)" }}
              >
                Verify now <ArrowRight className="h-4 w-4" />
              </Link>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Command palette */}
      <CommandDialog open={cmdOpen} onOpenChange={setCmdOpen}>
        <CommandInput placeholder="Search pages or start a verification…" />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Navigate">
            {links.map((l) => {
              const Icon = l.icon;
              return (
                <CommandItem
                  key={l.to}
                  value={l.label}
                  onSelect={() => go(l.to)}
                >
                  <Icon className="mr-2 h-4 w-4" />
                  <span>{l.label}</span>
                </CommandItem>
              );
            })}
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Actions">
            <CommandItem value="Verify a file" onSelect={() => go("/upload")}>
              <Upload className="mr-2 h-4 w-4" />
              Verify a new file
            </CommandItem>
            <CommandItem value="View history" onSelect={() => go("/history")}>
              <History className="mr-2 h-4 w-4" />
              View verification history
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
