const SHEETS_BASE_URL = 'https://sheets.googleapis.com/v4/spreadsheets';

export class SheetsApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'SheetsApiError';
    this.status = status;
  }
}

export interface SheetTabMeta {
  sheetId: number;
  title: string;
  index: number;
  rowCount: number;
  columnCount: number;
}

export interface SpreadsheetMeta {
  spreadsheetId: string;
  title: string;
  spreadsheetUrl: string;
  sheets: SheetTabMeta[];
}

export function extractSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Match full Google Sheets URL
  const urlMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (urlMatch?.[1]) {
    return urlMatch[1];
  }

  // Match raw ID (typical Google Sheet IDs are 25-60 URL-safe characters)
  if (/^[a-zA-Z0-9-_]{15,}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}

export function quoteSheetName(name: string): string {
  return `'${name.replace(/'/g, "''")}'`;
}

function columnIndexToLetter(index: number): string {
  let result = '';
  let n = index;
  while (n >= 0) {
    result = String.fromCharCode((n % 26) + 65) + result;
    n = Math.floor(n / 26) - 1;
  }
  return result;
}

async function apiRequest<T>(
  url: string,
  accessToken: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const payload = await res.json();
      if (payload?.error?.message) {
        message = payload.error.message;
      }
    } catch {
      // keep default status message
    }
    throw new SheetsApiError(message, res.status);
  }

  return res.json() as Promise<T>;
}

export async function fetchSpreadsheetMeta(
  spreadsheetId: string,
  accessToken: string
): Promise<SpreadsheetMeta> {
  const fields = encodeURIComponent(
    'spreadsheetId,spreadsheetUrl,properties.title,sheets(properties(sheetId,title,index,gridProperties(rowCount,columnCount)))'
  );
  const data = await apiRequest<{
    spreadsheetId: string;
    spreadsheetUrl?: string;
    properties?: { title?: string };
    sheets?: Array<{
      properties?: {
        sheetId?: number;
        title?: string;
        index?: number;
        gridProperties?: { rowCount?: number; columnCount?: number };
      };
    }>;
  }>(`${SHEETS_BASE_URL}/${encodeURIComponent(spreadsheetId)}?fields=${fields}`, accessToken);

  const sheets: SheetTabMeta[] = (data.sheets ?? [])
    .map((s, idx) => ({
      sheetId: s.properties?.sheetId ?? 0,
      title: s.properties?.title ?? `Sheet ${idx + 1}`,
      index: s.properties?.index ?? idx,
      rowCount: s.properties?.gridProperties?.rowCount ?? 0,
      columnCount: s.properties?.gridProperties?.columnCount ?? 0,
    }))
    .sort((a, b) => a.index - b.index);

  return {
    spreadsheetId: data.spreadsheetId,
    title: data.properties?.title ?? 'Untitled Spreadsheet',
    spreadsheetUrl:
      data.spreadsheetUrl ??
      `https://docs.google.com/spreadsheets/d/${data.spreadsheetId}/edit`,
    sheets,
  };
}

export async function fetchSheetValues(
  spreadsheetId: string,
  tabTitle: string,
  accessToken: string
): Promise<string[][]> {
  const range = encodeURIComponent(quoteSheetName(tabTitle));
  const data = await apiRequest<{ values?: string[][] }>(
    `${SHEETS_BASE_URL}/${encodeURIComponent(spreadsheetId)}/values/${range}?valueRenderOption=FORMATTED_VALUE`,
    accessToken
  );
  return data.values ?? [];
}

export async function createSpreadsheet(
  title: string,
  tabTitle: string,
  headers: string[],
  accessToken: string
): Promise<SpreadsheetMeta> {
  const cleanHeaders = headers.map((h) => h.trim()).filter(Boolean);
  const created = await apiRequest<{
    spreadsheetId: string;
    spreadsheetUrl?: string;
    properties?: { title?: string };
    sheets?: Array<{
      properties?: {
        sheetId?: number;
        title?: string;
        index?: number;
        gridProperties?: { rowCount?: number; columnCount?: number };
      };
    }>;
  }>(SHEETS_BASE_URL, accessToken, {
    method: 'POST',
    body: JSON.stringify({
      properties: { title: title.trim() },
      sheets: [
        {
          properties: {
            title: tabTitle.trim() || 'Sheet1',
            gridProperties: {
              frozenRowCount: cleanHeaders.length > 0 ? 1 : 0,
            },
          },
        },
      ],
    }),
  });

  const firstTab = created.sheets?.[0]?.properties?.title ?? tabTitle.trim() ?? 'Sheet1';
  if (cleanHeaders.length > 0) {
    const endCol = columnIndexToLetter(cleanHeaders.length - 1);
    const range = encodeURIComponent(`${quoteSheetName(firstTab)}!A1:${endCol}1`);
    await apiRequest(
      `${SHEETS_BASE_URL}/${encodeURIComponent(created.spreadsheetId)}/values/${range}?valueInputOption=USER_ENTERED`,
      accessToken,
      {
        method: 'PUT',
        body: JSON.stringify({ values: [cleanHeaders] }),
      }
    );
  }

  return fetchSpreadsheetMeta(created.spreadsheetId, accessToken);
}

export async function appendSheetRow(
  spreadsheetId: string,
  tabTitle: string,
  values: string[],
  accessToken: string
): Promise<void> {
  const range = encodeURIComponent(quoteSheetName(tabTitle));
  await apiRequest(
    `${SHEETS_BASE_URL}/${encodeURIComponent(spreadsheetId)}/values/${range}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({ values: [values] }),
    }
  );
}

export async function updateSheetRow(
  spreadsheetId: string,
  tabTitle: string,
  rowNumber1Based: number,
  values: string[],
  accessToken: string
): Promise<void> {
  const endCol = columnIndexToLetter(Math.max(values.length - 1, 0));
  const range = encodeURIComponent(
    `${quoteSheetName(tabTitle)}!A${rowNumber1Based}:${endCol}${rowNumber1Based}`
  );
  await apiRequest(
    `${SHEETS_BASE_URL}/${encodeURIComponent(spreadsheetId)}/values/${range}?valueInputOption=USER_ENTERED`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({ values: [values] }),
    }
  );
}

export async function deleteSheetRow(
  spreadsheetId: string,
  sheetId: number,
  rowIndex0Based: number,
  accessToken: string
): Promise<void> {
  await apiRequest(
    `${SHEETS_BASE_URL}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId,
                dimension: 'ROWS',
                startIndex: rowIndex0Based,
                endIndex: rowIndex0Based + 1,
              },
            },
          },
        ],
      }),
    }
  );
}

export function rowsToCsv(headers: string[], rows: string[][]): string {
  const escapeCell = (cell: string) => {
    const str = cell ?? '';
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const lines = [headers, ...rows].map((row) => row.map(escapeCell).join(','));
  return lines.join('\n');
}
