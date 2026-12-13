import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Eraser,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Pilcrow,
  Quote,
  Redo2,
  Strikethrough,
  Underline,
  Undo2,
  Unlink,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { normalizeRichText, plainTextToHtml, sanitizeRichText } from "@/lib/richText";

interface RichTextEditorProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  dir?: "rtl" | "ltr";
  className?: string;
  disabled?: boolean;
  minHeight?: number;
}

type FormatState = {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  ul: boolean;
  ol: boolean;
  alignRight: boolean;
  alignCenter: boolean;
  alignLeft: boolean;
  alignFull: boolean;
  block: string;
};

const EMPTY_STATE: FormatState = {
  bold: false,
  italic: false,
  underline: false,
  strike: false,
  ul: false,
  ol: false,
  alignRight: false,
  alignCenter: false,
  alignLeft: false,
  alignFull: false,
  block: "",
};

const ToolButton = ({
  label,
  active = false,
  disabled = false,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    aria-pressed={active}
    disabled={disabled}
    // Keep the editor focused (and its selection intact) while pressing a tool.
    onMouseDown={(event) => event.preventDefault()}
    onClick={onClick}
    className={cn(
      "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors",
      "hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-40",
      active && "bg-primary/10 text-primary",
    )}
  >
    {children}
  </button>
);

const Divider = () => <span className="mx-0.5 h-5 w-px shrink-0 bg-border" aria-hidden />;

const RichTextEditor = ({
  id,
  value,
  onChange,
  placeholder = "اكتب هنا…",
  dir = "rtl",
  className,
  disabled = false,
  minHeight = 160,
}: RichTextEditorProps) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const [format, setFormat] = useState<FormatState>(EMPTY_STATE);
  const [isEmpty, setIsEmpty] = useState(!value);

  const syncEmpty = useCallback(() => {
    setIsEmpty(!(editorRef.current?.textContent || "").trim());
  }, []);

  const refreshState = useCallback(() => {
    const editor = editorRef.current;
    const selection = window.getSelection();
    if (!editor || !selection?.anchorNode || !editor.contains(selection.anchorNode)) return;

    const query = (command: string) => {
      try {
        return document.queryCommandState(command);
      } catch {
        return false;
      }
    };

    let block = "";
    try {
      block = String(document.queryCommandValue("formatBlock") || "")
        .toLowerCase()
        .replace(/[<>]/g, "");
    } catch {
      block = "";
    }

    setFormat({
      bold: query("bold"),
      italic: query("italic"),
      underline: query("underline"),
      strike: query("strikeThrough"),
      ul: query("insertUnorderedList"),
      ol: query("insertOrderedList"),
      alignRight: query("justifyRight"),
      alignCenter: query("justifyCenter"),
      alignLeft: query("justifyLeft"),
      alignFull: query("justifyFull"),
      block,
    });
  }, []);

  const emit = useCallback(() => {
    const editor = editorRef.current;
    if (!editor) return;
    onChange(sanitizeRichText(editor.innerHTML));
    syncEmpty();
  }, [onChange, syncEmpty]);

  const exec = useCallback(
    (command: string, argument?: string) => {
      if (disabled) return;
      const editor = editorRef.current;
      if (!editor) return;
      editor.focus();
      document.execCommand("styleWithCSS", false, "true");
      document.execCommand(command, false, argument);
      emit();
      refreshState();
    },
    [disabled, emit, refreshState],
  );

  const toggleBlock = (tag: "h3" | "p" | "blockquote") => {
    exec("formatBlock", format.block === tag ? "p" : tag);
  };

  const clearFormatting = () => {
    if (disabled) return;
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    if (format.ul) document.execCommand("insertUnorderedList");
    if (format.ol) document.execCommand("insertOrderedList");
    document.execCommand("removeFormat");
    document.execCommand("formatBlock", false, "p");
    emit();
    refreshState();
  };

  const addLink = () => {
    if (disabled) return;
    const url = window.prompt("أدخل الرابط:", "https://");
    if (!url || url === "https://") return;
    exec("createLink", url);
  };

  // Keep the visible DOM in sync with external changes (opening another course,
  // resetting the form) without disturbing the caret while typing.
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const next = normalizeRichText(value);
    if (document.activeElement !== editor && editor.innerHTML !== next) {
      editor.innerHTML = next;
    }
    syncEmpty();
  }, [value, syncEmpty]);

  useEffect(() => {
    const onSelectionChange = () => refreshState();
    document.addEventListener("selectionchange", onSelectionChange);
    return () => document.removeEventListener("selectionchange", onSelectionChange);
  }, [refreshState]);

  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border border-input bg-background shadow-sm transition-colors",
        "focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/15",
        disabled && "opacity-60",
        className,
      )}
    >
      <div
        role="toolbar"
        aria-label="أدوات تنسيق الوصف"
        className="flex flex-wrap items-center gap-0.5 border-b border-border bg-muted/40 p-1.5"
        dir="rtl"
      >
        <ToolButton label="تراجع" disabled={disabled} onClick={() => exec("undo")}>
          <Undo2 className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="إعادة" disabled={disabled} onClick={() => exec("redo")}>
          <Redo2 className="h-4 w-4" />
        </ToolButton>

        <Divider />

        <ToolButton label="عنوان" active={format.block === "h3"} disabled={disabled} onClick={() => toggleBlock("h3")}>
          <Heading3 className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="نص عادي" active={format.block === "p" || !format.block} disabled={disabled} onClick={() => toggleBlock("p")}>
          <Pilcrow className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="اقتباس" active={format.block === "blockquote"} disabled={disabled} onClick={() => toggleBlock("blockquote")}>
          <Quote className="h-4 w-4" />
        </ToolButton>

        <Divider />

        <ToolButton label="عريض" active={format.bold} disabled={disabled} onClick={() => exec("bold")}>
          <Bold className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="مائل" active={format.italic} disabled={disabled} onClick={() => exec("italic")}>
          <Italic className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="تحته خط" active={format.underline} disabled={disabled} onClick={() => exec("underline")}>
          <Underline className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="يتوسطه خط" active={format.strike} disabled={disabled} onClick={() => exec("strikeThrough")}>
          <Strikethrough className="h-4 w-4" />
        </ToolButton>

        <Divider />

        <ToolButton label="قائمة نقطية" active={format.ul} disabled={disabled} onClick={() => exec("insertUnorderedList")}>
          <List className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="قائمة مرقمة" active={format.ol} disabled={disabled} onClick={() => exec("insertOrderedList")}>
          <ListOrdered className="h-4 w-4" />
        </ToolButton>

        <Divider />

        <ToolButton label="محاذاة لليمين" active={format.alignRight} disabled={disabled} onClick={() => exec("justifyRight")}>
          <AlignRight className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="توسيط" active={format.alignCenter} disabled={disabled} onClick={() => exec("justifyCenter")}>
          <AlignCenter className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="محاذاة لليسار" active={format.alignLeft} disabled={disabled} onClick={() => exec("justifyLeft")}>
          <AlignLeft className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="ضبط" active={format.alignFull} disabled={disabled} onClick={() => exec("justifyFull")}>
          <AlignJustify className="h-4 w-4" />
        </ToolButton>

        <Divider />

        <ToolButton label="إضافة رابط" disabled={disabled} onClick={addLink}>
          <Link2 className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="إزالة الرابط" disabled={disabled} onClick={() => exec("unlink")}>
          <Unlink className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="مسح التنسيق" disabled={disabled} onClick={clearFormatting}>
          <Eraser className="h-4 w-4" />
        </ToolButton>
      </div>

      <div
        id={id}
        ref={editorRef}
        contentEditable={!disabled}
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label={placeholder}
        dir={dir}
        data-placeholder={placeholder}
        data-empty={isEmpty ? "true" : "false"}
        onInput={emit}
        onBlur={emit}
        onFocus={() => {
          document.execCommand("defaultParagraphSeparator", false, "p");
          refreshState();
        }}
        onKeyUp={refreshState}
        onMouseUp={refreshState}
        onPaste={(event) => {
          if (disabled) return;
          const html = event.clipboardData.getData("text/html");
          const text = event.clipboardData.getData("text/plain");
          if (!html && !text) return;
          event.preventDefault();
          document.execCommand(
            "insertHTML",
            false,
            html ? sanitizeRichText(html) : plainTextToHtml(text),
          );
          emit();
        }}
        className="rich-text rich-editor min-h-[160px] px-3 py-2 text-[14px] leading-8 outline-none"
        style={{ minHeight }}
      />
    </div>
  );
};

export default RichTextEditor;
