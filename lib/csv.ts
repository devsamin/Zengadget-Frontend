/** Saves CSV text returned by the API as a file. The BOM makes Excel read it as UTF-8. */
export function saveCsv(filename: string, csv: string) {
  const url = URL.createObjectURL(new Blob(["\ufeff", csv.replace(/^\ufeff/, "")], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
