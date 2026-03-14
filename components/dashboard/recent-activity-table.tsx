import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { currency, formatDate, percentage } from "@/lib/utils";

type Column = {
  key: string;
  label: string;
  format?: "currency" | "date" | "percent" | "number";
};

type Row = Record<string, string | number | null>;

function formatCell(value: string | number | null | undefined, format?: Column["format"]) {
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

export function RecentActivityTable({
  title,
  description,
  columns,
  rows,
  emptyState
}: {
  title: string;
  description: string;
  columns: Column[];
  rows: Row[];
  emptyState: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <div className="rounded-2xl border p-4 text-sm text-muted-foreground">{emptyState}</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((column) => (
                  <TableHead key={column.key}>{column.label}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row, index) => (
                <TableRow key={`${title}-${index}`}>
                  {columns.map((column) => (
                    <TableCell key={column.key}>{formatCell(row[column.key], column.format)}</TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

