import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

type ToastType = "error" | "success" | "warning" | "info";

type ToastData = {
  id: number;
  message: string;
  type: ToastType;
};

type ToastContextValue = {
  showToast: (message: string, type?: ToastType) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast deve ser usado dentro de ToastProvider");
  }
  return ctx;
}

const colors: Record<ToastType, string> = {
  error: "bg-error",
  success: "bg-success",
  warning: "bg-warning",
  info: "bg-info",
};

// Motivos de erro do backend chegam como átomos serializados (ex.: "not_found").
// Quando isso escapar da tradução da API, exibimos uma mensagem compreensível.
const RAW_REASON_PATTERN = /^[a-z][a-z0-9_]*$/;

function toUserMessage(message: string) {
  return RAW_REASON_PATTERN.test(message.trim())
    ? "Não foi possível concluir a operação."
    : message;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const idRef = useRef(0);

  const showToast = useCallback((message: string, type: ToastType = "error") => {
    const id = ++idRef.current;
    const safeMessage = type === "error" ? toUserMessage(message) : message;
    setToasts((prev) => [...prev, { id, message: safeMessage, type }]);
  }, []);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed right-4 bottom-4 z-[100] flex w-[360px] max-w-[calc(100vw-2rem)] flex-col gap-2">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({
  toast,
  onDismiss,
}: {
  toast: ToastData;
  onDismiss: (id: number) => void;
}) {
  const [visible, setVisible] = useState(true);
  const dismissRef = useRef(() => {});

  dismissRef.current = () => {
    setVisible(false);
    setTimeout(() => onDismiss(toast.id), 300);
  };

  useEffect(() => {
    const timer = setTimeout(() => dismissRef.current(), 5000);
    return () => clearTimeout(timer);
  }, []);

  const handleClose = () => dismissRef.current();

  return (
    <div
      role={toast.type === "error" ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-lg border border-primary-border bg-card-background px-3.5 py-3 text-primary-text shadow-2xl transition-all duration-200 ${
        visible ? "translate-x-0 opacity-100" : "translate-x-4 opacity-0"
      }`}
    >
      <span
        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${colors[toast.type]}`}
        aria-hidden="true"
      />
      <span className="flex-1 text-sm">{toast.message}</span>
      <button
        onClick={handleClose}
        className="text-xs leading-5 text-tertiary-text hover:text-primary-text"
        aria-label="Fechar notificação"
      >
        ✕
      </button>
    </div>
  );
}
