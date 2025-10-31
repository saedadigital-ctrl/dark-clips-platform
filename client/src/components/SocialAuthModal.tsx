import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";

interface SocialAuthModalProps {
  platform: "YouTube" | "TikTok" | "Instagram" | "Rumble";
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConnect: (credentials: PlatformCredentials) => Promise<void>;
}

export interface PlatformCredentials {
  platform: string;
  accessToken: string;
  refreshToken?: string;
  expiresAt?: Date;
  channelId?: string;
  username?: string;
}

/**
 * Modal de autenticação para plataformas sociais
 * Suporta diferentes métodos de autenticação por plataforma
 */
export default function SocialAuthModal({
  platform,
  open,
  onOpenChange,
  onConnect,
}: SocialAuthModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [credentials, setCredentials] = useState({
    accessToken: "",
    channelId: "",
    username: "",
  });

  const handleConnect = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Simular autenticação OAuth
      // Em produção, isso redirecionaria para o OAuth provider
      await new Promise((resolve) => setTimeout(resolve, 1500));

      if (!credentials.accessToken) {
        throw new Error("Token de acesso é obrigatório");
      }

      await onConnect({
        platform,
        accessToken: credentials.accessToken,
        channelId: credentials.channelId || undefined,
        username: credentials.username || undefined,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 dias
      });

      setSuccess(true);
      setTimeout(() => {
        onOpenChange(false);
        setSuccess(false);
        setCredentials({ accessToken: "", channelId: "", username: "" });
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao conectar");
    } finally {
      setIsLoading(false);
    }
  };

  const getPlatformInfo = () => {
    const info: Record<
      string,
      {
        description: string;
        fields: Array<{ name: string; label: string; placeholder: string }>;
        instructions: string[];
      }
    > = {
      YouTube: {
        description:
          "Conecte sua conta do YouTube para publicar Shorts automaticamente",
        fields: [
          {
            name: "channelId",
            label: "ID do Canal",
            placeholder: "UCxxxxxxxxxxxxxxxx",
          },
          {
            name: "accessToken",
            label: "Token de Acesso",
            placeholder: "ya29.a0AfH6SMBx...",
          },
        ],
        instructions: [
          "Acesse Google Cloud Console",
          "Crie um novo projeto",
          "Ative a YouTube Data API v3",
          "Crie credenciais OAuth 2.0",
          "Copie o token de acesso",
        ],
      },
      TikTok: {
        description:
          "Conecte sua conta do TikTok para publicar vídeos automaticamente",
        fields: [
          {
            name: "username",
            label: "Usuário do TikTok",
            placeholder: "@seu_usuario",
          },
          {
            name: "accessToken",
            label: "Token de Acesso",
            placeholder: "act_xxxxxxxxxxxxxxxx",
          },
        ],
        instructions: [
          "Acesse TikTok Developer Portal",
          "Crie uma nova aplicação",
          "Solicite acesso à API",
          "Gere um token de acesso",
          "Copie o token abaixo",
        ],
      },
      Instagram: {
        description:
          "Conecte sua conta do Instagram para publicar Reels automaticamente",
        fields: [
          {
            name: "username",
            label: "Usuário do Instagram",
            placeholder: "seu_usuario",
          },
          {
            name: "accessToken",
            label: "Token de Acesso",
            placeholder: "IGQVJxxxxxxxxxxxxxxxx",
          },
        ],
        instructions: [
          "Acesse Facebook Developers",
          "Crie uma nova aplicação",
          "Configure Instagram Graph API",
          "Gere um token de acesso",
          "Copie o token abaixo",
        ],
      },
      Rumble: {
        description:
          "Conecte sua conta do Rumble para publicar vídeos automaticamente",
        fields: [
          {
            name: "username",
            label: "Usuário do Rumble",
            placeholder: "seu_usuario",
          },
          {
            name: "accessToken",
            label: "Token de Acesso",
            placeholder: "rumble_xxxxxxxxxxxxxxxx",
          },
        ],
        instructions: [
          "Acesse Rumble Creator Studio",
          "Vá para Configurações > API",
          "Crie uma nova chave de API",
          "Gere um token de acesso",
          "Copie o token abaixo",
        ],
      },
    };

    return info[platform];
  };

  const info = getPlatformInfo();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Conectar {platform}</DialogTitle>
          <DialogDescription>{info.description}</DialogDescription>
        </DialogHeader>

        {success ? (
          <div className="py-8 text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto" />
            <p className="font-semibold text-green-600">
              Conectado com sucesso!
            </p>
            <p className="text-sm text-muted-foreground">
              Sua conta {platform} está conectada e pronta para publicação.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Instruções */}
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
              <p className="text-sm font-semibold text-blue-600 dark:text-blue-400 mb-2">
                Como conectar:
              </p>
              <ol className="text-xs text-muted-foreground space-y-1">
                {info.instructions.map((instruction, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="font-semibold flex-shrink-0">{idx + 1}.</span>
                    <span>{instruction}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Campos de entrada */}
            <div className="space-y-3">
              {info.fields.map((field) => (
                <div key={field.name} className="space-y-1">
                  <Label htmlFor={field.name} className="text-sm">
                    {field.label}
                  </Label>
                  <Input
                    id={field.name}
                    placeholder={field.placeholder}
                    value={credentials[field.name as keyof typeof credentials]}
                    onChange={(e) =>
                      setCredentials({
                        ...credentials,
                        [field.name]: e.target.value,
                      })
                    }
                    disabled={isLoading}
                    type={field.name === "accessToken" ? "password" : "text"}
                  />
                </div>
              ))}
            </div>

            {/* Erro */}
            {error && (
              <div className="flex gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            {/* Botões */}
            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isLoading}
                className="flex-1"
              >
                Cancelar
              </Button>
              <Button
                onClick={handleConnect}
                disabled={isLoading || !credentials.accessToken}
                className="flex-1"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Conectando...
                  </>
                ) : (
                  "Conectar"
                )}
              </Button>
            </div>

            {/* Aviso de segurança */}
            <p className="text-xs text-muted-foreground text-center">
              Seus tokens são criptografados e armazenados com segurança.
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
