
"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { Menu, X, ArrowUpRight } from "lucide-react";

const navLinks = [
  { name: "Home", href: "/" },
  { name: "Notice Board", href: "/notices" },
  { name: "Activities", href: "/activities" },
  { name: "About Us", href: "/about" },
  { name: "Contact", href: "/contact" },
];

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <nav className="w-full border-b border-indigo-100 bg-white shadow-[0_5px_25px_rgba(55,48,163,0.08)]">

        <div className="mx-auto flex min-h-[90px] max-w-[1700px] items-center justify-between px-5 sm:px-8 lg:min-h-[100px] lg:px-12">

          {/* Logo */}
          <Link
            href="/"
            className="flex shrink-0 items-center"
            aria-label="School Diary Home"
          >
            <Image
              src="/images/logo.png"
              alt="School Diary"
              width={400}
              height={140}
              priority
              className="h-[75px] w-auto max-w-[230px] object-contain sm:h-[85px] sm:max-w-[280px] lg:h-[95px] lg:max-w-[320px]"
              sizes="(max-width: 640px) 230px, 320px"
            />
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden items-center gap-8 lg:flex xl:gap-11">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                className="group relative py-3 text-[15px] font-semibold tracking-wide text-gray-600 transition-colors duration-200 hover:text-[#3730A3]"
              >
                {link.name}

                <span className="absolute bottom-0 left-0 h-[3px] w-0 rounded-full bg-[#F59E0B] transition-all duration-300 group-hover:w-full" />
              </Link>
            ))}
          </div>

          {/* Login */}
          <div className="hidden lg:block">
            <Link
              href="/login"
              className="group flex items-center gap-3 rounded-full bg-[#3730A3] px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-200/70 transition-all duration-300 hover:-translate-y-1 hover:bg-[#312E81] hover:shadow-xl"
            >
              Login
              <ArrowUpRight
                size={18}
                className="transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1"
              />
            </Link>
          </div>

          {/* Mobile Toggle */}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="rounded-2xl bg-indigo-50 p-3 text-[#3730A3] transition hover:bg-indigo-100 lg:hidden"
            aria-label={isOpen ? "Close menu" : "Open menu"}
            aria-expanded={isOpen}
          >
            {isOpen ? <X size={25} /> : <Menu size={25} />}
          </button>
        </div>

        {/* Mobile Menu */}
        {isOpen && (
          <div className="border-t border-indigo-100 px-5 pb-5 pt-3 lg:hidden sm:px-8">
            <div className="flex flex-col gap-2">
              {navLinks.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  onClick={() => setIsOpen(false)}
                  className="rounded-xl px-4 py-3 text-[15px] font-semibold text-gray-600 transition hover:bg-indigo-50 hover:text-[#3730A3]"
                >
                  {link.name}
                </Link>
              ))}

              <Link
                href="/login"
                onClick={() => setIsOpen(false)}
                className="mt-2 flex items-center justify-center gap-2 rounded-full bg-[#3730A3] px-6 py-3.5 font-bold text-white transition hover:bg-[#312E81]"
              >
                Login
                <ArrowUpRight size={18} />
              </Link>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
};

export default Navbar;
