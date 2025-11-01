import { cn } from "@/lib/utils";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Component, ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  isDOMError: boolean;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, isDOMError: false };
    
    // Interceptar erros de removeChild no nível global
    this.setupGlobalErrorHandler();
  }

  private setupGlobalErrorHandler() {
    // Capturar erros globais de removeChild
    const originalError = console.error;
    console.error = (...args: any[]) => {
      const errorStr = String(args[0]);
      if (errorStr.includes('removeChild') || errorStr.includes('not a child')) {
        console.warn('[DOM Error] Erro de manipulação de DOM capturado:', args[0]);
        return; // Suprimir o erro
      }
      originalError.apply(console, args);
    };

    // Também interceptar no window.onerror
    const originalOnError = window.onerror;
    window.onerror = (message, source, lineno, colno, error) => {
      const errorMsg = String(message);
      if (errorMsg.includes('removeChild') || errorMsg.includes('not a child')) {
        console.warn('[DOM Error] Erro global capturado:', message);
        return true; // Suprimir o erro
      }
      if (originalOnError) {
        return originalOnError(message, source, lineno, colno, error);
      }
      return false;
    };
  }

  static getDerivedStateFromError(error: Error): State {
    const isDOMError = error.message?.includes('removeChild') || 
                       error.message?.includes('not a child') ||
                       error.message?.includes('Node');
    
    return { hasError: true, error, isDOMError };
  }
  
  componentDidCatch(error: Error, errorInfo: any) {
    console.error('[ErrorBoundary] Erro capturado:', error);
    console.error('[ErrorBoundary] Info:', errorInfo);
  }

  render() {
    if (this.state.hasError) {
      // Para erros de DOM, tentar recuperar automaticamente
      if (this.state.isDOMError) {
        console.log('[ErrorBoundary] Erro de DOM detectado, tentando recuperar...');
        // Limpar estado após um curto delay para permitir recuperação
        setTimeout(() => {
          this.setState({ hasError: false, error: null, isDOMError: false });
        }, 100);
        
        // Retornar children para continuar renderizando
        return this.props.children;
      }
      
      return (
        <div className="flex items-center justify-center min-h-screen p-8 bg-background">
          <div className="flex flex-col items-center w-full max-w-2xl p-8">
            <AlertTriangle
              size={48}
              className="text-destructive mb-6 flex-shrink-0"
            />

            <h2 className="text-xl mb-4">Ocorreu um erro inesperado.</h2>
            
            {this.state.error?.message && (
              <p className="text-sm text-muted-foreground mb-4">
                {this.state.error.message}
              </p>
            )}

            <div className="p-4 w-full rounded bg-muted overflow-auto mb-6 max-h-48">
              <pre className="text-xs text-muted-foreground whitespace-break-spaces font-mono">
                {this.state.error?.stack}
              </pre>
            </div>

            <button
              onClick={() => window.location.reload()}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-lg",
                "bg-primary text-primary-foreground",
                "hover:opacity-90 cursor-pointer"
              )}
            >
              <RotateCcw size={16} />
              Recarregar Página
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
