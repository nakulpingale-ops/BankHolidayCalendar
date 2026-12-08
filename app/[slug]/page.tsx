import { notFound } from "next/navigation";
import { Metadata } from "next";
import { INDIAN_STATES, slugToState, stateToSlug } from "@/lib/constants";
import { StateCalendarView } from "@/components/StateCalendarView";

import { getCombinedHolidays, CsvHolidayRow, fetchHolidaysCsv } from "@/src/lib/holidays";

const BASE_URL = "https://bankholidaycalendar.com";
const SUPPORTED_YEARS = [2026, 2027] as const;

function parseCalendarSlug(slug: string): { stateSlug: string; year: number } | null {
    const match = slug.match(/^(.*)-bank-holiday-(2026|2027)$/);
    if (!match) return null;
    return { stateSlug: match[1], year: Number(match[2]) };
}

// Helper to load holidays server-side for Metadata
async function getHolidayMetadata(stateName: string, csvData: CsvHolidayRow[], year: number) {
    try {
        // Use standard merger to get accurate counts (weekends + 2nd/4th sats + csv dates)
        const holidays = getCombinedHolidays(csvData, stateName, year);

        // Count: Total closed days
        const holidayCount = holidays.length;

        // Top 3 distinct names for Description (exclude "Second Saturday"/"Fourth Saturday" to be more descriptive)
        const topHolidays = holidays
            .filter(h => h.type === "National" || h.type === "State")
            .map(h => h.name)
            // Dedupe names
            .filter((value, index, self) => self.indexOf(value) === index)
            .slice(0, 3);

        return { holidayCount, topHolidays };
    } catch (e) {
        console.error("Error generating metadata:", e);
        return { holidayCount: 0, topHolidays: [] };
    }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
    const { slug } = await params;

    const parsed = parseCalendarSlug(slug);
    if (!parsed) {
        return {};
    }

    const { stateSlug, year } = parsed;
    let stateName = "All States";
    const potentialName = slugToState(stateSlug);

    if (stateSlug !== "all" && potentialName) {
        stateName = potentialName;
    }

    // Load Data
    const csvData = await fetchHolidaysCsv();

    // Fetch data-driven counts
    const { holidayCount } = await getHolidayMetadata(stateName, csvData, year);

    const title = stateName === "All States"
        ? `Official Bank Holiday Calendar ${year} - All India State-wise List`
        : `${stateName} Bank Holidays ${year}: Official List & Calendar`;

    const description = stateName === "All States"
        ? `Official Bank Holiday Calendar ${year} for all Indian States/UTs. Check bank open/closed status, RBI 2nd/4th Saturday closures, and festival holidays.`
        : `${stateName} Bank Holidays ${year}: ${holidayCount}+ official closures incl. national/state holidays and RBI 2nd/4th Saturdays. View month-wise list + calendar.`;

    // Canonical strictly based on slug
    const canonicalUrl = `${BASE_URL}/${slug}`;

    return {
        title,
        description,
        alternates: {
            canonical: canonicalUrl,
        },
        openGraph: {
            title,
            description,
            url: canonicalUrl,
            type: "website",
        },
        twitter: {
            card: "summary_large_image",
            title,
            description,
        }
    };
}

export async function generateStaticParams() {
    return SUPPORTED_YEARS.flatMap((year) => [
        { slug: `all-bank-holiday-${year}` },
        ...INDIAN_STATES.map((state) => ({
            slug: `${stateToSlug(state)}-bank-holiday-${year}`,
        })),
    ]);
}

import { buildBreadcrumbList, buildFAQPage, buildHolidayDataset } from "@/src/lib/schema";
import { FAQ_DATA } from "@/components/FaqSection";

export default async function StateCalendarPage({ params }: { params: Promise<{ slug: string }> }) {
    const resolvedParams = await params;
    const slugParam = resolvedParams.slug;

    // Validation check
    const parsed = parseCalendarSlug(slugParam);
    if (!parsed) {
        notFound();
    }

    const { stateSlug, year } = parsed;
    let initialStateName = "All States/UTs";

    if (stateSlug !== "all") {
        const potentialName = slugToState(stateSlug);
        if (potentialName) {
            initialStateName = potentialName;
        } else {
            notFound();
        }
    }

    // Load Data
    const csvData = await fetchHolidaysCsv();

    // --- Schema Generation ---
    const { holidayCount } = await getHolidayMetadata(initialStateName, csvData, year);
    const canonicalUrl = `${BASE_URL}/${slugParam}`;
    const description = initialStateName === "All States/UTs"
        ? `Official Bank Holiday Calendar ${year} for all Indian States/UTs.`
        : `${initialStateName} Bank Holidays ${year}: ${holidayCount}+ official closures incl. national/state holidays and RBI 2nd/4th Saturdays.`;

    const breadcrumbSchema = buildBreadcrumbList([
        { name: "Home", item: BASE_URL },
        { name: initialStateName, item: canonicalUrl },
        { name: `${year} Calendar`, item: canonicalUrl } // Self reference for simplified trail
    ]);

    const datasetSchema = buildHolidayDataset({
        stateName: initialStateName,
        year,
        canonicalUrl,
        holidayCount,
        description
    });

    const faqSchema = buildFAQPage(FAQ_DATA);

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(datasetSchema) }}
            />
            {faqSchema && (
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
                />
            )}
            <StateCalendarView
                slug={slugParam}
                initialStateName={initialStateName}
                initialHolidays={csvData}
                year={year}
            />
        </>
    );
}
