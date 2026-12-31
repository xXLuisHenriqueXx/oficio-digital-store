export interface FieldError {
  field: string;
  message: string;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly fields: FieldError[];

  constructor(message: string, status: number, code: string, fields: FieldError[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
    fields?: FieldError[];
  };
}

export const API_BASE_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3001').replace(
  /\/+$/,
  '',
);

const TOKEN_STORAGE_KEY = 'oficio_digital_token';

type UnauthorizedListener = () => void;
const unauthorizedListeners = new Set<UnauthorizedListener>();

export function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string): void {
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // storage indisponível em contextos restritos
  }
}

export function clearStoredToken(): void {
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // storage indisponível em contextos restritos
  }
}

export function subscribeUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

function notifyUnauthorized(): void {
  for (const listener of unauthorizedListeners) {
    listener();
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH';
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  skipAuth?: boolean;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const token = options.skipAuth ? null : getStoredToken();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new ApiError(
      'Não foi possível conectar ao servidor. Verifique se a API está ativa e tente novamente.',
      0,
      'NETWORK_ERROR',
    );
  }

  const rawText = await response.text();
  let parsed: unknown = null;

  if (rawText) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && token && !options.skipAuth) {
      clearStoredToken();
      notifyUnauthorized();
    }

    const errorBody = (parsed as ApiErrorPayload | null)?.error;
    throw new ApiError(
      errorBody?.message ?? 'Não foi possível concluir a solicitação.',
      response.status,
      errorBody?.code ?? 'HTTP_ERROR',
      errorBody?.fields ?? [],
    );
  }

  return parsed as T;
}

export async function apiDownloadFile(
  path: string,
  headers: Record<string, string>,
  fallbackFilename: string,
): Promise<{ blob: Blob; filename: string }> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'GET',
      headers,
    });
  } catch {
    throw new ApiError(
      'Não foi possível conectar ao servidor para baixar o arquivo.',
      0,
      'NETWORK_ERROR',
    );
  }

  if (!response.ok) {
    let errorBody: ApiErrorPayload['error'];
    try {
      const parsed = (await response.json()) as ApiErrorPayload;
      errorBody = parsed.error;
    } catch {
      errorBody = undefined;
    }

    throw new ApiError(
      errorBody?.message ?? 'Não foi possível baixar o arquivo de acesso.',
      response.status,
      errorBody?.code ?? 'HTTP_ERROR',
    );
  }

  const disposition = response.headers.get('content-disposition') ?? '';
  const match = disposition.match(/filename="?([^";]+)"?/i);
  const filename = match?.[1] ?? fallbackFilename;
  const blob = await response.blob();

  return { blob, filename };
}
