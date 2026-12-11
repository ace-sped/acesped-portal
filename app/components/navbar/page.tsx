'use client';

import React, { useState, useEffect } from 'react';
import { Menu, X, GraduationCap, BookOpen, Users, Search, ChevronDown } from 'lucide-react';
import { FaGraduationCap, FaUsers, FaSearch, FaBookReader, FaRegNewspaper, FaProjectDiagram } from "react-icons/fa";
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const isHome = pathname === '/';
  const [isOpen, setIsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isServicesOpen, setIsServicesOpen] = useState(false);
  const [isMobileServicesOpen, setIsMobileServicesOpen] = useState(false);
  const [isAdmissionOpen, setIsAdmissionOpen] = useState(false);
  const [isMobileAdmissionOpen, setIsMobileAdmissionOpen] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isMobileAboutOpen, setIsMobileAboutOpen] = useState(false);
  const [isApplicationOpen, setIsApplicationOpen] = useState(false);
  const [isMobileApplicationOpen, setIsMobileApplicationOpen] = useState(false);
  const [isPublicationsOpen, setIsPublicationsOpen] = useState(false);
  const [isMobilePublicationsOpen, setIsMobilePublicationsOpen] = useState(false);

  // Refs for timeout management
  const admissionTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);
  const servicesTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);
  const aboutTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);
  const applicationTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);
  const publicationsTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      // Cleanup timeouts on unmount
      if (admissionTimeoutRef.current) clearTimeout(admissionTimeoutRef.current);
      if (servicesTimeoutRef.current) clearTimeout(servicesTimeoutRef.current);
      if (aboutTimeoutRef.current) clearTimeout(aboutTimeoutRef.current);
      if (applicationTimeoutRef.current) clearTimeout(applicationTimeoutRef.current);
      if (publicationsTimeoutRef.current) clearTimeout(publicationsTimeoutRef.current);
    };
  }, []);

  const isTransparent = isHome && !isScrolled && !isOpen;
  const navItemClass = isTransparent
    ? 'flex items-center gap-1 px-2.5 py-1.5 lg:px-3 rounded-md text-sm font-medium text-white/95 hover:bg-white/10 transition-colors'
    : 'flex items-center gap-1 px-2.5 py-1.5 lg:px-3 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors';
  const navLinkClass = isTransparent
    ? 'flex items-center px-2.5 py-1.5 lg:px-3 rounded-md text-sm font-medium text-white/95 hover:bg-white/10 transition-colors'
    : 'flex items-center px-2.5 py-1.5 lg:px-3 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors';

  // Handle admission dropdown with delay
  const handleAdmissionMouseEnter = () => {
    if (admissionTimeoutRef.current) {
      clearTimeout(admissionTimeoutRef.current);
    }
    setIsAdmissionOpen(true);
  };

  const handleAdmissionMouseLeave = () => {
    admissionTimeoutRef.current = setTimeout(() => {
      setIsAdmissionOpen(false);
    }, 200); // 200ms delay before closing
  };

  // Handle services dropdown with delay
  const handleServicesMouseEnter = () => {
    if (servicesTimeoutRef.current) {
      clearTimeout(servicesTimeoutRef.current);
    }
    setIsServicesOpen(true);
  };

  const handleServicesMouseLeave = () => {
    servicesTimeoutRef.current = setTimeout(() => {
      setIsServicesOpen(false);
    }, 200); // 200ms delay before closing
  };

  // Handle about dropdown with delay
  const handleAboutMouseEnter = () => {
    if (aboutTimeoutRef.current) {
      clearTimeout(aboutTimeoutRef.current);
    }
    setIsAboutOpen(true);
  };

  const handleAboutMouseLeave = () => {
    aboutTimeoutRef.current = setTimeout(() => {
      setIsAboutOpen(false);
    }, 200); // 200ms delay before closing
  };

  // Handle application dropdown with delay
  const handleApplicationMouseEnter = () => {
    if (applicationTimeoutRef.current) {
      clearTimeout(applicationTimeoutRef.current);
    }
    setIsApplicationOpen(true);
  };

  const handleApplicationMouseLeave = () => {
    applicationTimeoutRef.current = setTimeout(() => {
      setIsApplicationOpen(false);
    }, 200); // 200ms delay before closing
  };

  // Handle publications dropdown with delay
  const handlePublicationsMouseEnter = () => {
    if (publicationsTimeoutRef.current) {
      clearTimeout(publicationsTimeoutRef.current);
    }
    setIsPublicationsOpen(true);
  };

  const handlePublicationsMouseLeave = () => {
    publicationsTimeoutRef.current = setTimeout(() => {
      setIsPublicationsOpen(false);
    }, 200);
  };

  const navLinksBeforeAdmission: any[] = [];

  const navLinksBeforePublications = [
    { name: 'Projects', href: '/projects', icon: FaProjectDiagram },
  ];

  const navLinksAfterPublications = [
    { name: 'Research', href: '/research', icon: FaSearch },
    { name: 'News', href: '/news', icon: FaRegNewspaper },
  ];

  const publicationsDropdown = [
    {
      name: 'Publications Archive',
      href: '/publications',
      onClick: () => router.push('/publications'),
    },
    {
      name: 'Research Categories',
      href: '/publications/research-categories',
      onClick: () => router.push('/publications/research-categories'),
    },
    {
      name: 'Policy Briefs',
      href: '/publications/policy-briefs',
      onClick: () => router.push('/publications/policy-briefs'),
    },
  ];

  const admissionDropdown = [
    { name: 'Admission Exercise', href: '/services', onClick: () => router.push('/exercise') },
    { name: 'Admission List', href: '/admission-list', onClick: () => router.push('/admission-list') },
    { name: 'Accept Admission', href: '/acceptance', onClick: () => router.push('/acceptance') },
    { name: 'Admission Letter', href: '/admission-letter', onClick: () => router.push('/admission-letter') },
  ];

  const servicesDropdown = [
    { name: 'All Services', href: '/services', onClick: () => router.push('/services') },
    { name: 'All Programs', href: '/programs', onClick: () => router.push('/programs') },
  ];

  const aboutDropdown = [
    { name: 'About Us', href: '/about', onClick: () => router.push('/about') },
    { name: 'Ace-SPED Laboratories', href: '/about/laboratories', onClick: () => router.push('/about/laboratories') },
    { name: 'DLIs', href: '/about/dli', onClick: () => router.push('/about/dli') },
    { name: 'Our Team', href: '/about/team', onClick: () => router.push('/about/team') },
  ];

  const applicationDropdown = [
    { name: 'MSc/PhD', href: '/application', onClick: () => router.push('/application') },
    { name: 'Certificate', href: '/skill-application', onClick: () => router.push('/skill-application') },
    { name: 'PGD', href: '/application', onClick: () => router.push('/application') },
    { name: 'Applicant Login', href: '/applicant/login', onClick: () => router.push('/applicant/login') },
  ];

  return (
    <nav
      className={`${isHome ? 'fixed' : 'sticky'} top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isTransparent
          ? 'bg-transparent'
          : 'bg-white/95 backdrop-blur-md shadow-lg'
      }`}
    >
      <div className="page-shell relative">
        <div className="flex w-full items-center justify-between md:justify-start gap-2 sm:gap-3 py-2 sm:py-2.5 min-h-14 sm:min-h-[3.5rem]">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 sm:gap-3 group min-w-0 shrink-0">
            <div className="relative shrink-0">
              <img
                src="/images/ace-logo.png"
                alt="Ace-Sped"
                className="h-9 w-9 sm:h-11 sm:w-11 md:h-12 md:w-12 lg:h-14 lg:w-14 rounded-full object-contain"
              />
            </div>
            <div className="flex flex-col min-w-0">
              <span
                className={`text-base sm:text-lg md:text-xl font-bold truncate transition-colors ${
                  isTransparent
                    ? 'text-white drop-shadow-sm'
                    : 'bg-linear-to-r from-green-800 to-emerald-800 bg-clip-text text-transparent'
                }`}
              >
                ACE-SPED
              </span>
            </div>
          </Link>

          {/* Desktop Navigation — compact, right-aligned */}
          <div className="hidden md:flex flex-1 min-w-0 items-center justify-end gap-0.5 lg:gap-1">
            {/* About Dropdown */}
            <div
              className="relative"
              onMouseEnter={handleAboutMouseEnter}
              onMouseLeave={handleAboutMouseLeave}
            >
              <button type="button" className={navItemClass}>
                <span>About</span>
                <ChevronDown className={`h-3.5 w-3.5 shrink-0 transition-transform ${isAboutOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Dropdown Menu */}
              {isAboutOpen && (
                <div className="absolute top-full left-0 mt-0 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-2 animate-in fade-in slide-in-from-top-2 duration-200">
                  {aboutDropdown.map((item) => (
                    item.onClick ? (
                      <button
                        key={item.name}
                        onClick={() => {
                          item.onClick();
                          if (aboutTimeoutRef.current) {
                            clearTimeout(aboutTimeoutRef.current);
                          }
                          setIsAboutOpen(false);
                        }}
                        className="w-full text-left block px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                      >
                        {item.name}
                      </button>
                    ) : (
                      <a
                        key={item.name}
                        href={item.href}
                        className="block px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                      >
                        {item.name}
                      </a>
                    )
                  ))}
                </div>
              )}
            </div>

            {/* Admission Dropdown */}
            <div
              className="relative"
              onMouseEnter={handleAdmissionMouseEnter}
              onMouseLeave={handleAdmissionMouseLeave}
            >
              <button type="button" className={navItemClass}>
                <span>Admission</span>
                <ChevronDown className={`h-3.5 w-3.5 shrink-0 transition-transform ${isAdmissionOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Dropdown Menu */}
              {isAdmissionOpen && (
                <div className="absolute top-full left-0 mt-0 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-2 animate-in fade-in slide-in-from-top-2 duration-200">
                  {admissionDropdown.map((item) => (
                    item.onClick ? (
                      <button
                        key={item.name}
                        onClick={() => {
                          item.onClick();
                          if (admissionTimeoutRef.current) {
                            clearTimeout(admissionTimeoutRef.current);
                          }
                          setIsAdmissionOpen(false);
                        }}
                        className="w-full text-left block px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                      >
                        {item.name}
                      </button>
                    ) : (
                      <a
                        key={item.name}
                        href={item.href}
                        className="block px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                      >
                        {item.name}
                      </a>
                    )
                  ))}
                </div>
              )}
            </div>

            {/* Services Dropdown */}
            <div
              className="relative"
              onMouseEnter={handleServicesMouseEnter}
              onMouseLeave={handleServicesMouseLeave}
            >
              <button type="button" className={navItemClass}>
                <span>Services</span>
                <ChevronDown className={`h-3.5 w-3.5 shrink-0 transition-transform ${isServicesOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Dropdown Menu */}
              {isServicesOpen && (
                <div className="absolute top-full left-0 mt-0 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-2 animate-in fade-in slide-in-from-top-2 duration-200">
                  {servicesDropdown.map((item) => (
                    item.onClick ? (
                      <button
                        key={item.name}
                        onClick={() => {
                          item.onClick();
                          if (servicesTimeoutRef.current) {
                            clearTimeout(servicesTimeoutRef.current);
                          }
                          setIsServicesOpen(false);
                        }}
                        className="w-full text-left block px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                      >
                        {item.name}
                      </button>
                    ) : (
                      <a
                        key={item.name}
                        href={item.href}
                        className="block px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                      >
                        {item.name}
                      </a>
                    )
                  ))}
                </div>
              )}
            </div>

            {/* Links before Publications */}
            {navLinksBeforePublications.map((link) => (
              <Link key={link.name} href={link.href} className={navLinkClass}>
                <span>{link.name}</span>
              </Link>
            ))}

            {/* Publications Dropdown */}
            <div
              className="relative"
              onMouseEnter={handlePublicationsMouseEnter}
              onMouseLeave={handlePublicationsMouseLeave}
            >
              <button type="button" className={navItemClass}>
                <span>Publications</span>
                <ChevronDown className={`h-3.5 w-3.5 shrink-0 transition-transform ${isPublicationsOpen ? 'rotate-180' : ''}`} />
              </button>

              {isPublicationsOpen && (
                <div className="absolute top-full left-0 mt-0 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-2 animate-in fade-in slide-in-from-top-2 duration-200">
                  {publicationsDropdown.map((item) => (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() => {
                        item.onClick();
                        if (publicationsTimeoutRef.current) {
                          clearTimeout(publicationsTimeoutRef.current);
                        }
                        setIsPublicationsOpen(false);
                      }}
                      className="w-full text-left block px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                    >
                      {item.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Links after Publications */}
            {navLinksAfterPublications.map((link) => (
              <Link key={link.name} href={link.href} className={navLinkClass}>
                <span>{link.name}</span>
              </Link>
            ))}

            {/* Application Dropdown Button */}
            <div
              className="relative ml-1.5 lg:ml-2"
              onMouseEnter={handleApplicationMouseEnter}
              onMouseLeave={handleApplicationMouseLeave}
            >
              <button
                type="button"
                className="flex items-center gap-1 px-3 py-1.5 lg:px-3.5 bg-linear-to-r from-green-600 to-emerald-600 text-white rounded-md text-sm font-medium hover:shadow-md transition-shadow"
              >
                <span>Application</span>
                <ChevronDown className={`h-3.5 w-3.5 shrink-0 transition-transform ${isApplicationOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Dropdown Menu */}
              {isApplicationOpen && (
                <div className="absolute top-full right-0 mt-0 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-2 animate-in fade-in slide-in-from-top-2 duration-200">
                  {applicationDropdown.map((item) => (
                    item.onClick ? (
                      <button
                        key={item.name}
                        onClick={() => {
                          item.onClick();
                          if (applicationTimeoutRef.current) {
                            clearTimeout(applicationTimeoutRef.current);
                          }
                          setIsApplicationOpen(false);
                        }}
                        className="w-full text-left block px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                      >
                        {item.name}
                      </button>
                    ) : (
                      <a
                        key={item.name}
                        href={item.href}
                        className="block px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                      >
                        {item.name}
                      </a>
                    )
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => router.push('/students/login')}
              className="ml-1.5 shrink-0 px-3 py-1.5 lg:px-3.5 bg-linear-to-r from-green-600 to-emerald-600 text-white rounded-md text-sm font-medium hover:shadow-md transition-shadow"
            >
              Portal
            </button>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className={`md:hidden p-2 rounded-lg transition-colors ${
              isTransparent ? 'hover:bg-white/10' : 'hover:bg-gray-100'
            }`}
          >
            {isOpen ? (
              <X className="h-6 w-6 text-gray-700" />
            ) : (
              <Menu className={`h-6 w-6 ${isTransparent ? 'text-white' : 'text-gray-700'}`} />
            )}
          </button>
        </div>

        {/* Mobile Menu */}
        {isOpen && (
          <div className="md:hidden absolute top-full left-0 right-0 max-h-[min(80vh,32rem)] overflow-y-auto overscroll-contain bg-white shadow-lg border-t border-gray-200">
            <div className="px-3 py-4 space-y-2 text-sm">
              {/* Mobile About Dropdown */}
              <div>
                <button
                  onClick={() => setIsMobileAboutOpen(!isMobileAboutOpen)}
                  className="flex items-center justify-between w-full px-3 py-2.5 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <FaUsers className="h-4 w-4 shrink-0 opacity-80" />
                    <span className="font-medium">About</span>
                  </div>
                  <ChevronDown className={`h-3.5 w-3.5 shrink-0 transition-transform ${isMobileAboutOpen ? 'rotate-180' : ''}`} />
                </button>

                {isMobileAboutOpen && (
                  <div className="mt-2 ml-4 space-y-2">
                    {aboutDropdown.map((item) => (
                      item.onClick ? (
                        <button
                          key={item.name}
                          onClick={() => {
                            item.onClick();
                            setIsOpen(false);
                            setIsMobileAboutOpen(false);
                          }}
                          className="w-full text-left block px-3 py-1.5 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
                        >
                          {item.name}
                        </button>
                      ) : (
                        <a
                          key={item.name}
                          href={item.href}
                          className="block px-3 py-1.5 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
                          onClick={() => {
                            setIsOpen(false);
                            setIsMobileAboutOpen(false);
                          }}
                        >
                          {item.name}
                        </a>
                      )
                    ))}
                  </div>
                )}
              </div>

              {/* Mobile Admission Dropdown */}
              <div>
                <button
                  onClick={() => setIsMobileAdmissionOpen(!isMobileAdmissionOpen)}
                  className="flex items-center justify-between w-full px-3 py-2.5 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <FaGraduationCap className="h-4 w-4 shrink-0 opacity-80" />
                    <span className="font-medium">Admission</span>
                  </div>
                  <ChevronDown className={`h-3.5 w-3.5 shrink-0 transition-transform ${isMobileAdmissionOpen ? 'rotate-180' : ''}`} />
                </button>

                {isMobileAdmissionOpen && (
                  <div className="mt-2 ml-4 space-y-2">
                    {admissionDropdown.map((item) => (
                      item.onClick ? (
                        <button
                          key={item.name}
                          onClick={() => {
                            item.onClick();
                            setIsOpen(false);
                            setIsMobileAdmissionOpen(false);
                          }}
                          className="w-full text-left block px-3 py-1.5 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
                        >
                          {item.name}
                        </button>
                      ) : (
                        <a
                          key={item.name}
                          href={item.href}
                          className="block px-3 py-1.5 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
                          onClick={() => {
                            setIsOpen(false);
                            setIsMobileAdmissionOpen(false);
                          }}
                        >
                          {item.name}
                        </a>
                      )
                    ))}
                  </div>
                )}
              </div>

              {/* Mobile Services Dropdown */}
              <div>
                <button
                  onClick={() => setIsMobileServicesOpen(!isMobileServicesOpen)}
                  className="flex items-center justify-between w-full px-3 py-2.5 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <FaBookReader className="h-4 w-4 shrink-0 opacity-80" />
                    <span className="font-medium">Services</span>
                  </div>
                  <ChevronDown className={`h-3.5 w-3.5 shrink-0 transition-transform ${isMobileServicesOpen ? 'rotate-180' : ''}`} />
                </button>

                {isMobileServicesOpen && (
                  <div className="mt-2 ml-4 space-y-2">
                    {servicesDropdown.map((item) => (
                      item.onClick ? (
                        <button
                          key={item.name}
                          onClick={() => {
                            item.onClick();
                            setIsOpen(false);
                            setIsMobileServicesOpen(false);
                          }}
                          className="w-full text-left block px-3 py-1.5 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
                        >
                          {item.name}
                        </button>
                      ) : (
                        <a
                          key={item.name}
                          href={item.href}
                          className="block px-3 py-1.5 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
                          onClick={() => {
                            setIsOpen(false);
                            setIsMobileServicesOpen(false);
                          }}
                        >
                          {item.name}
                        </a>
                      )
                    ))}
                  </div>
                )}
              </div>

              {/* Links before Publications */}
              {navLinksBeforePublications.map((link) => {
                const Icon = link.icon;
                return (
                  <Link
                    key={link.name}
                    href={link.href}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
                    onClick={() => setIsOpen(false)}
                  >
                    <Icon className="h-4 w-4 shrink-0 opacity-80" />
                    <span className="font-medium">{link.name}</span>
                  </Link>
                );
              })}

              {/* Mobile Publications Dropdown */}
              <div>
                <button
                  type="button"
                  onClick={() => setIsMobilePublicationsOpen(!isMobilePublicationsOpen)}
                  className="flex items-center justify-between w-full px-3 py-2.5 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <FaBookReader className="h-4 w-4 shrink-0 opacity-80" />
                    <span className="font-medium">Publications</span>
                  </div>
                  <ChevronDown className={`h-3.5 w-3.5 shrink-0 transition-transform ${isMobilePublicationsOpen ? 'rotate-180' : ''}`} />
                </button>

                {isMobilePublicationsOpen && (
                  <div className="mt-2 ml-4 space-y-2">
                    {publicationsDropdown.map((item) => (
                      <button
                        key={item.name}
                        type="button"
                        onClick={() => {
                          item.onClick();
                          setIsOpen(false);
                          setIsMobilePublicationsOpen(false);
                        }}
                        className="w-full text-left block px-3 py-1.5 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
                      >
                        {item.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Links after Publications */}
              {navLinksAfterPublications.map((link) => {
                const Icon = link.icon;
                return (
                  <Link
                    key={link.name}
                    href={link.href}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
                    onClick={() => setIsOpen(false)}
                  >
                    <Icon className="h-4 w-4 shrink-0 opacity-80" />
                    <span className="font-medium">{link.name}</span>
                  </Link>
                );
              })}

              {/* Mobile Application Dropdown */}
              <div>
                <button
                  onClick={() => setIsMobileApplicationOpen(!isMobileApplicationOpen)}
                  className="flex items-center justify-between w-full px-3 py-2.5 rounded-lg bg-linear-to-r from-green-600 to-emerald-600 text-white hover:opacity-90 transition-opacity"
                >
                  <span className="font-medium">Application</span>
                  <ChevronDown className={`h-3.5 w-3.5 shrink-0 transition-transform ${isMobileApplicationOpen ? 'rotate-180' : ''}`} />
                </button>

                {isMobileApplicationOpen && (
                  <div className="mt-2 ml-4 space-y-2 border-l-2 border-green-200 pl-2">
                    {applicationDropdown.map((item) => (
                      item.onClick ? (
                        <button
                          key={item.name}
                          onClick={() => {
                            item.onClick();
                            setIsOpen(false);
                            setIsMobileApplicationOpen(false);
                          }}
                          className="w-full text-left block px-3 py-1.5 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
                        >
                          {item.name}
                        </button>
                      ) : (
                        <a
                          key={item.name}
                          href={item.href}
                          className="block px-3 py-1.5 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
                          onClick={() => {
                            setIsOpen(false);
                            setIsMobileApplicationOpen(false);
                          }}
                        >
                          {item.name}
                        </a>
                      )
                    ))}
                  </div>
                )}
              </div>

              <button
                onClick={() => {
                  router.push('/students/login');
                  setIsOpen(false);
                }}
                className="w-full px-4 py-2.5 bg-linear-to-r from-green-600 to-emerald-600 text-white rounded-lg font-medium text-sm hover:shadow-md transition-shadow"
              >
                Portal
              </button>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
