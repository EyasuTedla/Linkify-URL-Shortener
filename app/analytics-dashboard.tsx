
"use client";

import { useEffect, useState } from "react";

interface AnalyticsUrl {
  id: string;
  shortCode: string;
  originalUrl: string;
  clicks: number;
}

interface DailyClick {
  date: string;
  clicks: number;
}

interface AnalyticsData {
  summary: {
    totalUrls: number;
    totalClicks: number;
    averageClicks: number;
    mostPopularUrl: AnalyticsUrl | null;
  };
  dailyClicks: DailyClick[];
  urls: AnalyticsUrl[];
}

export default function AnalyticsDashboard({
  refreshKey,
}: {
  refreshKey: number;
}) {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchAnalytics() {
      try {
        setError("");

        const response = await fetch("/api/analytics", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to retrieve analytics."
          );
        }

        setAnalytics(data);
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchAnalytics();
  }, [refreshKey]);

  if (loading) {
    return (
      <p className="text-sm text-gray-500">
        Loading analytics...
      </p>
    );
  }

  if (error) {
    return (
      <p className="text-sm text-red-500">{error}</p>
    );
  }

  if (!analytics) return null;

  const { summary, dailyClicks, urls } = analytics;

  const maxClicks = Math.max(
    ...dailyClicks.map((day) => day.clicks),
    1
  );

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">
          Analytics Overview
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          Track the performance of your shortened URLs.
        </p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border p-5">
          <p className="text-sm text-gray-500">Total URLs</p>
          <p className="mt-2 text-2xl font-bold">
            {summary.totalUrls}
          </p>
        </div>

        <div className="rounded-lg border p-5">
          <p className="text-sm text-gray-500">Total Clicks</p>
          <p className="mt-2 text-2xl font-bold">
            {summary.totalClicks}
          </p>
        </div>

        <div className="rounded-lg border p-5">
          <p className="text-sm text-gray-500">
            Average Clicks per URL
          </p>
          <p className="mt-2 text-2xl font-bold">
            {summary.averageClicks}
          </p>
        </div>

        <div className="rounded-lg border p-5">
          <p className="text-sm text-gray-500">
            Most Popular URL
          </p>
          <p className="mt-2 truncate text-lg font-bold">
            {summary.mostPopularUrl
              ? summary.mostPopularUrl.shortCode
              : "No clicks yet"}
          </p>
          {summary.mostPopularUrl && (
            <p className="mt-1 text-xs text-gray-500">
              {summary.mostPopularUrl.clicks} clicks
            </p>
          )}
        </div>
      </div>

      {/* Daily click activity */}
      <div className="rounded-lg border p-5">
        <h3 className="font-semibold">
          Click Activity — Last 7 Days
        </h3>

        <div className="mt-6 flex h-48 items-end justify-around gap-3 border-b">
          {dailyClicks.map((day) => {
            const height =
              (day.clicks / maxClicks) * 100;

            return (
              <div
                key={day.date}
                className="flex h-full flex-1 flex-col items-center justify-end gap-2"
              >
                <span className="text-xs text-gray-500">
                  {day.clicks}
                </span>

                <div
                  className="w-full max-w-12 rounded-t-md bg-blue-500"
                  style={{ height: `${height}%` }}
                  title={`${day.clicks} clicks`}
                />

                <span className="pb-2 text-xs text-gray-500">
                  {new Date(
                    `${day.date}T00:00:00Z`
                  ).toLocaleDateString("en-US", {
                    weekday: "short",
                    timeZone: "UTC",
                  })}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* URL performance table */}
      <div className="rounded-lg border p-5">
        <h3 className="font-semibold">
          URL Performance
        </h3>

        {urls.length === 0 ? (
          <p className="mt-4 text-sm text-gray-500">
            You haven't created any URLs yet.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[500px] text-left text-sm">
              <thead className="border-b bg-gray-50">
                <tr>
                  <th className="p-3 font-medium">
                    Short Code
                  </th>
                  <th className="p-3 font-medium">
                    Original URL
                  </th>
                  <th className="p-3 font-medium">
                    Clicks
                  </th>
                </tr>
              </thead>

              <tbody>
                {urls.map((url) => (
                  <tr key={url.id} className="border-b">
                    <td className="p-3 font-medium text-blue-600">
                      {url.shortCode}
                    </td>

                    <td className="max-w-[250px] truncate p-3">
                      {url.originalUrl}
                    </td>

                    <td className="p-3">{url.clicks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
