export interface BrowserFileHandle {
  kind?: "file";
  name: string;
  getFile(): Promise<File>;
  createWritable(): Promise<BrowserWritableFileStream>;
}

interface BrowserWritableFileStream {
  write(data: string): Promise<void>;
  close(): Promise<void>;
}

interface OpenFilePickerOptions {
  excludeAcceptAllOption?: boolean;
  multiple?: boolean;
  types?: Array<{
    description?: string;
    accept: Record<string, string[]>;
  }>;
}

interface SaveFilePickerOptions {
  excludeAcceptAllOption?: boolean;
  suggestedName?: string;
  types?: Array<{
    description?: string;
    accept: Record<string, string[]>;
  }>;
}

interface FilePickerWindow extends Window {
  showOpenFilePicker?: (options?: OpenFilePickerOptions) => Promise<BrowserFileHandle[]>;
  showSaveFilePicker?: (options?: SaveFilePickerOptions) => Promise<BrowserFileHandle>;
}

const PROJECT_FILE_PICKER_TYPES = [
  {
    description: "ECU Demo 工程文件",
    accept: {
      "application/json": [".ecu.json", ".json"],
    },
  },
];

export function supportsFileSystemAccess(): boolean {
  const pickerWindow = window as FilePickerWindow;
  return typeof pickerWindow.showOpenFilePicker === "function" && typeof pickerWindow.showSaveFilePicker === "function";
}

export async function openLocalProjectFile(): Promise<{ file: File; handle: BrowserFileHandle }> {
  const pickerWindow = window as FilePickerWindow;

  if (!pickerWindow.showOpenFilePicker) {
    throw new Error("当前环境不支持浏览器文件系统访问。");
  }

  const [handle] = await pickerWindow.showOpenFilePicker({
    multiple: false,
    excludeAcceptAllOption: false,
    types: PROJECT_FILE_PICKER_TYPES,
  });

  if (!handle) {
    throw new Error("没有选择文件。");
  }

  return {
    file: await handle.getFile(),
    handle,
  };
}

export async function saveLocalProjectFile(
  handle: BrowserFileHandle,
  contents: string,
): Promise<void> {
  const writable = await handle.createWritable();
  await writable.write(contents);
  await writable.close();
}

export async function saveLocalProjectFileAs(
  suggestedName: string,
  contents: string,
): Promise<BrowserFileHandle> {
  const pickerWindow = window as FilePickerWindow;

  if (!pickerWindow.showSaveFilePicker) {
    throw new Error("当前环境不支持浏览器文件系统访问。");
  }

  const handle = await pickerWindow.showSaveFilePicker({
    suggestedName,
    excludeAcceptAllOption: false,
    types: PROJECT_FILE_PICKER_TYPES,
  });

  await saveLocalProjectFile(handle, contents);
  return handle;
}

export function isUserCancelledFilePicker(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}
