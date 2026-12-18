
import { NextResponse } from "next/server";

import { auth } from "../../../auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    // 1. Verify the user's session
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { message: "You must be logged in to view analytics." },
        { status: 401 }
      );
    }

    // 2. Retrieve URLs belonging to this user
    const urls = await prisma.url.findMany({
      where: {
        userId: session.user.id,
      },
      orderBy: {
        clicks: "desc",
      },
      select: {
        id: true,
        originalUrl: true,
        shortCode: true,
        clicks: true,
        createdAt: true,
      },
    });

    // 3. Calculate summary metrics
    const totalUrls = urls.length;

    const totalClicks = urls.reduce(
      (total, url) => total + url.clicks,
      0
    );

    const averageClicks =
      totalUrls > 0
        ? Number((totalClicks / totalUrls).toFixed(2))
        : 0;

    const mostPopularUrl =
      urls.length > 0 && urls[0].clicks > 0
        ? urls[0]
        : null;

    // 4. Define the last seven UTC calendar days
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const startDate = new Date(today);
    startDate.setUTCDate(startDate.getUTCDate() - 6);

    // 5. Retrieve click events for this user's URLs
    const clickEvents = await prisma.clickEvent.findMany({
      where: {
        clickedAt: {
          gte: startDate,
        },
        url: {
          is: {
            userId: session.user.id,
          },
        },
      },
      select: {
        clickedAt: true,
      },
    });

    // 6. Initialize all seven days with zero clicks
    const dailyClickMap = new Map<string, number>();

    for (let i = 0; i < 7; i++) {
      const date = new Date(startDate);
      date.setUTCDate(date.getUTCDate() + i);

      const dateKey = date.toISOString().slice(0, 10);

      dailyClickMap.set(dateKey, 0);
    }

    // 7. Count clicks for each day
    for (const event of clickEvents) {
      const dateKey = event.clickedAt
        .toISOString()
        .slice(0, 10);

      dailyClickMap.set(
        dateKey,
        (dailyClickMap.get(dateKey) ?? 0) + 1
      );
    }

    const dailyClicks = Array.from(
      dailyClickMap,
      ([date, clicks]) => ({
        date,
        clicks,
      })
    );

    // 8. Return analytics
    return NextResponse.json({
      summary: {
        totalUrls,
        totalClicks,
        averageClicks,
        mostPopularUrl,
      },
      dailyClicks,
      urls,
    });
  } catch (error) {
    console.error("Analytics retrieval error:", error);

    return NextResponse.json(
      { message: "Something went wrong while retrieving analytics." },
      { status: 500 }
    );
  }
}
