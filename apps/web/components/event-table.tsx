import { ReactNode } from 'react';

interface Column<T> {
  header: string;
  render: (row: T) => ReactNode;
  className?: string;
}

interface EventTableProps<T> {
  data: T[];
  columns: Column<T>[];
  emptyMessage: string;
}

export function EventTable<T>({ data, columns, emptyMessage }: EventTableProps<T>) {
  if (!data.length) {
    return <p className="text-sm text-muted-foreground">{emptyMessage}</p>;
  }

  return (
    <div className="table-scroll">
      <table className="min-w-full divide-y divide-border text-sm">
        <thead>
          <tr className="text-left text-xs uppercase text-muted-foreground">
            {columns.map((column) => (
              <th key={column.header} className={column.className ? column.className : 'px-3 py-2 font-medium'}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, index) => (
            <tr key={index} className="border-b last:border-0">
              {columns.map((column) => (
                <td key={column.header} className={column.className ? column.className : 'px-3 py-2'}>
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
