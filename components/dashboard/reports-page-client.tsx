"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { currency, formatDate, percentage } from "@/lib/utils";

type ReportColumn = {
  key: string;
  label: string;
  format?: "currency" | "date" | "percent" | "number";
};

type ReportRow = Record<string, string | number | null>;

type ReportSection = {
  id: string;
  title: string;
  description: string;
  dateField?: string;
  columns: ReportColumn[];
  rows: ReportRow[];
};

function formatCell(value: string | number | null | undefined, format?: ReportColumn["format"]) {
  if (value === null || value === undefined || value === "") {
    return "-";
  }

  if (typeof value === "number") {
    if (format === "currency") {
      return currency(value);
    }

    if (format === "percent") {
      return percentage(value);
    }

    return value.toLocaleString("en-US");
  }

  if (format === "date") {
    return formatDate(value);
  }

  return value;
}

function toCsv(columns: ReportColumn[], rows: ReportRow[]) {
  const escape = (value: string) => `"${value.replaceAll('"', '""')}"`;
  const header = columns.map((column) => escape(column.label)).join(",");
  const body = rows
    .map((row) =>
      columns
        .map((column) => escape(String(formatCell(row[column.key], column.format))))
        .join(",")
    )
    .join("\n");

  return `${header}\n${body}`;
}

export function ReportsPageClient({
  title,
  description,
  sections,
  defaultSectionId
}: {
  title: string;
  description: string;
  sections: ReportSection[];
  defaultSectionId?: string;
}) {
  const [selectedSectionId, setSelectedSectionId] = useState(defaultSectionId ?? sections[0]?.id ?? "");
  const [windowFilter, setWindowFilter] = useState<"all" | "30" | "90" | "180">("90");
  const selectedSection = sections.find((section) => section.id === selectedSectionId) ?? sections[0];

  const filteredRows = useMemo(() => {
    if (!selectedSection) {
      return [];
    }

    if (!selectedSection.dateField || windowFilter === "all") {
      return selectedSection.rows;
    }

    const days = Number(windowFilter);
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);

    return selectedSection.rows.filter((row) => {
      const rawValue = row[selectedSection.dateField!];
      if (typeof rawValue !== "string") {
        return true;
      }

      const date = new Date(rawValue);
      return !Number.isNaN(date.valueOf()) && date >= cutoff;
    });
  }, [selectedSection, windowFilter]);

  function handleExport() {
    if (!selectedSection) {
      return;
    }

    const csv = toCsv(selectedSection.columns, filteredRows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${selectedSection.id}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          {sections.map((section) => (
            <Button key={section.id} onClick={() => setSelectedSectionId(section.id)} type="button" variant={selectedSection?.id === section.id ? "default" : "outline"}>
              {section.title}
            </Button>
          ))}
        </CardContent>
      </Card>

      {selectedSection ? (
        <Card>
          <CardHeader className="gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <CardTitle>{selectedSection.title}</CardTitle>
              <CardDescription>{selectedSection.description}</CardDescription>
            </div>
            <div className="flex flex-wrap gap-3">
              {selectedSection.dateField ? (
                <label className="space-y-1 text-sm">
                  <span className="block font-medium">Window</span>
                  <select className="rounded-xl border bg-background px-3 py-2" onChange={(event) => setWindowFilter(event.target.value as "all" | "30" | "90" | "180")} value={windowFilter}>
                    <option value="30">Last 30 days</option>
                    <option value="90">Last 90 days</option>
                    <option value="180">Last 180 days</option>
                    <option value="all">All available</option>
                  </select>
                </label>
              ) : null}
              <div className="flex items-end">
                <Button onClick={handleExport} type="button" variant="outline">
                  <Download className="mr-2 h-4 w-4" />
                  Export CSV
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {filteredRows.length === 0 ? (
              <div className="rounded-2xl border p-4 text-sm text-muted-foreground">No rows match the current report filter.</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    {selectedSection.columns.map((column) => (
                      <TableHead key={column.key}>{column.label}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRows.map((row, index) => (
                    <TableRow key={`${selectedSection.id}-${index}`}>
                      {selectedSection.columns.map((column) => (
                        <TableCell key={column.key}>{formatCell(row[column.key], column.format)}</TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

