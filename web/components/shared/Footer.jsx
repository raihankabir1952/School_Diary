
import Link from "next/link";
import Image from "next/image";

import {
  MapPin,
  Mail,
  Phone,
  ArrowUpRight,
} from "lucide-react";

const Footer = () => {
  return (
    <footer className="bg-gradient-to-b from-[#1B1C4B] to-[#14153A] px-4 pb-6 pt-14 text-white sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-6xl">

        <div className="grid grid-cols-1 gap-10 border-b border-white/10 pb-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">

          {/* Brand */}
          <div className="min-w-0">
            <Link
              href="/"
              className="inline-flex rounded-2xl bg-white p-2.5 shadow-lg shadow-black/20 transition hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#17183F]"
            >
              <Image
                src="/images/logo.png"
                alt="School Diary"
                width={240}
                height={80}
                className="h-12 w-auto object-contain sm:h-14"
              />
            </Link>

            <p className="mt-5 max-w-xs text-sm leading-7 text-indigo-100/75">
              A smarter digital school diary connecting students,
              teachers and parents for a better learning experience.
            </p>

            {/* Social Media */}
            <div className="mt-6 flex items-center gap-3">

              {/* Facebook */}
              <a
                href="#"
                aria-label="Facebook"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/10 transition hover:-translate-y-0.5 hover:border-indigo-400/40 hover:bg-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current">
                  <path d="M13.5 21v-8.2h2.8l.4-3.2h-3.2V7.5c0-.9.3-1.6 1.6-1.6h1.7V3.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.3H7.3v3.2h2.8V21h3.4z" />
                </svg>
              </a>

              {/* Instagram */}
              <a
                href="#"
                aria-label="Instagram"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/10 transition hover:-translate-y-0.5 hover:border-indigo-400/40 hover:bg-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="1.8">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                </svg>
              </a>

              {/* LinkedIn */}
              <a
                href="#"
                aria-label="LinkedIn"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/10 transition hover:-translate-y-0.5 hover:border-indigo-400/40 hover:bg-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current">
                  <path d="M5.2 3a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4zM3.3 9h3.8v12H3.3zm6.1 0H13v1.6h.1c.5-.9 1.7-1.9 3.6-1.9 3.8 0 4.5 2.5 4.5 5.7V21h-3.8v-5.8c0-1.4 0-3.2-2-3.2s-2.3 1.5-2.3 3.1V21H9.4z" />
                </svg>
              </a>

            </div>
          </div>

          {/* Quick Links */}
          <div className="min-w-0">
            <h3 className="text-sm font-bold uppercase tracking-[0.14em] text-white">
              Quick Links
            </h3>

            <ul className="mt-5 space-y-3 text-sm text-indigo-100/75">
              <li><Link href="/" className="inline-block transition hover:translate-x-0.5 hover:text-white">Home</Link></li>
              <li><Link href="/about" className="inline-block transition hover:translate-x-0.5 hover:text-white">About Us</Link></li>
              <li><Link href="/activities" className="inline-block transition hover:translate-x-0.5 hover:text-white">Activities</Link></li>
              <li><Link href="/contact" className="inline-block transition hover:translate-x-0.5 hover:text-white">Contact Us</Link></li>
            </ul>
          </div>

          {/* Important Links */}
          <div className="min-w-0">
            <h3 className="text-sm font-bold uppercase tracking-[0.14em] text-white">
              Important Links
            </h3>

            <ul className="mt-5 space-y-3 text-sm text-indigo-100/75">
              <li><Link href="/login" className="inline-block transition hover:translate-x-0.5 hover:text-white">Login to Dashboard</Link></li>
              <li><Link href="/activities" className="inline-block transition hover:translate-x-0.5 hover:text-white">School Events</Link></li>
              <li><Link href="/about" className="inline-block transition hover:translate-x-0.5 hover:text-white">Our Mission</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div className="min-w-0">
            <h3 className="text-sm font-bold uppercase tracking-[0.14em] text-white">
              Contact Information
            </h3>

            <ul className="mt-5 space-y-4 text-sm text-indigo-100/75">
              <li className="flex items-start gap-3">
                <MapPin size={18} className="mt-0.5 shrink-0 text-indigo-300" />
                <span>School Campus, Bangladesh</span>
              </li>

              <li className="flex items-start gap-3">
                <Mail size={18} className="mt-0.5 shrink-0 text-indigo-300" />
                <a href="mailto:info@schooldiary.com" className="min-w-0 break-all transition hover:text-white">
                  info@schooldiary.com
                </a>
              </li>

              <li className="flex items-start gap-3">
                <Phone size={18} className="mt-0.5 shrink-0 text-indigo-300" />
                <a href="tel:+8801000000000" className="transition hover:text-white">
                  +880 1000-000000
                </a>
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom Footer */}
        <div className="flex flex-col items-center justify-between gap-4 pt-6 text-center sm:flex-row sm:text-left">
          <p className="text-xs text-indigo-100/60 sm:text-sm">
            © 2026 School Diary. All rights reserved.
          </p>

          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-indigo-100/80 transition hover:border-indigo-400/40 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 sm:text-sm"
          >
            Back to Home
            <ArrowUpRight size={16} />
          </Link>
        </div>

      </div>
    </footer>
  );
};

export default Footer;
