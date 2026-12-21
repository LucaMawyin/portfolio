"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { capitalizeNamesAndTitles } from "@/lib/capitalizeNamesAndTitles";
import { getIcon, pages } from "@/lib/info";
import { usePathname, useRouter } from "next/navigation";
import { Page, SocialLink } from "@/lib/types";
import { getHref } from "@/lib/getHref";
import { Menu, X } from "lucide-react";
import { Icon } from "@iconify/react";
import { getPageIcon } from "@/lib/getPageIcon";

export default function NavBar( props : {
    isLoggedIn : boolean, 
    children?: React.ReactNode,
    links: SocialLink[],
}){

    // Checking what pages are allowed to be shown to user
    const visiblePages = useMemo(
        () => pages.filter(page =>
            !page.requireLogin || props.isLoggedIn
        ),
        [props.isLoggedIn]
    );

    // Handling clicks on navbar links
    const [pendingScroll, setPendingScroll] = useState<{
        path: string;
        id: string;
    } | null>(null);

    const [bottomMenuOpen, setBottomMenuOpen] = useState(false);
    const bottomMenuRef = useRef<HTMLElement>(null);
    const ignoreScrollRef = useRef(false);
    const previousMaxScrollY = useRef(0);

    useEffect(() => {
        if (!bottomMenuOpen) return;

        const handleClickOutside = (e: MouseEvent) => {
            if (
                bottomMenuRef.current &&
                !bottomMenuRef.current.contains(e.target as Node)
            ) {
                setBottomMenuOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [bottomMenuOpen]);
    
    const router = useRouter();
    const pathname = usePathname();
    const handleClick = (
        e: React.MouseEvent<HTMLElement>,
        page: Page
    ) => {
        
        e.preventDefault();

        if (page.newTab) {
            window.open(getHref(page), "_blank", "noopener,noreferrer");
            return;
        }

        const isHomeSection = pages.some(
            (p) =>
                p.href === "/" &&
                p.section &&
                `/${p.section}` === pathname
        );

        const isHome = pathname === "/" || isHomeSection;

        // Home link: scroll to the top
        if (page.title === "home") {
            if (isHome) {
                window.scrollTo({
                    top: 0,
                    behavior: "smooth",
                });

                window.history.replaceState(null, "", "/");
            } else {
                router.push("/");
            }

            return;
        }

        // Section links
        if (page.section) {
            if (!isHome) {
                setPendingScroll({
                    path: "/",
                    id: page.section,
                });

                router.push("/");
                return;
            }

            document.getElementById(page.section)?.scrollIntoView({
                behavior: "smooth",
            });

            return;
        }

        // Other pages
        router.push(page.href);
    };

    const handleHomeClick = (e: React.MouseEvent<HTMLElement>) => {
        e.preventDefault();

        const isHomeSection = pages.some(
            (page) =>
                page.href === "/" &&
                page.section &&
                `/${page.section}` === pathname
        );

        if (pathname === "/" || isHomeSection) {
            window.scrollTo({
                top: 0,
                behavior: "smooth",
            });

            window.history.replaceState(null, "", "/");
        } else {
            router.push("/");
        }
    };

    // Scroll to section if user clicks link before page has loaded
    useEffect(() => {
        if (!pendingScroll) return;
        if (pathname !== "/") return;

        const el = document.getElementById(pendingScroll?.id);

        if (el) {
            el.scrollIntoView({ behavior: "smooth" });
            setPendingScroll(null);
        }
    }, [pathname, pendingScroll]);

    // Show navbar on scroll or if not on home page
    const isHome = pathname === "/";
    const [scrolled, setScrolled] = useState(false);
    useEffect(() => {
        if (!isHome) {
            setScrolled(true);
            return;
        }

        const onScroll = () => {
            setScrolled(window.scrollY > 100);
        };

        window.addEventListener("scroll", onScroll);
        onScroll();

        return () => window.removeEventListener("scroll", onScroll);
    }, [isHome]);

    const visible = isHome ? scrolled : true;

    // Locking page when mobile navbar is dropped
    const [open, setOpen] = useState(false);
    useEffect(() => {
        if (open) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "";
        }

        return () => {
            document.body.style.overflow = "";
        };
    }, [open]);

    // Override open state if window is brought back to large
    useEffect(() => {
        const media = window.matchMedia("(min-width: 768px)");

        const handleChange = (e: MediaQueryListEvent | MediaQueryList) => {
            if (e.matches) {
                setOpen(false);
            }
        };

        // initial check (important if user loads already on desktop)
        if (media.matches) {
            setOpen(false);
        }

        media.addEventListener("change", handleChange);

        return () => media.removeEventListener("change", handleChange);
    }, []);

    // Shrinking mobile navbar like on safari
    const [activePage, setActivePage] = useState<Page | null>(null);
    const [mobileNavExpanded, setMobileNavExpanded] = useState(false);

    const [expandProgress, setExpandProgress] = useState(1);

    const previousScrollY = useRef(0);
    const previousScrollTime = useRef(0);
    const previousVelocity = useRef(0);
    const expandProgressRef = useRef(1);

    const compact = scrolled && expandProgress < 0.4 && !mobileNavExpanded;

    useEffect(() => {
        const EXPAND_DISTANCE = 140;
        const COMPACT_DISTANCE = 100;
        const ACCELERATION_THRESHOLD = 0.015;

        const handleScroll = () => {
            if (ignoreScrollRef.current) {
                previousScrollY.current = window.scrollY;
                previousScrollTime.current = performance.now();
                previousVelocity.current = 0;
                return;
            }

            const currentY = window.scrollY;
            const currentTime = performance.now();

            const delta = currentY - previousScrollY.current;
            const elapsed = Math.max(currentTime - previousScrollTime.current, 1);

            const velocity = delta / elapsed;
            const acceleration =
                (velocity - previousVelocity.current) / elapsed;

            let nextProgress = expandProgressRef.current;

            if (Math.abs(acceleration) > ACCELERATION_THRESHOLD) {
                nextProgress = delta > 0 ? 0 : 1;
            } else if (delta < 0) {
                // Scrolling up: expand navbar
                nextProgress += Math.abs(delta) / EXPAND_DISTANCE;
            } else if (delta > 0) {
                // Scrolling down: compact navbar
                nextProgress -= delta / COMPACT_DISTANCE;
                setMobileNavExpanded(false);
            }

            nextProgress = Math.max(0, Math.min(1, nextProgress));

            const wasCompact =
                expandProgressRef.current < 0.4 && !mobileNavExpanded;

            const willBeCompact =
                nextProgress < 0.4 && !mobileNavExpanded;

            // Prevent layout-induced scroll events from affecting the animation.
            if (wasCompact !== willBeCompact) {
                ignoreScrollRef.current = true;

                window.setTimeout(() => {
                    previousScrollY.current = window.scrollY;
                    previousScrollTime.current = performance.now();
                    previousVelocity.current = 0;
                    ignoreScrollRef.current = false;
                }, 180);
            }

            expandProgressRef.current = nextProgress;
            setExpandProgress(nextProgress);

            previousScrollY.current = currentY;
            previousScrollTime.current = currentTime;
            previousVelocity.current = velocity;
        };

        previousScrollY.current = window.scrollY;
        previousScrollTime.current = performance.now();
        previousVelocity.current = 0;

        window.addEventListener("scroll", handleScroll, {
            passive: true,
        });

        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    useEffect(() => {
        const sectionPages = pages.filter(
            page => page.section
        );

        // Handle regular pages and section-based routes
        if (pathname !== "/") {
            const currentPage = pages
                .filter(page => {
                    const route = page.section
                        ? `/${page.section}`
                        : page.href;

                    return (
                        route !== "/" &&
                        (pathname === route || pathname.startsWith(`${route}/`))
                    );
                })
                .sort((a, b) => {
                    const routeA = a.section ? `/${a.section}` : a.href;
                    const routeB = b.section ? `/${b.section}` : b.href;

                    return routeB.length - routeA.length;
                })[0];

            setActivePage(currentPage ?? null);
            return;
        }

        const updateActivePage = () => {
            const referenceY = window.innerHeight * 0.35;

            const sections = sectionPages
                .map(page => {
                    const element = document.getElementById(page.section!);

                    if (!element) return null;

                    return {
                        page,
                        top: element.getBoundingClientRect().top,
                    };
                })
                .filter(item => item !== null)
                .sort((a, b) => a.top - b.top);

            if (sections.length === 0) {
                setActivePage(null);
                return;
            }

            // Find the last section whose top has passed the reference point
            const currentSection = [...sections]
                .reverse()
                .find(section => section.top <= referenceY);

            setActivePage(
                currentSection?.page ?? sections[0].page
            );
        };

        updateActivePage();

        window.addEventListener("scroll", updateActivePage, {
            passive: true,
        });

        window.addEventListener("resize", updateActivePage);

        return () => {
            window.removeEventListener("scroll", updateActivePage);
            window.removeEventListener("resize", updateActivePage);
        };
    }, [pathname, visiblePages]);

    const displayPage = activePage ?? pages[0];

    const [showActiveName, setShowActiveName] = useState(false);

    useEffect(() => {
        setShowActiveName(false);

        if (!compact) return;

        const timeout = setTimeout(() => {
            setShowActiveName(true);
        }, 100); // Match navbar shrink duration

        return () => clearTimeout(timeout);
    }, [compact, activePage]);

    return (
        <>
            <header 
                className={`
                    fixed top-4 left-1/2 -translate-x-1/2 z-50
                    w-[calc(100%-2rem)] lg:w-fit
                    max-w-full

                    rounded-full
                    liquid-glass

                    transition-all duration-150 ease-out
                    ${visible
                        ? "opacity-100 translate-y-0"
                        : "opacity-0 -translate-y-4 pointer-events-none"
                    }
                `}
            >

                {/* Desktop navbar */}
                <div className="
                    hidden lg:flex
                    items-center justify-between
                    gap-10
                    px-6 py-3
                    text-base
                    whitespace-nowrap
                ">
                    <div
                        onClick={handleHomeClick}
                        className="
                            cursor-pointer
                            transition-transform 
                            duration-(--transition-duration)
                            hover:scale-105
                        "
                    >
                        Luca Mawyin
                    </div>
                    <div className="flex gap-[clamp(0.75rem,2vw,2rem)]">
                        {visiblePages
                            .filter((page) => !page.mobile && page.show)
                            .map((page) => {
                                const Icon = getPageIcon(page.title);

                                return (
                                    <div
                                        key={page.title}
                                        onClick={(e) => handleClick(e, page)}
                                        rel={page.newTab ? "noopener noreferrer" : undefined}
                                        className="
                                            cursor-pointer
                                            group
                                            flex
                                            items-center
                                            gap-1.5
                                            text-muted-foreground
                                            transition-colors
                                            duration-200
                                            hover:text-foreground
                                        "
                                    >
                                        <Icon
                                            size={16}
                                            strokeWidth={1.75}
                                            className="
                                                shrink-0
                                                transition-transform
                                                duration-200
                                                group-hover:-translate-y-0.5
                                            "
                                        />
                                        <span className="mt-0.5">
                                            {capitalizeNamesAndTitles(page.title)}
                                        </span>
                                    </div>
                                );
                            })
                        }              
                    </div>

                </div>

                {/* Mobile name + social links */}
                <div className="
                    flex lg:hidden
                    items-center justify-between
                    gap-3
                    px-4 py-3
                ">
                    <div
                        aria-label="Go to homepage"
                        className="
                            cursor-pointer
                            group 
                            flex 
                            shrink-0 
                            items-center 
                            gap-2 
                            whitespace-nowrap 
                        "
                        onClick={handleHomeClick}
                    >
                        
                        <span className="
                            flex 
                            w-7 
                            h-7 
                            items-center 
                            justify-center 
                            squircle
                            pillow-black
                            pillow-hover-black
                            transition-all!
                            duration-200
                            group-hover:scale-110
                        ">
                            <img
                                src="/logo.svg"
                                alt="logo"
                            />
                        </span>

                        {/* Name */}
                        <span
                            className="
                                mt-0.5
                                hidden 
                                min-[380px]:inline
                                transition-transform
                                duration-200
                                group-hover:translate-x-1
                            "
                        >
                            Luca Mawyin
                        </span>
                    </div>
                    
                    {props.links.length > 0 && (
                        <div className="flex items-center gap-6">
                            {props.links.map((link) => (
                                <a
                                    key={link.title}
                                    href={link.url}
                                    aria-label={link.title}
                                    target={link.url.startsWith("mailto:") ? undefined : "_blank"}
                                    rel={link.url.startsWith("mailto:") ? undefined : "noopener noreferrer"}
                                    className="transition-transform duration-200 hover:scale-110"
                                >
                                    <span className="
                                        flex 
                                        w-7 
                                        h-7 
                                        items-center 
                                        justify-center 
                                        bg-black 
                                        squircle
                                        pillow-black
                                        pillow-hover-black
                                    ">
                                        <Icon
                                            icon={getIcon(link.url)}
                                            width={18}
                                            height={18}
                                            color="white"
                                        />
                                    </span>
                                </a>
                            ))}
                        </div>                        
                    )}

                </div>
            </header>   

            {/* Desktop social links pill */}
            {props.links.length > 0 && (
                <div
                    className={`
                        hidden 
                        lg:flex
                        fixed 
                        top-18 
                        left-1/2
                        -translate-x-1/2 z-40

                        items-center 
                        gap-6
                        px-4 
                        py-2

                        rounded-full
                        liquid-glass

                        transition-all 
                        duration-150 
                        ease-out

                        ${visible
                            ? "opacity-100 translate-y-0"
                            : "opacity-0 -translate-y-2 pointer-events-none"
                        }
                    `}
                >
                    {props.links.map((link) => (
                        <a
                            key={link.title}
                            href={link.url}
                            aria-label={link.title}
                            target={link.url.startsWith("mailto:") ? undefined : "_blank"}
                            rel={link.url.startsWith("mailto:") ? undefined : "noopener noreferrer"}
                            className="transition-transform duration-200 hover:scale-110"
                        >
                            <span className="
                                flex 
                                w-7 
                                h-7 
                                items-center 
                                justify-center 
                                bg-black 
                                squircle
                                pillow-black
                                pillow-hover-black
                            ">
                                <Icon
                                    icon={getIcon(link.url)}
                                    width={18}
                                    height={18}
                                    color="white"
                                />
                            </span>
                        </a>
                    ))}
                </div>                
            )}


            <div
                className={`
                    flex
                    flex-col
                    min-h-screen
                    transition-[padding] 
                    duration-150

                    ${visible ? (compact ? "pb-10 lg:pb-0" : "pb-20 lg:pb-0") : "pb-0"}
                `}
            >
                {props.children}
            </div>

            <header
                ref={bottomMenuRef}
                className={`
                    block 
                    lg:hidden 
                    fixed 
                    ${compact ? "bottom-2" : "bottom-6"}
                    
                    left-1/2 
                    -translate-x-1/2 
                    z-50
                    w-fit 
                    max-w-[calc(100vw-2rem)]
                    transition-all 
                    duration-150 
                    ease-out
                    ${visible
                        ? `
                            opacity-100 
                            translate-y-0
                        `
                        : `
                            opacity-0
                            translate-y-4 
                            pointer-events-none
                        `
                    }
                `}
            >
                <nav
                    className={`
                        relative
                        liquid-glass
                        ${compact ? "compact" : ""}
                        rounded-full
                        flex
                        items-center
                        justify-center
                        overflow-hidden
                        transition-all
                        duration-300
                        ease-[cubic-bezier(0.22,1,0.36,1)]

                        h-14
                    `}
                    style={{
                        height: `${36 + expandProgress * 20}px`,
                        padding: `${2 + expandProgress * 6}px`,
                    }}
                >
                    {/* PUBLIC LINKS */}
                    {!compact && visiblePages
                        .filter(page => page.show && !page.requireLogin)
                        .map(page => {
                            const PageIcon = getPageIcon(page.title);

                            return (
                                <div
                                    key={page.title}
                                    className="
                                        shrink-0
                                        overflow-hidden
                                    "
                                    style={{
                                        width: `${40 * expandProgress}px`,
                                        flexBasis: `${40 * expandProgress}px`,
                                        opacity: expandProgress,
                                    }}
                                >
                                    <button
                                        type="button"
                                        aria-label={capitalizeNamesAndTitles(page.title)}
                                        onClick={(e) => handleClick(e, page)}
                                        tabIndex={compact ? -1 : 0}
                                        className="
                                            flex
                                            w-10
                                            h-10
                                            shrink-0
                                            items-center
                                            justify-center
                                            rounded-full
                                            hover:bg-gray-100/40
                                        "
                                    >
                                        <PageIcon size={20} strokeWidth={1.75} />
                                    </button>
                                </div>
                            );
                        })
                    }

                    {/* LOGIN MENU */}
                    {props.isLoggedIn && !compact && visiblePages.some(
                        page => page.show && page.requireLogin
                    ) && (
                        <button
                            type="button"
                            aria-label="Open floating navigation menu"
                            aria-expanded={bottomMenuOpen}
                            onClick={() => setBottomMenuOpen(prev => !prev)}
                            className="
                                flex
                                shrink-0
                                items-center
                                justify-center
                                w-10 h-10
                                rounded-full
                                hover:bg-gray-100/40
                            "
                        >
                            {bottomMenuOpen
                                ? <X size={21} />
                                : <Menu size={21} />
                            }
                        </button>
                    )}

                    {/* ACTIVE SECTION */}
                    {compact && (
                        <button
                            type="button"
                            onClick={() => {
                                const isAtBottom =
                                    window.innerHeight + window.scrollY >=
                                    document.documentElement.scrollHeight - 2;

                                // Ignore layout induced scroll events while expanding
                                ignoreScrollRef.current = true;

                                if (isAtBottom) {
                                    window.scrollBy({
                                        top: -10,
                                        behavior: "smooth",
                                    });
                                }

                                setMobileNavExpanded(true);
                                expandProgressRef.current = 1;
                                setExpandProgress(1);

                                // Re enable scroll handling after padding transition
                                window.setTimeout(() => {
                                    previousScrollY.current = window.scrollY;
                                    previousScrollTime.current = performance.now();
                                    previousVelocity.current = 0;
                                    ignoreScrollRef.current = false;
                                }, 250);
                            }}
                            aria-label={`Expand navigation. Current page: ${capitalizeNamesAndTitles(displayPage.title)}`}
                            className="
                                flex
                                shrink-0
                                items-center
                                justify-center
                                gap-2
                                h-8
                                px-3
                                rounded-full
                                whitespace-nowrap
                                transition-[height,padding]
                                duration-300
                            "
                        >
                            {(() => {
                                const ActiveIcon = getPageIcon(displayPage.title);

                                return (
                                    <ActiveIcon
                                        size={16}
                                        strokeWidth={1.75}
                                    />
                                );
                            })()}

                            <span
                                className={`
                                    text-sm
                                    font-medium
                                    whitespace-nowrap
                                    transition-all
                                    duration-200
                                    ${showActiveName
                                        ? "opacity-100 translate-x-0"
                                        : "opacity-0 translate-x-1"
                                    }
                                `}
                            >
                                {capitalizeNamesAndTitles(displayPage.title)}
                            </span>
                        </button>
                    )}
                </nav>

                {/* EXPANDABLE MENU */}
                {props.isLoggedIn && visiblePages.some(
                    (page) => page.show && page.requireLogin
                ) && (
                    <div
                        className={`
                            liquid-glass
                            absolute
                            bottom-full
                            mb-3
                            min-w-48
                            rounded-2xl
                            flex flex-col
                            gap-1
                            p-3
                            origin-bottom-right
                            transition-all duration-200
                            right-0
                            ${
                                bottomMenuOpen
                                    ? "translate-y-0 scale-100 opacity-100 pointer-events-auto"
                                    : "translate-y-2 scale-95 opacity-0 pointer-events-none"
                            }
                        `}
                    >
                        {visiblePages
                            .filter((page) => page.show && page.requireLogin)
                            .map((page) => {

                                const Icon = getPageIcon(page.title);

                                return (
                                    <div
                                        key={page.title}
                                        rel={page.newTab ? "noopener noreferrer" : undefined}
                                        onClick={(e) => {
                                            setBottomMenuOpen(false);
                                            handleClick(e, page);
                                        }}
                                        className="
                                            group
                                            cursor-pointer
                                            flex 
                                            items-center 
                                            gap-3
                                            rounded-xl 
                                            px-3 
                                            py-2
                                            transition-all 
                                            duration-200
                                            hover:bg-gray-100/40
                                        "
                                    >
                                        <Icon 
                                            size={18} 
                                            strokeWidth={1.75} 
                                            className="
                                                transition-transform
                                                duration-200
                                                group-hover:scale-(--link-scale)
                                            "   
                                            />
                                        <span className="
                                            whitespace-nowrap
                                            transition-transform
                                            duration-200
                                            group-hover:translate-x-1
                                        ">
                                            {capitalizeNamesAndTitles(page.title)}
                                        </span>
                                    </div>
                                );
                            })}
                    </div>
                )}
            </header>
        </>


    );
}