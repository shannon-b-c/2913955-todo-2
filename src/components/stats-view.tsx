"use client";

import { Sidebar } from "./sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Stats } from "@/lib/dal";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell,
} from "recharts";

interface StatsViewProps {
  stats: Stats;
  taskCount: number;
  archivedCount: number;
}

export function StatsView({ stats, taskCount, archivedCount }: StatsViewProps) {
  const isEmpty = stats.totalTasks === 0;

  return (
    <div className="flex min-h-screen">
      <Sidebar activeView="stats" taskCount={taskCount} archivedCount={archivedCount} />

      <main className="flex-1 p-6 max-w-4xl">
        <h2 className="text-xl font-semibold mb-1">Statistics</h2>
        <p className="text-sm text-muted-foreground mb-6">
          {stats.totalTasks} tasks · {stats.completedTasks} completed
        </p>

        {isEmpty ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="text-muted-foreground/40 mb-4"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>
            <p className="text-muted-foreground">No data yet. Complete some tasks to see statistics!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Streaks */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Streaks</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-8">
                  <div>
                    <div className="text-3xl font-bold text-primary">{stats.streak.current}</div>
                    <div className="text-xs text-muted-foreground">Current streak</div>
                  </div>
                  <div>
                    <div className="text-3xl font-bold">{stats.streak.longest}</div>
                    <div className="text-xs text-muted-foreground">Longest streak</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Summary */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Overview</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-8">
                  <div>
                    <div className="text-3xl font-bold">{stats.totalTasks}</div>
                    <div className="text-xs text-muted-foreground">Total tasks</div>
                  </div>
                  <div>
                    <div className="text-3xl font-bold text-green-600">{stats.completedTasks}</div>
                    <div className="text-xs text-muted-foreground">Completed</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Completion over time */}
            {stats.completionOverTime.length > 0 && (
              <Card className="md:col-span-2">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Completion over time</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={stats.completionOverTime}>
                        <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                        <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                        <Tooltip />
                        <Area type="monotone" dataKey="count" stroke="oklch(0.55 0.18 285)" fill="oklch(0.55 0.18 285 / 0.15)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Activity heatmap */}
            {stats.heatmap.length > 0 && (
              <Card className="md:col-span-2">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Activity (last 90 days)</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={[...stats.heatmap].reverse()}>
                        <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                        <XAxis dataKey="date" tick={{ fontSize: 9 }} interval="preserveStartEnd" />
                        <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                        <Tooltip />
                        <Bar dataKey="count" fill="oklch(0.55 0.18 285)" radius={[2, 2, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Topic breakdown */}
            {stats.topicBreakdown.length > 0 && (
              <Card className="md:col-span-2">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">By topic</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {stats.topicBreakdown.map((topic) => (
                      <div key={topic.topic}>
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-medium">{topic.topic}</span>
                          <span className="text-muted-foreground">{topic.completed}/{topic.total} ({topic.percent}%)</span>
                        </div>
                        <div className="h-2 bg-muted rounded-full overflow-hidden">
                          <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${topic.percent}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
