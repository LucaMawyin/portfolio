"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RefreshCw, Home, AlertTriangle } from "lucide-react";

export default function GlobalError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        console.error("Global application error:", error);
    }, [error]);

    return (
        <html lang="en">
            <body className="
                flex
                min-h-dvh
                flex-col
                bg-slate-100
                text-black
            ">
                <main className="
                    flex
                    min-h-[80vh]
                    w-full
                    flex-col
                    items-center
                    justify-center
                    gap-8
                    px-6
                    py-16
                    text-center
                    text-black
                ">
                    <div className="flex flex-col items-center gap-5">
                        <div className="
                            flex
                            h-16
                            w-16
                            items-center
                            justify-center
                            rounded-2xl
                            text-white
                            squircle
                            pillow-black
                        ">
                            <AlertTriangle size={28} />
                        </div>

                        <div className="space-y-3">
                            <h1 className="
                                text-7xl
                                font-bold
                                tracking-tight
                                sm:text-8xl
                            ">
                                500
                            </h1>

                            <h2 className="text-2xl font-semibold">
                                Something Went Wrong
                            </h2>
                        </div>

                        <p className="
                            max-w-md
                            text-sm
                            leading-relaxed
                            text-slate-500
                            sm:text-base
                        ">
                            An unexpected error occurred while loading this page.
                            Please try again, or return to the home page.
                        </p>
                    </div>

                    <div className="
                        flex
                        flex-col
                        items-center
                        gap-3
                        sm:flex-row
                    ">
                        <button
                            onClick={reset}
                            className="
                                inline-flex
                                items-center
                                justify-center
                                gap-2
                                rounded-xl
                                px-6
                                py-3
                                text-sm
                                font-semibold
                                text-white
                                transition
                                pillow-black
                                pillow-hover-black
                                cursor-pointer
                            "
                        >
                            <RefreshCw size={16} />
                            Try Again
                        </button>

                        <Link
                            href="/"
                            className="
                                inline-flex
                                items-center
                                justify-center
                                gap-2
                                rounded-xl
                                px-6
                                py-3
                                text-sm
                                font-medium
                                transition
                                pillow
                                pillow-hover
                                shadow-[0_4px_10px_rgba(0,0,0,0.08),0_-1px_3px_rgba(0,0,0,0.04)]
                            "
                        >
                            <Home size={16} />
                            Back to Home
                        </Link>
                    </div>

                    {error.digest && (
                        <p className="text-xs text-slate-400">
                            Error reference: {error.digest}
                        </p>
                    )}
                </main>
            </body>
        </html>
    );
}